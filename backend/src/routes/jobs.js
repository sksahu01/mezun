const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Job = require('../models/Job');
const { authenticate, authorize, requireAlumni, requireOwnershipOrAdmin, optionalAuth } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/jobs
// @desc    Get all jobs with filtering and search
// @access  Public (with optional auth for better personalization)
router.get('/', optionalAuth, [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    query('category').optional().isString(),
    query('level').optional().isIn(['entry', 'mid', 'senior', 'lead', 'executive']),
    query('type').optional().isIn(['full-time', 'part-time', 'contract', 'internship', 'freelance']),
    query('location').optional().isString(),
    query('remote').optional().isBoolean(),
    query('skills').optional().isString(),
    query('minSalary').optional().isNumeric(),
    query('maxSalary').optional().isNumeric(),
    query('search').optional().isString(),
    query('sortBy').optional().isIn(['newest', 'oldest', 'salary-high', 'salary-low', 'deadline', 'relevance'])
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

        // Build filters object
        const filters = {};

        if (req.query.category && req.query.category !== 'all') {
            filters.category = req.query.category;
        }

        if (req.query.level && req.query.level !== 'all') {
            filters.level = req.query.level;
        }

        if (req.query.type && req.query.type !== 'all') {
            filters.type = req.query.type;
        }

        if (req.query.location) {
            filters.location = req.query.location;
        }

        if (req.query.remote === 'true') {
            filters.remoteOnly = true;
        } else if (req.query.remote === 'false') {
            filters.includeRemote = false;
        }

        if (req.query.skills) {
            filters.skills = req.query.skills.split(',').map(skill => skill.trim());
        }

        if (req.query.minSalary) {
            filters.minSalary = parseFloat(req.query.minSalary);
        }

        if (req.query.maxSalary) {
            filters.maxSalary = parseFloat(req.query.maxSalary);
        }

        if (req.query.search) {
            filters.searchText = req.query.search;
        }

        const options = {
            sortBy: req.query.sortBy || 'newest',
            limit,
            skip
        };

        // Use the static method for advanced search
        const jobs = await Job.advancedSearch(filters, options);

        // Get total count for pagination
        const totalQuery = { status: 'active', applicationDeadline: { $gte: new Date() } };
        const total = await Job.countDocuments(totalQuery);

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
        console.error('Get jobs error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching jobs'
        });
    }
});

// @route   GET /api/jobs/featured
// @desc    Get featured jobs
// @access  Public
router.get('/featured', [
    query('limit').optional().isInt({ min: 1, max: 20 }).withMessage('Limit must be between 1 and 20')
], async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 6;

        const jobs = await Job.find({
            status: 'active',
            featured: true,
            applicationDeadline: { $gte: new Date() }
        })
            .populate('postedBy', 'firstName lastName profilePicture currentPosition')
            .sort({ createdAt: -1 })
            .limit(limit);

        res.json({
            status: 'success',
            data: {
                jobs
            }
        });

    } catch (error) {
        console.error('Get featured jobs error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching featured jobs'
        });
    }
});

