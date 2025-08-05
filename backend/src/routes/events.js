const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Event = require('../models/Event');
const { authenticate, authorize, requireOwnershipOrAdmin, optionalAuth } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/events
// @desc    Get all events with filtering
// @access  Public (with optional auth for better personalization)
router.get('/', optionalAuth, [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    query('type').optional().isString(),
    query('category').optional().isString(),
    query('upcoming').optional().isBoolean(),
    query('department').optional().isString(),
    query('search').optional().isString(),
    query('sortBy').optional().isIn(['date-asc', 'date-desc', 'popular', 'relevance'])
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

        // Build filters
        const filters = {};

        if (req.query.type && req.query.type !== 'all') {
            filters.type = req.query.type;
        }

        if (req.query.category && req.query.category !== 'all') {
            filters.category = req.query.category;
        }

        if (req.query.upcoming === 'true' || !req.query.hasOwnProperty('upcoming')) {
            filters.upcoming = true;
        }

        if (req.query.department && req.query.department !== 'all') {
            filters.department = req.query.department;
        }

        if (req.query.search) {
            filters.searchText = req.query.search;
        }

        const options = {
            sortBy: req.query.sortBy || 'date-asc',
            limit,
            skip
        };

        const events = await Event.search(filters, options);

        // Get total count
        const totalQuery = { status: 'published' };
        const total = await Event.countDocuments(totalQuery);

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
        console.error('Get events error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching events'
        });
    }
});

// @route   GET /api/events/upcoming
// @desc    Get upcoming events
// @access  Public
router.get('/upcoming', [
    query('limit').optional().isInt({ min: 1, max: 20 }).withMessage('Limit must be between 1 and 20'),
    query('department').optional().isString()
], async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const filters = {};

        if (req.query.department) {
            filters['targetAudience.departments'] = req.query.department;
        }

        const events = await Event.findUpcoming(limit, filters);

        res.json({
            status: 'success',
            data: {
                events
            }
        });

    } catch (error) {
        console.error('Get upcoming events error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching upcoming events'
        });
    }
});

// @route   GET /api/events/featured
// @desc    Get featured events
// @access  Public
router.get('/featured', [
    query('limit').optional().isInt({ min: 1, max: 10 }).withMessage('Limit must be between 1 and 10')
], async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 5;

        const events = await Event.find({
            status: 'published',
            featured: true,
            startDate: { $gte: new Date() }
        })
            .populate('organizer', 'firstName lastName profilePicture')
            .populate('speakers.user', 'firstName lastName profilePicture currentPosition')
            .sort({ startDate: 1 })
            .limit(limit);

        res.json({
            status: 'success',
            data: {
                events
            }
        });

    } catch (error) {
        console.error('Get featured events error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching featured events'
        });
    }
});

// @route   GET /api/events/stats
// @desc    Get event statistics
// @access  Public
router.get('/stats', async (req, res) => {
    try {
        const stats = await Event.getStatistics();

        // Type breakdown
        const typeStats = await Event.aggregate([
            { $match: { status: 'published' } },
            {
                $group: {
                    _id: '$type',
                    count: { $sum: 1 },
                    avgRegistrations: { $avg: '$analytics.registrations' }
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Monthly breakdown for this year
        const monthlyStats = await Event.aggregate([
            {
                $match: {
                    status: 'published',
                    startDate: {
                        $gte: new Date(new Date().getFullYear(), 0, 1),
                        $lte: new Date(new Date().getFullYear(), 11, 31)
                    }
                }
            },
            {
                $group: {
                    _id: { $month: '$startDate' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            status: 'success',
            data: {
                overview: stats[0] || {
                    totalEvents: 0,
                    upcomingEvents: 0,
                    totalRegistrations: 0,
                    averageAttendance: 0
                },
                typeBreakdown: typeStats,
                monthlyBreakdown: monthlyStats
            }
        });

    } catch (error) {
        console.error('Get event stats error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching event statistics'
        });
    }
});

// @route   POST /api/events
// @desc    Create a new event
// @access  Private (Alumni, Admin)
router.post('/', authenticate, authorize('alumni', 'admin'), [
    body('title').trim().isLength({ min: 5, max: 100 }).withMessage('Title must be between 5 and 100 characters'),
    body('description').isLength({ min: 50, max: 2000 }).withMessage('Description must be between 50 and 2000 characters'),
    body('type').isIn(['webinar', 'workshop', 'seminar', 'networking', 'reunion', 'career-fair', 'tech-talk', 'panel-discussion', 'hackathon', 'conference', 'social', 'fundraiser', 'other']),
    body('category').notEmpty().withMessage('Category is required'),
    body('startDate').isISO8601().withMessage('Valid start date is required'),
    body('endDate').isISO8601().withMessage('Valid end date is required'),
    body('location.type').isIn(['physical', 'virtual', 'hybrid']).withMessage('Valid location type is required')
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

        // Validate dates
        const startDate = new Date(req.body.startDate);
        const endDate = new Date(req.body.endDate);

        if (startDate <= new Date()) {
            return res.status(400).json({
                status: 'error',
                message: 'Start date must be in the future'
            });
        }

        if (endDate <= startDate) {
            return res.status(400).json({
                status: 'error',
                message: 'End date must be after start date'
            });
        }

        const eventData = {
            ...req.body,
            organizer: req.user._id
        };

        const event = new Event(eventData);
        await event.save();

        await event.populate('organizer', 'firstName lastName profilePicture');

        res.status(201).json({
            status: 'success',
            message: 'Event created successfully',
            data: {
                event
            }
        });

    } catch (error) {
        console.error('Create event error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error creating event'
        });
    }
});

// @route   GET /api/events/:id
// @desc    Get single event by ID
// @access  Public (with optional auth for view tracking)
router.get('/:id', optionalAuth, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate('organizer', 'firstName lastName profilePicture currentPosition')
            .populate('coOrganizers', 'firstName lastName profilePicture')
            .populate('speakers.user', 'firstName lastName profilePicture currentPosition');

        if (!event) {
            return res.status(404).json({
                status: 'error',
                message: 'Event not found'
            });
        }

        // Check visibility
        if (event.visibility === 'private' &&
            (!req.user || (req.user._id.toString() !== event.organizer._id.toString() && req.user.role !== 'admin'))) {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied. This event is private.'
            });
        }

        // Increment view count if not the organizer
        if (!req.user || req.user._id.toString() !== event.organizer._id.toString()) {
            await Event.findByIdAndUpdate(event._id, { $inc: { 'analytics.views': 1 } });
        }

        res.json({
            status: 'success',
            data: {
                event
            }
        });

    } catch (error) {
        console.error('Get event error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching event'
        });
    }
});

