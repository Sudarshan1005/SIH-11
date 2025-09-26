const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Incident = require('../models/Incident');
const { auth, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const threatAnalyzer = require('../utils/threatAnalyzer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// @route   POST /api/incidents
// @desc    Create new incident
// @access  Private
router.post('/', [
    auth,
    upload.array('evidence', 5), // Allow up to 5 files
    body('title')
        .trim()
        .isLength({ min: 5, max: 200 })
        .withMessage('Title must be between 5 and 200 characters'),
    body('description')
        .trim()
        .isLength({ min: 10, max: 2000 })
        .withMessage('Description must be between 10 and 2000 characters'),
    body('severity')
        .isIn(['Low', 'Medium', 'High', 'Critical'])
        .withMessage('Invalid severity level'),
    body('category')
        .isIn(['Malware', 'Phishing', 'Data Breach', 'DDoS', 'Unauthorized Access', 'System Vulnerability', 'Other'])
        .withMessage('Invalid category'),
    body('affectedSystems')
        .optional()
        .isArray()
        .withMessage('Affected systems must be an array'),
    body('impactAssessment')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Impact assessment must not exceed 500 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            // Clean up uploaded files if validation fails
            if (req.files) {
                req.files.forEach(file => {
                    fs.unlink(file.path, (err) => {
                        if (err) console.error('Error deleting file:', err);
                    });
                });
            }
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const {
            title,
            description,
            severity,
            category,
            affectedSystems,
            impactAssessment
        } = req.body;

        // Process uploaded files
        const evidence = req.files ? req.files.map(file => ({
            filename: file.filename,
            originalName: file.originalname,
            path: file.path,
            size: file.size,
            mimeType: file.mimetype,
            uploadedAt: new Date()
        })) : [];

        // Run AI analysis
        const aiAnalysis = threatAnalyzer.analyzeIncident(title, description);

        // Create incident
        const incident = new Incident({
            title,
            description,
            severity,
            category,
            reportedBy: req.user._id,
            evidence,
            affectedSystems: affectedSystems || [],
            impactAssessment,
            aiAnalysis: {
                ...aiAnalysis,
                analysisDate: new Date()
            }
        });

        await incident.save();
        await incident.populate('reportedBy', 'username firstName lastName');

        res.status(201).json({
            message: 'Incident created successfully',
            incident
        });
    } catch (error) {
        console.error('Create incident error:', error);
        
        // Clean up uploaded files on error
        if (req.files) {
            req.files.forEach(file => {
                fs.unlink(file.path, (err) => {
                    if (err) console.error('Error deleting file:', err);
                });
            });
        }
        
        res.status(500).json({ message: 'Server error creating incident' });
    }
});

// @route   GET /api/incidents
// @desc    Get incidents with filtering and pagination
// @access  Private
router.get('/', [
    auth,
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    query('severity')
        .optional()
        .isIn(['Low', 'Medium', 'High', 'Critical'])
        .withMessage('Invalid severity filter'),
    query('status')
        .optional()
        .isIn(['Open', 'In Progress', 'Resolved', 'Closed'])
        .withMessage('Invalid status filter'),
    query('category')
        .optional()
        .isIn(['Malware', 'Phishing', 'Data Breach', 'DDoS', 'Unauthorized Access', 'System Vulnerability', 'Other'])
        .withMessage('Invalid category filter')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        // Check if MongoDB is connected
        const mongoose = require('mongoose');
        const isMongoConnected = mongoose.connection.readyState === 1;
        
        if (!isMongoConnected) {
            // Return empty results for development when MongoDB is not connected
            console.log('MongoDB not connected, returning empty incidents list');
            return res.json({
                incidents: [],
                pagination: {
                    current: 1,
                    total: 0,
                    count: 0,
                    limit: 10
                }
            });
        }

        const {
            page = 1,
            limit = 10,
            severity,
            status,
            category,
            search,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            dateFrom,
            dateTo
        } = req.query;

        // Build filter object
        const filter = {};
        
        if (severity) filter.severity = severity;
        if (status) filter.status = status;
        if (category) filter.category = category;
        
        // Date range filter
        if (dateFrom || dateTo) {
            filter.createdAt = {};
            if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
            if (dateTo) filter.createdAt.$lte = new Date(dateTo);
        }

        // Search filter
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        // For non-admin users, show only their incidents or assigned incidents
        if (req.user.role !== 'admin') {
            filter.$or = [
                { reportedBy: req.user._id },
                { assignedTo: req.user._id }
            ];
        }

        // Build sort object
        const sort = {};
        sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Execute query
        const [incidents, total] = await Promise.all([
            Incident.find(filter)
                .populate('reportedBy', 'username firstName lastName')
                .populate('assignedTo', 'username firstName lastName')
                .sort(sort)
                .skip(skip)
                .limit(parseInt(limit)),
            Incident.countDocuments(filter)
        ]);

        res.json({
            incidents,
            pagination: {
                current: parseInt(page),
                total: Math.ceil(total / parseInt(limit)),
                count: total,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('Get incidents error:', error);
        res.status(500).json({ message: 'Server error fetching incidents' });
    }
});

// @route   GET /api/incidents/:id
// @desc    Get single incident
// @access  Private
router.get('/:id', auth, async (req, res) => {
    try {
        const incident = await Incident.findById(req.params.id)
            .populate('reportedBy', 'username firstName lastName department')
            .populate('assignedTo', 'username firstName lastName department')
            .populate('comments.user', 'username firstName lastName');

        if (!incident) {
            return res.status(404).json({ message: 'Incident not found' });
        }

        // Check if user has access to this incident
        if (req.user.role !== 'admin' && 
            !incident.reportedBy._id.equals(req.user._id) && 
            (!incident.assignedTo || !incident.assignedTo._id.equals(req.user._id))) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json({ incident });
    } catch (error) {
        console.error('Get incident error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid incident ID' });
        }
        res.status(500).json({ message: 'Server error fetching incident' });
    }
});

// @route   PUT /api/incidents/:id
// @desc    Update incident
// @access  Private (Admin or assigned user)
router.put('/:id', [
    auth,
    body('status')
        .optional()
        .isIn(['Open', 'In Progress', 'Resolved', 'Closed'])
        .withMessage('Invalid status'),
    body('severity')
        .optional()
        .isIn(['Low', 'Medium', 'High', 'Critical'])
        .withMessage('Invalid severity'),
    body('assignedTo')
        .optional()
        .isMongoId()
        .withMessage('Invalid assigned user ID'),
    body('resolutionNotes')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Resolution notes must not exceed 1000 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const incident = await Incident.findById(req.params.id);
        if (!incident) {
            return res.status(404).json({ message: 'Incident not found' });
        }

        // Check permissions
        const canUpdate = req.user.role === 'admin' || 
                         incident.reportedBy.equals(req.user._id) ||
                         (incident.assignedTo && incident.assignedTo.equals(req.user._id));

        if (!canUpdate) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const {
            status,
            severity,
            assignedTo,
            resolutionNotes,
            priority,
            impactAssessment
        } = req.body;

        const updateData = {};
        if (status !== undefined) {
            updateData.status = status;
            if (status === 'Resolved' || status === 'Closed') {
                updateData.resolvedAt = new Date();
            }
        }
        if (severity !== undefined) updateData.severity = severity;
        if (assignedTo !== undefined) updateData.assignedTo = assignedTo;
        if (resolutionNotes !== undefined) updateData.resolutionNotes = resolutionNotes;
        if (priority !== undefined) updateData.priority = priority;
        if (impactAssessment !== undefined) updateData.impactAssessment = impactAssessment;

        const updatedIncident = await Incident.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        ).populate('reportedBy', 'username firstName lastName')
         .populate('assignedTo', 'username firstName lastName');

        res.json({
            message: 'Incident updated successfully',
            incident: updatedIncident
        });
    } catch (error) {
        console.error('Update incident error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid incident ID' });
        }
        res.status(500).json({ message: 'Server error updating incident' });
    }
});

