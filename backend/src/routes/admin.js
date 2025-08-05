const express = require('express');
const { query } = require('express-validator');
const User = require('../models/User');
const Job = require('../models/Job');
const Event = require('../models/Event');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', authenticate, authorize('admin'), async (req, res) => {
    try {
        // Get overview statistics
        const userStats = await User.aggregate([
            {
                $group: {
                    _id: null,
                    totalUsers: { $sum: 1 },
                    activeUsers: {
                        $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
                    },
                    totalAlumni: {
                        $sum: { $cond: [{ $eq: ['$role', 'alumni'] }, 1, 0] }
                    },
                    totalStudents: {
                        $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] }
                    },
                    totalMentors: {
                        $sum: { $cond: ['$mentorship.isMentor', 1, 0] }
                    },
                    newUsersThisMonth: {
                        $sum: {
                            $cond: [
                                { $gte: ['$createdAt', new Date(new Date().getFullYear(), new Date().getMonth(), 1)] },
                                1,
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        const jobStats = await Job.aggregate([
            {
                $group: {
                    _id: null,
                    totalJobs: { $sum: 1 },
                    activeJobs: {
                        $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
                    },
                    totalApplications: { $sum: '$applicationsCount' },
                    newJobsThisMonth: {
                        $sum: {
                            $cond: [
                                { $gte: ['$createdAt', new Date(new Date().getFullYear(), new Date().getMonth(), 1)] },
                                1,
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        const eventStats = await Event.aggregate([
            {
                $group: {
                    _id: null,
                    totalEvents: { $sum: 1 },
                    upcomingEvents: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $gte: ['$startDate', new Date()] },
                                        { $eq: ['$status', 'published'] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    totalRegistrations: { $sum: '$analytics.registrations' },
                    newEventsThisMonth: {
                        $sum: {
                            $cond: [
                                { $gte: ['$createdAt', new Date(new Date().getFullYear(), new Date().getMonth(), 1)] },
                                1,
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        // Recent activity
        const recentUsers = await User.find({ status: 'active' })
            .select('firstName lastName email role createdAt')
            .sort({ createdAt: -1 })
            .limit(5);

        const recentJobs = await Job.find({ status: 'active' })
            .select('title company postedBy createdAt')
            .populate('postedBy', 'firstName lastName')
            .sort({ createdAt: -1 })
            .limit(5);

        const recentEvents = await Event.find({ status: 'published' })
            .select('title type organizer startDate createdAt')
            .populate('organizer', 'firstName lastName')
            .sort({ createdAt: -1 })
            .limit(5);

        res.json({
            status: 'success',
            data: {
                overview: {
                    users: userStats[0] || {
                        totalUsers: 0,
                        activeUsers: 0,
                        totalAlumni: 0,
                        totalStudents: 0,
                        totalMentors: 0,
                        newUsersThisMonth: 0
                    },
                    jobs: jobStats[0] || {
                        totalJobs: 0,
                        activeJobs: 0,
                        totalApplications: 0,
                        newJobsThisMonth: 0
                    },
                    events: eventStats[0] || {
                        totalEvents: 0,
                        upcomingEvents: 0,
                        totalRegistrations: 0,
                        newEventsThisMonth: 0
                    }
                },
                recentActivity: {
                    users: recentUsers,
                    jobs: recentJobs,
                    events: recentEvents
                }
            }
        });

    } catch (error) {
        console.error('Admin dashboard error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching dashboard data'
        });
    }
});

// @route   GET /api/admin/users
// @desc    Get all users for admin management
// @access  Private (Admin only)
router.get('/users', authenticate, authorize('admin'), [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('role').optional().isIn(['student', 'alumni', 'admin', 'recruiter']),
    query('status').optional().isIn(['active', 'inactive', 'suspended']),
    query('search').optional().isString()
], async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const query = {};

        if (req.query.role) {
            query.role = req.query.role;
        }

        if (req.query.status) {
            query.status = req.query.status;
        }

        if (req.query.search) {
            query.$or = [
                { firstName: { $regex: req.query.search, $options: 'i' } },
                { lastName: { $regex: req.query.search, $options: 'i' } },
                { email: { $regex: req.query.search, $options: 'i' } },
                { studentId: { $regex: req.query.search, $options: 'i' } }
            ];
        }

        const users = await User.find(query)
            .select('firstName lastName email role status department graduationYear createdAt lastLogin profileCompleteness')
            .sort({ createdAt: -1 })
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
        console.error('Admin get users error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching users'
        });
    }
});

// @route   PUT /api/admin/users/:id/status
// @desc    Update user status (activate, suspend, etc.)
// @access  Private (Admin only)
router.put('/users/:id/status', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { status } = req.body;

        if (!['active', 'inactive', 'suspended'].includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid status. Must be active, inactive, or suspended.'
            });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        // Don't allow admin to suspend themselves
        if (user._id.toString() === req.user._id.toString() && status === 'suspended') {
            return res.status(400).json({
                status: 'error',
                message: 'Cannot suspend your own account'
            });
        }

        user.status = status;
        await user.save();

        res.json({
            status: 'success',
            message: `User status updated to ${status}`,
            data: {
                user: {
                    _id: user._id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    status: user.status
                }
            }
        });

    } catch (error) {
        console.error('Admin update user status error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error updating user status'
        });
    }
});

// @route   GET /api/admin/jobs
// @desc    Get all jobs for admin management
// @access  Private (Admin only)
router.get('/jobs', authenticate, authorize('admin'), [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['active', 'paused', 'filled', 'expired', 'cancelled']),
    query('approved').optional().isBoolean()
], async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const query = {};

        if (req.query.status) {
            query.status = req.query.status;
        }

        if (req.query.approved !== undefined) {
            query.approved = req.query.approved === 'true';
        }

        const jobs = await Job.find(query)
            .select('title company status approved featured postedBy createdAt applicationDeadline applicationsCount')
            .populate('postedBy', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Job.countDocuments(query);

        res.json({
            status: 'success',
            data: {
                jobs,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalJobs: total,
                    hasNext: page < Math.ceil(total / limit),
                    hasPrev: page > 1
                }
            }
        });

    } catch (error) {
        console.error('Admin get jobs error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching jobs'
        });
    }
});

// @route   PUT /api/admin/jobs/:id/approve
// @desc    Approve or reject a job posting
// @access  Private (Admin only)
router.put('/jobs/:id/approve', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { approved } = req.body;

        if (typeof approved !== 'boolean') {
            return res.status(400).json({
                status: 'error',
                message: 'Approved field must be a boolean'
            });
        }

        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({
                status: 'error',
                message: 'Job not found'
            });
        }

        job.approved = approved;
        job.approvedBy = req.user._id;
        job.approvedAt = new Date();

        await job.save();

        res.json({
            status: 'success',
            message: `Job ${approved ? 'approved' : 'rejected'} successfully`,
            data: {
                job: {
                    _id: job._id,
                    title: job.title,
                    approved: job.approved,
                    approvedAt: job.approvedAt
                }
            }
        });

    } catch (error) {
        console.error('Admin approve job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error updating job approval status'
        });
    }
});

// @route   PUT /api/admin/jobs/:id/feature
// @desc    Feature or unfeature a job
// @access  Private (Admin only)
router.put('/jobs/:id/feature', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { featured } = req.body;

        if (typeof featured !== 'boolean') {
            return res.status(400).json({
                status: 'error',
                message: 'Featured field must be a boolean'
            });
        }

        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({
                status: 'error',
                message: 'Job not found'
            });
        }

        job.featured = featured;
        await job.save();

        res.json({
            status: 'success',
            message: `Job ${featured ? 'featured' : 'unfeatured'} successfully`,
            data: {
                job: {
                    _id: job._id,
                    title: job.title,
                    featured: job.featured
                }
            }
        });

    } catch (error) {
        console.error('Admin feature job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error updating job featured status'
        });
    }
});