// @route   PUT /api/events/:id
// @desc    Update event
// @access  Private (Event organizer or admin)
router.put('/:id', authenticate, [
    body('title').optional().trim().isLength({ min: 5, max: 100 }),
    body('description').optional().isLength({ min: 50, max: 2000 }),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    body('status').optional().isIn(['draft', 'published', 'cancelled', 'completed', 'postponed'])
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

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                status: 'error',
                message: 'Event not found'
            });
        }

        // Check ownership or admin access
        if (event.organizer.toString() !== req.user._id.toString() &&
            !event.coOrganizers.includes(req.user._id) &&
            req.user.role !== 'admin') {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied. You can only edit events you organize.'
            });
        }

        // Validate new dates if provided
        if (req.body.startDate || req.body.endDate) {
            const newStartDate = req.body.startDate ? new Date(req.body.startDate) : event.startDate;
            const newEndDate = req.body.endDate ? new Date(req.body.endDate) : event.endDate;

            if (newStartDate <= new Date()) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Start date must be in the future'
                });
            }

            if (newEndDate <= newStartDate) {
                return res.status(400).json({
                    status: 'error',
                    message: 'End date must be after start date'
                });
            }
        }

        // Update allowed fields
        const allowedUpdates = [
            'title', 'description', 'shortDescription', 'type', 'category',
            'startDate', 'endDate', 'location', 'registration', 'pricing',
            'speakers', 'agenda', 'images', 'documents', 'targetAudience',
            'requirements', 'socialLinks', 'notifications', 'recording',
            'allowComments'
        ];

        // Only admin and organizer can update certain fields
        if (req.user.role === 'admin' || event.organizer.toString() === req.user._id.toString()) {
            allowedUpdates.push('status', 'visibility', 'featured');
        }

        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                if (typeof req.body[key] === 'object' && req.body[key] !== null && !Array.isArray(req.body[key])) {
                    event[key] = { ...event[key].toObject(), ...req.body[key] };
                } else {
                    event[key] = req.body[key];
                }
            }
        });

        await event.save();
        await event.populate('organizer', 'firstName lastName profilePicture');

        res.json({
            status: 'success',
            message: 'Event updated successfully',
            data: {
                event
            }
        });

    } catch (error) {
        console.error('Update event error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error updating event'
        });
    }
});

// @route   DELETE /api/events/:id
// @desc    Delete event
// @access  Private (Event organizer or admin)
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                status: 'error',
                message: 'Event not found'
            });
        }

        // Check ownership or admin access
        if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied. You can only delete events you organize.'
            });
        }

        // Mark as cancelled instead of deleting
        event.status = 'cancelled';
        await event.save();

        res.json({
            status: 'success',
            message: 'Event cancelled successfully'
        });

    } catch (error) {
        console.error('Delete event error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error deleting event'
        });
    }
});

// @route   POST /api/events/:id/register
// @desc    Register for an event
// @access  Private
router.post('/:id/register', authenticate, async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                status: 'error',
                message: 'Event not found'
            });
        }

        if (event.status !== 'published') {
            return res.status(400).json({
                status: 'error',
                message: 'Event is not available for registration'
            });
        }

        if (event.registration.deadline && new Date() > event.registration.deadline) {
            return res.status(400).json({
                status: 'error',
                message: 'Registration deadline has passed'
            });
        }

        if (event.registration.maxAttendees &&
            event.registration.currentAttendees >= event.registration.maxAttendees) {
            return res.status(400).json({
                status: 'error',
                message: 'Event is full'
            });
        }

        // This would require a separate EventRegistration model
        // For now, just increment the registration count
        await Event.findByIdAndUpdate(event._id, {
            $inc: {
                'registration.currentAttendees': 1,
                'analytics.registrations': 1
            }
        });

        res.json({
            status: 'success',
            message: 'Successfully registered for event',
            note: 'Event registration system will be fully implemented with EventRegistration model'
        });

    } catch (error) {
        console.error('Register for event error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error registering for event'
        });
    }
});

module.exports = router;