// @route   GET /api/jobs/stats
// @desc    Get job statistics
// @access  Public
router.get('/stats', async (req, res) => {
    try {
        const stats = await Job.getStatistics();

        // Category breakdown
        const categoryStats = await Job.aggregate([
            { $match: { status: 'active' } },
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 },
                    avgSalaryMin: { $avg: '$salary.min' },
                    avgSalaryMax: { $avg: '$salary.max' }
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Location breakdown
        const locationStats = await Job.aggregate([
            { $match: { status: 'active' } },
            {
                $group: {
                    _id: '$location.city',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        res.json({
            status: 'success',
            data: {
                overview: stats[0] || {
                    totalJobs: 0,
                    activeJobs: 0,
                    totalApplications: 0,
                    averageViews: 0
                },
                categoryBreakdown: categoryStats,
                topLocations: locationStats
            }
        });

    } catch (error) {
        console.error('Get job stats error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching job statistics'
        });
    }
});

// @route   POST /api/jobs
// @desc    Create a new job posting
// @access  Private (Alumni, Recruiters, Admin)
router.post('/', authenticate, authorize('alumni', 'recruiter', 'admin'), [
    body('title').trim().isLength({ min: 5, max: 100 }).withMessage('Title must be between 5 and 100 characters'),
    body('company').trim().isLength({ min: 2, max: 100 }).withMessage('Company name must be between 2 and 100 characters'),
    body('description').isLength({ min: 50, max: 2000 }).withMessage('Description must be between 50 and 2000 characters'),
    body('type').isIn(['full-time', 'part-time', 'contract', 'internship', 'freelance']),
    body('category').notEmpty().withMessage('Category is required'),
    body('level').isIn(['entry', 'mid', 'senior', 'lead', 'executive']),
    body('location.city').trim().notEmpty().withMessage('City is required'),
    body('location.state').trim().notEmpty().withMessage('State is required'),
    body('applicationDeadline').isISO8601().withMessage('Valid application deadline is required'),
    body('salary.min').optional().isNumeric().withMessage('Minimum salary must be a number'),
    body('salary.max').optional().isNumeric().withMessage('Maximum salary must be a number'),
    body('requirements.skills').optional().isArray({ max: 20 }).withMessage('Maximum 20 skills allowed')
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

        // Check if deadline is in the future
        const deadline = new Date(req.body.applicationDeadline);
        if (deadline <= new Date()) {
            return res.status(400).json({
                status: 'error',
                message: 'Application deadline must be in the future'
            });
        }

        // Validate salary range
        if (req.body.salary?.min && req.body.salary?.max &&
            req.body.salary.min > req.body.salary.max) {
            return res.status(400).json({
                status: 'error',
                message: 'Minimum salary cannot be greater than maximum salary'
            });
        }

        const jobData = {
            ...req.body,
            postedBy: req.user._id,
            postedByRole: req.user.role
        };

        const job = new Job(jobData);
        await job.save();

        await job.populate('postedBy', 'firstName lastName profilePicture currentPosition');

        res.status(201).json({
            status: 'success',
            message: 'Job posted successfully',
            data: {
                job
            }
        });

    } catch (error) {
        console.error('Create job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error creating job posting'
        });
    }
});

// @route   GET /api/jobs/:id
// @desc    Get single job by ID
// @access  Public (with optional auth for view tracking)
router.get('/:id', optionalAuth, async (req, res) => {
    try {
        const job = await Job.findById(req.params.id)
            .populate('postedBy', 'firstName lastName profilePicture currentPosition');

        if (!job) {
            return res.status(404).json({
                status: 'error',
                message: 'Job not found'
            });
        }

        // Increment view count if not the job poster
        if (!req.user || req.user._id.toString() !== job.postedBy._id.toString()) {
            await Job.findByIdAndUpdate(job._id, { $inc: { views: 1 } });
        }

        // Get similar jobs
        const similarJobs = await Job.findSimilar(job._id, 5);

        res.json({
            status: 'success',
            data: {
                job,
                similarJobs
            }
        });

    } catch (error) {
        console.error('Get job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching job'
        });
    }
});

// @route   PUT /api/jobs/:id
// @desc    Update job posting
// @access  Private (Job owner or admin)
router.put('/:id', authenticate, [
    body('title').optional().trim().isLength({ min: 5, max: 100 }),
    body('company').optional().trim().isLength({ min: 2, max: 100 }),
    body('description').optional().isLength({ min: 50, max: 2000 }),
    body('type').optional().isIn(['full-time', 'part-time', 'contract', 'internship', 'freelance']),
    body('level').optional().isIn(['entry', 'mid', 'senior', 'lead', 'executive']),
    body('status').optional().isIn(['active', 'paused', 'filled', 'expired', 'cancelled']),
    body('applicationDeadline').optional().isISO8601(),
    body('salary.min').optional().isNumeric(),
    body('salary.max').optional().isNumeric()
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

        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({
                status: 'error',
                message: 'Job not found'
            });
        }

        // Check ownership or admin access
        if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied. You can only edit your own job postings.'
            });
        }

        // Validate new deadline if provided
        if (req.body.applicationDeadline) {
            const newDeadline = new Date(req.body.applicationDeadline);
            if (newDeadline <= new Date()) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Application deadline must be in the future'
                });
            }
        }

        // Validate salary range if provided
        const newSalary = { ...job.salary.toObject(), ...req.body.salary };
        if (newSalary.min && newSalary.max && newSalary.min > newSalary.max) {
            return res.status(400).json({
                status: 'error',
                message: 'Minimum salary cannot be greater than maximum salary'
            });
        }

        // Update allowed fields
        const allowedUpdates = [
            'title', 'company', 'description', 'type', 'category', 'level',
            'location', 'salary', 'requirements', 'companyInfo', 'benefits',
            'applicationDeadline', 'applicationMethod', 'applicationEmail',
            'applicationUrl', 'tags', 'featured', 'priority'
        ];

        // Only admin can update certain fields
        if (req.user.role === 'admin') {
            allowedUpdates.push('status', 'approved', 'featured');
        }

        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                if (typeof req.body[key] === 'object' && req.body[key] !== null && !Array.isArray(req.body[key])) {
                    // For nested objects, merge with existing values
                    job[key] = { ...job[key].toObject(), ...req.body[key] };
                } else {
                    job[key] = req.body[key];
                }
            }
        });

        await job.save();
        await job.populate('postedBy', 'firstName lastName profilePicture currentPosition');

        res.json({
            status: 'success',
            message: 'Job updated successfully',
            data: {
                job
            }
        });

    } catch (error) {
        console.error('Update job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error updating job'
        });
    }
});

