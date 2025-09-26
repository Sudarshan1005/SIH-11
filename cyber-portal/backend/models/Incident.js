const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200
    },
    description: {
        type: String,
        required: true,
        maxlength: 2000
    },
    severity: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        required: true
    },
    status: {
        type: String,
        enum: ['Open', 'In Progress', 'Resolved', 'Closed'],
        default: 'Open'
    },
    category: {
        type: String,
        enum: ['Malware', 'Phishing', 'Data Breach', 'DDoS', 'Unauthorized Access', 'System Vulnerability', 'Other'],
        required: true
    },
    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    evidence: [{
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimeType: String,
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],
    aiAnalysis: {
        riskLevel: {
            type: String,
            enum: ['Low', 'Medium', 'High']
        },
        confidence: {
            type: Number,
            min: 0,
            max: 1
        },
        keywords: [String],
        analysisDate: Date,
        recommendation: String
    },
    comments: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        text: {
            type: String,
            required: true,
            maxlength: 1000
        },
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    priority: {
        type: Number,
        min: 1,
        max: 5,
        default: 3
    },
    affectedSystems: [String],
    impactAssessment: {
        type: String,
        maxlength: 500
    },
    resolutionNotes: {
        type: String,
        maxlength: 1000
    },
    resolvedAt: Date,
    dueDate: Date
}, {
    timestamps: true
});

// Index for better query performance
incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ reportedBy: 1, createdAt: -1 });
incidentSchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.model('Incident', incidentSchema);