// @route   POST /api/incidents/:id/comments
// @desc    Add comment to incident
// @access  Private
router.post('/:id/comments', [
    auth,
    body('text')
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Comment must be between 1 and 1000 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const incident = await Incident.findById(req.params.id);
        if (!incident) {
            return res.status(404).json({ message: 'Incident not found' });
        }

        // Check if user has access to this incident
        const hasAccess = req.user.role === 'admin' || 
                         incident.reportedBy.equals(req.user._id) ||
                         (incident.assignedTo && incident.assignedTo.equals(req.user._id));

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const newComment = {
            user: req.user._id,
            text: req.body.text,
            createdAt: new Date()
        };

        incident.comments.push(newComment);
        await incident.save();

        await incident.populate('comments.user', 'username firstName lastName');

        res.status(201).json({
            message: 'Comment added successfully',
            comment: incident.comments[incident.comments.length - 1]
        });
    } catch (error) {
        console.error('Add comment error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid incident ID' });
        }
        res.status(500).json({ message: 'Server error adding comment' });
    }
});

// @route   DELETE /api/incidents/:id
// @desc    Delete incident (Admin only)
// @access  Private (Admin)
router.delete('/:id', [auth, requireAdmin], async (req, res) => {
    try {
        const incident = await Incident.findById(req.params.id);
        if (!incident) {
            return res.status(404).json({ message: 'Incident not found' });
        }

        // Delete associated files
        if (incident.evidence && incident.evidence.length > 0) {
            incident.evidence.forEach(file => {
                fs.unlink(file.path, (err) => {
                    if (err) console.error('Error deleting file:', err);
                });
            });
        }

        await Incident.findByIdAndDelete(req.params.id);

        res.json({ message: 'Incident deleted successfully' });
    } catch (error) {
        console.error('Delete incident error:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid incident ID' });
        }
        res.status(500).json({ message: 'Server error deleting incident' });
    }
});