// @route   DELETE /api/jobs/:id
// @desc    Delete job posting
// @access  Private (Job owner or admin)
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({
                status: 'error',
                message: 'Job not found'
            });
        }

        // Check ownership or admin access
        if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                status: 'error',
                message: 'Access denied. You can only delete your own job postings.'
            });
        }

        // Soft delete - mark as cancelled
        job.status = 'cancelled';
        await job.save();

        res.json({
            status: 'success',
            message: 'Job posting deleted successfully'
        });

    } catch (error) {
        console.error('Delete job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error deleting job'
        });
    }
});

// @route   POST /api/jobs/:id/apply
// @desc    Apply to a job
// @access  Private
router.post('/:id/apply', authenticate, [
    body('coverLetter').optional().isLength({ max: 1000 }).withMessage('Cover letter cannot exceed 1000 characters'),
    body('resumeUrl').optional().isURL().withMessage('Resume URL must be valid')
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

        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({
                status: 'error',
                message: 'Job not found'
            });
        }

        if (job.status !== 'active') {
            return res.status(400).json({
                status: 'error',
                message: 'This job is no longer accepting applications'
            });
        }

        if (new Date() > job.applicationDeadline) {
            return res.status(400).json({
                status: 'error',
                message: 'Application deadline has passed'
            });
        }

        // Can't apply to your own job
        if (job.postedBy.toString() === req.user._id.toString()) {
            return res.status(400).json({
                status: 'error',
                message: 'Cannot apply to your own job posting'
            });
        }

        // This would require a separate JobApplication model
        // For now, just increment the applications count
        await Job.findByIdAndUpdate(job._id, { $inc: { applicationsCount: 1 } });

        res.json({
            status: 'success',
            message: 'Application submitted successfully',
            note: 'Job application system will be fully implemented with JobApplication model'
        });

    } catch (error) {
        console.error('Apply to job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error submitting application'
        });
    }
});

// @route   POST /api/jobs/:id/save
// @desc    Save/unsave a job
// @access  Private
router.post('/:id/save', authenticate, async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({
                status: 'error',
                message: 'Job not found'
            });
        }

        // This would require a separate SavedJobs model or user field
        // For now, just increment the saved count
        await Job.findByIdAndUpdate(job._id, { $inc: { savedCount: 1 } });

        res.json({
            status: 'success',
            message: 'Job saved successfully',
            note: 'Saved jobs system will be fully implemented with user savedJobs field'
        });

    } catch (error) {
        console.error('Save job error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error saving job'
        });
    }
});

// @route   GET /api/jobs/user/:userId
// @desc    Get jobs posted by a specific user
// @access  Public
router.get('/user/:userId', [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 20 }),
    query('status').optional().isIn(['active', 'paused', 'filled', 'expired', 'cancelled'])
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
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const query = { postedBy: req.params.userId };

        if (req.query.status) {
            query.status = req.query.status;
        } else {
            query.status = { $in: ['active', 'paused', 'filled'] }; // Don't show cancelled by default
        }

        const jobs = await Job.find(query)
            .populate('postedBy', 'firstName lastName profilePicture')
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
        console.error('Get user jobs error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching user jobs'
        });
    }
});

module.exports = router;
