const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const memoryStore = require('../middleware/memoryStore');
const mongoose = require('mongoose');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });
};

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
router.post('/register', [
    body('username')
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must be between 3 and 30 characters')
        .matches(/^[a-zA-Z0-9_-]+$/)
        .withMessage('Username can only contain letters, numbers, underscores, and hyphens'),
    body('email')
        .isEmail()
        .withMessage('Please enter a valid email')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    body('firstName')
        .trim()
        .isLength({ min: 1 })
        .withMessage('First name is required'),
    body('lastName')
        .trim()
        .isLength({ min: 1 })
        .withMessage('Last name is required'),
    body('role')
        .optional()
        .isIn(['admin', 'defence_staff'])
        .withMessage('Invalid role')
], async (req, res) => {
    try {
        console.log('Registration attempt:', req.body);
        
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('Validation errors:', errors.array());
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { username, email, password, firstName, lastName, role, department } = req.body;

        // Check if MongoDB is connected
        const isMongoConnected = mongoose.connection.readyState === 1;
        console.log('MongoDB connected:', isMongoConnected);
        
        let user;
        if (isMongoConnected) {
            // Use MongoDB
            const existingUser = await User.findOne({
                $or: [{ email }, { username }]
            });

            if (existingUser) {
                return res.status(400).json({
                    message: existingUser.email === email 
                        ? 'User with this email already exists'
                        : 'Username already taken'
                });
            }

            // Create new user
            user = new User({
                username,
                email,
                password,
                firstName,
                lastName,
                role: role || 'defence_staff',
                department
            });

            await user.save();
        } else {
            // Use memory store
            console.log('Using memory store for registration');
            try {
                user = await memoryStore.createUser({
                    username,
                    email,
                    password,
                    firstName,
                    lastName,
                    role: role || 'defence_staff',
                    department
                });
                console.log('User created in memory store:', user._id);
            } catch (error) {
                console.log('Memory store error:', error.message);
                return res.status(400).json({
                    message: error.message
                });
            }
        }

        // Generate token
        const token = generateToken(user._id);
        
        console.log('Registration successful, sending response');
        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                department: user.department
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
    body('login')
        .notEmpty()
        .withMessage('Username or email is required'),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
], async (req, res) => {
    try {
        console.log('Login attempt:', req.body);
        
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('Login validation errors:', errors.array());
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { login, password } = req.body;
        console.log('Processing login for:', login);
        
        // Check if MongoDB is connected
        const isMongoConnected = mongoose.connection.readyState === 1;
        console.log('MongoDB connected:', isMongoConnected);
        
        let user;
        let isPasswordValid;
        
        if (isMongoConnected) {
            // Use MongoDB
            user = await User.findOne({
                $or: [
                    { email: login.toLowerCase() },
                    { username: login }
                ]
            });

            if (!user) {
                return res.status(401).json({ message: 'Invalid credentials' });
            }

            // Check if account is active
            if (!user.isActive) {
                return res.status(401).json({ message: 'Account is deactivated' });
            }

            // Check password
            isPasswordValid = await user.comparePassword(password);
        } else {
            // Use memory store
            console.log('Using memory store for login');
            user = await memoryStore.findUserByEmailOrUsername(login);
            
            if (!user) {
                console.log('User not found in memory store');
                return res.status(401).json({ message: 'Invalid credentials' });
            }
            
            console.log('User found in memory store:', user.username);

            // Check if account is active
            if (!user.isActive) {
                console.log('User account is deactivated');
                return res.status(401).json({ message: 'Account is deactivated' });
            }

            // Check password
            console.log('Checking password...');
            isPasswordValid = await memoryStore.comparePassword(password, user.password);
            console.log('Password valid:', isPasswordValid);
        }
        
        if (!isPasswordValid) {
            console.log('Password validation failed');
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Generate token
        const token = generateToken(user._id);
        console.log('Login successful, sending token');

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                department: user.department
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
    try {
        res.json({
            user: {
                id: req.user._id || req.user.id,
                username: req.user.username,
                email: req.user.email,
                firstName: req.user.firstName,
                lastName: req.user.lastName,
                role: req.user.role,
                department: req.user.department
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [
    auth,
    body('firstName')
        .optional()
        .trim()
        .isLength({ min: 1 })
        .withMessage('First name cannot be empty'),
    body('lastName')
        .optional()
        .trim()
        .isLength({ min: 1 })
        .withMessage('Last name cannot be empty'),
    body('department')
        .optional()
        .trim()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { firstName, lastName, department } = req.body;
        const userId = req.user._id;

        const updateData = {};
        if (firstName) updateData.firstName = firstName;
        if (lastName) updateData.lastName = lastName;
        if (department !== undefined) updateData.department = department;

        const user = await User.findByIdAndUpdate(
            userId,
            updateData,
            { new: true, runValidators: true }
        );

        res.json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                department: user.department
            }
        });
    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({ message: 'Server error during profile update' });
    }
});

// @route   GET /api/auth/debug/users
// @desc    Debug endpoint to check current users (development only)
// @access  Public (for debugging)
router.get('/debug/users', async (req, res) => {
    try {
        // Check if MongoDB is connected
        const isMongoConnected = mongoose.connection.readyState === 1;
        
        if (!isMongoConnected) {
            // Get users from memory store (without passwords)
            const users = [];
            for (const [id, user] of memoryStore.users.entries()) {
                const { password, ...safeUser } = user;
                users.push(safeUser);
            }
            res.json({
                storage: 'memory',
                users: users,
                totalUsers: users.length
            });
        } else {
            // Get users from MongoDB (without passwords)
            const users = await User.find({}, '-password').lean();
            res.json({
                storage: 'mongodb',
                users: users,
                totalUsers: users.length
            });
        }
    } catch (error) {
        console.error('Debug users error:', error);
        res.status(500).json({ message: 'Server error during debug' });
    }
});

module.exports = router;