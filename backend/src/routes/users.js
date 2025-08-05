const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const { authenticate, authorize, requireOwnershipOrAdmin, optionalAuth } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (with filtering and pagination)
// @access  Public (with optional auth for better results)
router.get('/', optionalAuth, [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('department').optional().isString(),
    query('graduationYear').optional().isInt(),
    query('role').optional().isIn(['student', 'alumni']),
    query('skills').optional().isString(),
    query('search').optional().isString()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                status: 'error',
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        // Build query
        const query = {
            status: 'active',
            'privacy.showInDirectory': true
        };

        // Add filters
        if (req.query.department) {
            query.department = req.query.department;
        }

        if (req.query.graduationYear) {
            query.graduationYear = parseInt(req.query.graduationYear);
        }

        if (req.query.role) {
            query.role = req.query.role;
        }

        if (req.query.skills) {
            const skills = req.query.skills.split(',').map(skill => skill.trim());
            query.skills = { $in: skills };
        }

        // Text search
        if (req.query.search) {
            query.$or = [
                { firstName: { $regex: req.query.search, $options: 'i' } },
                { lastName: { $regex: req.query.search, $options: 'i' } },
                { 'currentPosition.title': { $regex: req.query.search, $options: 'i' } },
                { 'currentPosition.company': { $regex: req.query.search, $options: 'i' } },
                { skills: { $in: [new RegExp(req.query.search, 'i')] } }
            ];
        }

        // Determine what fields to show based on authentication
        let selectFields = 'firstName lastName profilePicture department graduationYear currentPosition skills interests';

        // If user is authenticated, show more fields
        if (req.user) {
            selectFields += ' bio location.city location.country socialLinks';

            // If same department or alumni, show even more
            if (req.user.department === req.query.department || req.user.role === 'alumni') {
                selectFields += ' phone';
            }
        }

        const users = await User.find(query)
            .select(selectFields)
            .sort({ 'mentorship.isMentor': -1, profileCompleteness: -1, createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await User.countDocuments(query);

        res.json({
            status: 'success',
            data: {
                users,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalUsers: total,
                    hasNext: page < Math.ceil(total / limit),
                    hasPrev: page > 1
                }
            }
        });

    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching users'
        });
    }
});

// @route   GET /api/users/mentors
// @desc    Get available mentors
// @access  Private
router.get('/mentors', authenticate, [
    query('area').optional().isString(),
    query('department').optional().isString(),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                status: 'error',
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const limit = parseInt(req.query.limit) || 20;
        const query = {
            'mentorship.isMentor': true,
            'mentorship.availability': { $in: ['very-active', 'active'] },
            status: 'active',
            _id: { $ne: req.user._id } // Don't include current user
        };

        if (req.query.area) {
            query['mentorship.mentorAreas'] = req.query.area;
        }

        if (req.query.department) {
            query.department = req.query.department;
        }

        const mentors = await User.find(query)
            .select('firstName lastName profilePicture currentPosition mentorship bio graduationYear department socialLinks')
            .sort({ 'mentorship.availability': 1, profileCompleteness: -1 })
            .limit(limit);

        res.json({
            status: 'success',
            data: {
                mentors
            }
        });

    } catch (error) {
        console.error('Get mentors error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching mentors'
        });
    }
});

// @route   GET /api/users/stats
// @desc    Get user statistics
// @access  Public
router.get('/stats', async (req, res) => {
    try {
        const stats = await User.aggregate([
            {
                $group: {
                    _id: null,
                    totalUsers: { $sum: 1 },
                    totalAlumni: {
                        $sum: { $cond: [{ $eq: ['$role', 'alumni'] }, 1, 0] }
                    },
                    totalStudents: {
                        $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] }
                    },
                    totalMentors: {
                        $sum: { $cond: ['$mentorship.isMentor', 1, 0] }
                    },
                    averageProfileCompleteness: { $avg: '$profileCompleteness' }
                }
            }
        ]);

        // Department breakdown
        const departmentStats = await User.aggregate([
            { $match: { status: 'active' } },
            {
                $group: {
                    _id: '$department',
                    count: { $sum: 1 },
                    alumni: {
                        $sum: { $cond: [{ $eq: ['$role', 'alumni'] }, 1, 0] }
                    },
                    students: {
                        $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] }
                    }
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Graduation year breakdown
        const graduationYearStats = await User.aggregate([
            { $match: { status: 'active', role: 'alumni' } },
            {
                $group: {
                    _id: '$graduationYear',
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: -1 } },
            { $limit: 10 }
        ]);

        res.json({
            status: 'success',
            data: {
                overview: stats[0] || {
                    totalUsers: 0,
                    totalAlumni: 0,
                    totalStudents: 0,
                    totalMentors: 0,
                    averageProfileCompleteness: 0
                },
                departmentBreakdown: departmentStats,
                recentGraduationYears: graduationYearStats
            }
        });

    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching statistics'
        });
    }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Public (with privacy controls)
