const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const threatAnalyzer = require('../utils/threatAnalyzer');

const router = express.Router();

// @route   POST /api/ai/analyze
// @desc    Analyze text for threat assessment
// @access  Private
router.post('/analyze', [
    auth,
    body('text')
        .trim()
        .isLength({ min: 1, max: 5000 })
        .withMessage('Text must be between 1 and 5000 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { text } = req.body;
        
        // Perform threat analysis
        const analysis = threatAnalyzer.analyzeText(text);
        
        res.json({
            message: 'Analysis completed successfully',
            analysis: {
                ...analysis,
                analysisDate: new Date(),
                analyzedBy: req.user._id
            }
        });
    } catch (error) {
        console.error('AI analysis error:', error);
        res.status(500).json({ 
            message: 'Server error during analysis',
            analysis: {
                riskLevel: 'Medium',
                confidence: 0.1,
                keywords: [],
                recommendation: 'Manual review required due to analysis error'
            }
        });
    }
});

// @route   POST /api/ai/analyze-incident
// @desc    Analyze incident title and description
// @access  Private
router.post('/analyze-incident', [
    auth,
    body('title')
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Title must be between 1 and 200 characters'),
    body('description')
        .trim()
        .isLength({ min: 1, max: 2000 })
        .withMessage('Description must be between 1 and 2000 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { title, description } = req.body;
        
        // Perform comprehensive incident analysis
        const analysis = threatAnalyzer.analyzeIncident(title, description);
        
        res.json({
            message: 'Incident analysis completed successfully',
            analysis: {
                ...analysis,
                analysisDate: new Date(),
                analyzedBy: req.user._id
            }
        });
    } catch (error) {
        console.error('AI incident analysis error:', error);
        res.status(500).json({ 
            message: 'Server error during incident analysis',
            analysis: {
                riskLevel: 'Medium',
                confidence: 0.1,
                keywords: [],
                recommendation: 'Manual review required due to analysis error'
            }
        });
    }
});

// @route   GET /api/ai/threat-keywords
// @desc    Get list of threat keywords for reference
// @access  Private
router.get('/threat-keywords', auth, (req, res) => {
    try {
        const keywords = {
            highThreat: Object.keys(threatAnalyzer.threatKeywords.high),
            mediumThreat: Object.keys(threatAnalyzer.threatKeywords.medium),
            lowThreat: Object.keys(threatAnalyzer.threatKeywords.low),
            severityIndicators: Object.keys(threatAnalyzer.severityWords)
        };

        res.json({
            message: 'Threat keywords retrieved successfully',
            keywords
        });
    } catch (error) {
        console.error('Get threat keywords error:', error);
        res.status(500).json({ message: 'Server error retrieving threat keywords' });
    }
});

// @route   POST /api/ai/batch-analyze
// @desc    Analyze multiple texts in batch
// @access  Private
router.post('/batch-analyze', [
    auth,
    body('texts')
        .isArray({ min: 1, max: 10 })
        .withMessage('Texts must be an array with 1-10 items'),
    body('texts.*')
        .trim()
        .isLength({ min: 1, max: 2000 })
        .withMessage('Each text must be between 1 and 2000 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { texts } = req.body;
        
        // Analyze each text
        const analyses = texts.map((text, index) => {
            try {
                const analysis = threatAnalyzer.analyzeText(text);
                return {
                    index,
                    text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
                    analysis: {
                        ...analysis,
                        analysisDate: new Date(),
                        analyzedBy: req.user._id
                    }
                };
            } catch (error) {
                console.error(`Error analyzing text ${index}:`, error);
                return {
                    index,
                    text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
                    analysis: {
                        riskLevel: 'Medium',
                        confidence: 0.1,
                        keywords: [],
                        recommendation: 'Manual review required due to analysis error'
                    },
                    error: true
                };
            }
        });

        res.json({
            message: 'Batch analysis completed successfully',
            results: analyses,
            summary: {
                total: analyses.length,
                high: analyses.filter(a => a.analysis.riskLevel === 'High').length,
                medium: analyses.filter(a => a.analysis.riskLevel === 'Medium').length,
                low: analyses.filter(a => a.analysis.riskLevel === 'Low').length,
                errors: analyses.filter(a => a.error).length
            }
        });
    } catch (error) {
        console.error('Batch analysis error:', error);
        res.status(500).json({ message: 'Server error during batch analysis' });
    }
});

module.exports = router;