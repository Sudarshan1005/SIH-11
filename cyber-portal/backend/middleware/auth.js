const jwt = require('jsonwebtoken');
const User = require('../models/User');
const memoryStore = require('./memoryStore');
const mongoose = require('mongoose');

const auth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({ message: 'No token provided, access denied' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Check if MongoDB is connected
        const isMongoConnected = mongoose.connection.readyState === 1;
        
        let user;
        if (isMongoConnected) {
            user = await User.findById(decoded.userId).select('-password');
        } else {
            user = await memoryStore.findUserById(decoded.userId);
            if (user) {
                const { password, ...userWithoutPassword } = user;
                user = userWithoutPassword;
            }
        }
        
        if (!user) {
            return res.status(401).json({ message: 'Token is not valid' });
        }

        if (!user.isActive) {
            return res.status(401).json({ message: 'Account is deactivated' });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(401).json({ message: 'Token is not valid' });
    }
};

const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Insufficient permissions' });
        }

        next();
    };
};

const requireAdmin = requireRole(['admin']);

module.exports = { auth, requireRole, requireAdmin };