// @route   GET /api/admin/events
// @desc    Get all events for admin management
// @access  Private (Admin only)
router.get('/events', authenticate, authorize('admin'), [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(['draft', 'published', 'cancelled', 'completed', 'postponed'])
], async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const query = {};

        if (req.query.status) {
            query.status = req.query.status;
        }

        const events = await Event.find(query)
            .select('title type status featured organizer startDate createdAt analytics.registrations')
            .populate('organizer', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Event.countDocuments(query);

        res.json({
            status: 'success',
            data: {
                events,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalEvents: total,
                    hasNext: page < Math.ceil(total / limit),
                    hasPrev: page > 1
                }
            }
        });

    } catch (error) {
        console.error('Admin get events error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching events'
        });
    }
});

// @route   PUT /api/admin/events/:id/feature
// @desc    Feature or unfeature an event
// @access  Private (Admin only)
router.put('/events/:id/feature', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { featured } = req.body;

        if (typeof featured !== 'boolean') {
            return res.status(400).json({
                status: 'error',
                message: 'Featured field must be a boolean'
            });
        }

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                status: 'error',
                message: 'Event not found'
            });
        }

        event.featured = featured;
        await event.save();

        res.json({
            status: 'success',
            message: `Event ${featured ? 'featured' : 'unfeatured'} successfully`,
            data: {
                event: {
                    _id: event._id,
                    title: event.title,
                    featured: event.featured
                }
            }
        });

    } catch (error) {
        console.error('Admin feature event error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error updating event featured status'
        });
    }
});

// @route   GET /api/admin/analytics
// @desc    Get detailed analytics
// @access  Private (Admin only)
router.get('/analytics', authenticate, authorize('admin'), async (req, res) => {
    try {
        // User growth over last 12 months
        const userGrowth = await User.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: new Date(new Date().getFullYear() - 1, new Date().getMonth(), 1)
                    }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    count: { $sum: 1 },
                    alumni: {
                        $sum: { $cond: [{ $eq: ['$role', 'alumni'] }, 1, 0] }
                    },
                    students: {
                        $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] }
                    }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        // Job posting trends
        const jobTrends = await Job.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: new Date(new Date().getFullYear(), 0, 1)
                    }
                }
            },
            {
                $group: {
                    _id: {
                        month: { $month: '$createdAt' }
                    },
                    count: { $sum: 1 },
                    applications: { $sum: '$applicationsCount' }
                }
            },
            { $sort: { '_id.month': 1 } }
        ]);

        // Event engagement
        const eventEngagement = await Event.aggregate([
            {
                $match: {
                    status: 'published',
                    startDate: {
                        $gte: new Date(new Date().getFullYear(), 0, 1)
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalEvents: { $sum: 1 },
                    totalRegistrations: { $sum: '$analytics.registrations' },
                    averageRegistrations: { $avg: '$analytics.registrations' },
                    totalViews: { $sum: '$analytics.views' }
                }
            }
        ]);

        res.json({
            status: 'success',
            data: {
                userGrowth,
                jobTrends,
                eventEngagement: eventEngagement[0] || {
                    totalEvents: 0,
                    totalRegistrations: 0,
                    averageRegistrations: 0,
                    totalViews: 0
                }
            }
        });

    } catch (error) {
        console.error('Admin analytics error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching analytics data'
        });
    }
});

module.exports = router;