router.get('/:id', optionalAuth, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user || user.status !== 'active') {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        // Check privacy settings
        let userData = {
            _id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            profilePicture: user.profilePicture,
            department: user.department,
            graduationYear: user.graduationYear,
            role: user.role
        };

        // Add more fields based on privacy settings and authentication
        if (user.privacy.profileVisibility === 'public' ||
            (req.user && user.privacy.profileVisibility === 'alumni-only')) {

            userData = {
                ...userData,
                bio: user.bio,
                currentPosition: user.currentPosition,
                skills: user.skills,
                interests: user.interests,
                socialLinks: user.socialLinks,
                mentorship: user.mentorship,
                location: {
                    city: user.location?.city,
                    country: user.location?.country
                }
            };

            // Show contact info if privacy allows and user is authenticated
            if (user.privacy.contactInfoVisible && req.user &&
                (req.user._id.toString() === user._id.toString() || req.user.role === 'admin')) {
                userData.phone = user.phone;
                userData.email = user.email;
            }

            // Show experience to authenticated users
            if (req.user) {
                userData.experience = user.experience;
            }
        }

        // Increment profile views if viewed by another user
        if (req.user && req.user._id.toString() !== user._id.toString()) {
            await User.findByIdAndUpdate(user._id, { $inc: { profileViews: 1 } });
        }

        res.json({
            status: 'success',
            data: {
                user: userData
            }
        });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching user'
        });
    }
});

// @route   PUT /api/users/:id
// @desc    Update user profile
// @access  Private (own profile or admin)
router.put('/:id', authenticate, requireOwnershipOrAdmin(), [
    body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
    body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
    body('bio').optional().isLength({ max: 500 }),
    body('phone').optional().matches(/^\+?[\d\s\-\(\)]+$/),
    body('skills').optional().isArray({ max: 20 }),
    body('interests').optional().isArray({ max: 10 }),
    body('socialLinks.linkedin').optional().matches(/^https?:\/\/(www\.)?linkedin\.com\/.*$/),
    body('socialLinks.github').optional().matches(/^https?:\/\/(www\.)?github\.com\/.*$/),
    body('socialLinks.twitter').optional().matches(/^https?:\/\/(www\.)?twitter\.com\/.*$/),
    body('socialLinks.website').optional().matches(/^https?:\/\/.*$/)
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                status: 'error',
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        // Check ownership or admin access
        if (user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied'
            });
        }

        // Fields that can be updated
        const allowedUpdates = [
            'firstName', 'lastName', 'bio', 'phone', 'skills', 'interests',
            'currentPosition', 'experience', 'location', 'socialLinks',
            'privacy', 'notifications', 'mentorship'
        ];

        // Only allow admin to update certain fields
        const adminOnlyFields = ['role', 'status', 'emailVerified'];
        if (req.user.role === 'admin') {
            allowedUpdates.push(...adminOnlyFields);
        }

        // Update allowed fields
        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                if (key === 'socialLinks' || key === 'location' || key === 'currentPosition' ||
                    key === 'privacy' || key === 'notifications' || key === 'mentorship') {
                    // For nested objects, merge with existing values
                    user[key] = { ...user[key].toObject(), ...req.body[key] };
                } else {
                    user[key] = req.body[key];
                }
            }
        });

        await user.save();

        res.json({
            status: 'success',
            message: 'Profile updated successfully',
            data: {
                user
            }
        });

    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error updating profile'
        });
    }
});

// @route   DELETE /api/users/:id
// @desc    Delete user account
// @access  Private (own account or admin)
router.delete('/:id', authenticate, requireOwnershipOrAdmin(), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        // Check ownership or admin access
        if (user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied'
            });
        }

        // Soft delete - just mark as inactive
        user.status = 'inactive';
        user.email = `deleted_${Date.now()}_${user.email}`;
        await user.save();

        res.json({
            status: 'success',
            message: 'Account deleted successfully'
        });

    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error deleting account'
        });
    }
});

// @route   POST /api/users/:id/follow
// @desc    Follow/unfollow a user
// @access  Private
router.post('/:id/follow', authenticate, async (req, res) => {
    try {
        const targetUser = await User.findById(req.params.id);
        const currentUser = await User.findById(req.user._id);

        if (!targetUser || targetUser.status !== 'active') {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        if (targetUser._id.toString() === currentUser._id.toString()) {
            return res.status(400).json({
                status: 'error',
                message: 'Cannot follow yourself'
            });
        }

        // This would require a separate connections/follows model
        // For now, we'll just return success
        res.json({
            status: 'success',
            message: 'Follow functionality will be implemented with connections model'
        });

    } catch (error) {
        console.error('Follow user error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error following user'
        });
    }
});

// @route   GET /api/users/:id/similar
// @desc    Get users similar to specified user
// @access  Private
router.get('/:id/similar', authenticate, [
    query('limit').optional().isInt({ min: 1, max: 20 }).withMessage('Limit must be between 1 and 20')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                status: 'error',
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        const limit = parseInt(req.query.limit) || 10;

        // Find similar users based on department, skills, and graduation year
        const similarUsers = await User.find({
            _id: { $ne: user._id },
            status: 'active',
            'privacy.showInDirectory': true,
            $or: [
                { department: user.department },
                { skills: { $in: user.skills } },
                {
                    graduationYear: {
                        $gte: user.graduationYear - 2,
                        $lte: user.graduationYear + 2
                    }
                }
            ]
        })
            .select('firstName lastName profilePicture department graduationYear currentPosition skills')
            .limit(limit);

        res.json({
            status: 'success',
            data: {
                similarUsers
            }
        });

    } catch (error) {
        console.error('Get similar users error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching similar users'
        });
    }
});

module.exports = router;