// @route   GET /api/incidents/stats/dashboard
// @desc    Get dashboard statistics
// @access  Private
router.get('/stats/dashboard', auth, async (req, res) => {
    try {
        // Check if MongoDB is connected
        const mongoose = require('mongoose');
        const isMongoConnected = mongoose.connection.readyState === 1;
        
        if (!isMongoConnected) {
            // Return mock data for development when MongoDB is not connected
            console.log('MongoDB not connected, returning mock dashboard stats');
            return res.json({
                summary: {
                    total: 0,
                    open: 0,
                    highSeverity: 0,
                    resolved: 0
                },
                charts: {
                    status: [],
                    severity: [],
                    category: []
                },
                recentIncidents: []
            });
        }
        
        const filter = {};
        
        // For non-admin users, show only their incidents
        if (req.user.role !== 'admin') {
            filter.$or = [
                { reportedBy: req.user._id },
                { assignedTo: req.user._id }
            ];
        }

        const [
            totalIncidents,
            openIncidents,
            highSeverityIncidents,
            recentIncidents,
            statusStats,
            severityStats,
            categoryStats
        ] = await Promise.all([
            Incident.countDocuments(filter),
            Incident.countDocuments({ ...filter, status: 'Open' }),
            Incident.countDocuments({ ...filter, severity: { $in: ['High', 'Critical'] } }),
            Incident.find(filter)
                .sort({ createdAt: -1 })
                .limit(5)
                .populate('reportedBy', 'username firstName lastName')
                .select('title severity status createdAt'),
            Incident.aggregate([
                { $match: filter },
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            Incident.aggregate([
                { $match: filter },
                { $group: { _id: '$severity', count: { $sum: 1 } } }
            ]),
            Incident.aggregate([
                { $match: filter },
                { $group: { _id: '$category', count: { $sum: 1 } } }
            ])
        ]);

        res.json({
            summary: {
                total: totalIncidents,
                open: openIncidents,
                highSeverity: highSeverityIncidents,
                resolved: await Incident.countDocuments({ ...filter, status: 'Resolved' })
            },
            charts: {
                status: statusStats,
                severity: severityStats,
                category: categoryStats
            },
            recentIncidents
        });
    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({ message: 'Server error fetching dashboard statistics' });
    }
});

module.exports = router;