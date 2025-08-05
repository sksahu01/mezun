const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    // Basic Job Information
    title: {
        type: String,
        required: [true, 'Job title is required'],
        trim: true,
        maxlength: [100, 'Job title cannot exceed 100 characters']
    },
    company: {
        type: String,
        required: [true, 'Company name is required'],
        trim: true,
        maxlength: [100, 'Company name cannot exceed 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Job description is required'],
        maxlength: [2000, 'Job description cannot exceed 2000 characters']
    },

    // Job Details
    type: {
        type: String,
        required: [true, 'Job type is required'],
        enum: ['full-time', 'part-time', 'contract', 'internship', 'freelance'],
        default: 'full-time'
    },
    category: {
        type: String,
        required: [true, 'Job category is required'],
        enum: [
            'Software Engineering',
            'Data Science',
            'Machine Learning',
            'Artificial Intelligence',
            'Cybersecurity',
            'Cloud Computing',
            'DevOps',
            'Mobile Development',
            'Web Development',
            'Product Management',
            'Project Management',
            'Quality Assurance',
            'UI/UX Design',
            'Research & Development',
            'Consulting',
            'Sales & Marketing',
            'Business Analysis',
            'System Administration',
            'Network Engineering',
            'Hardware Engineering',
            'Other'
        ]
    },
    level: {
        type: String,
        required: [true, 'Experience level is required'],
        enum: ['entry', 'mid', 'senior', 'lead', 'executive'],
        default: 'entry'
    },

    // Location and Remote Work
    location: {
        city: {
            type: String,
            required: [true, 'City is required'],
            trim: true
        },
        state: {
            type: String,
            required: [true, 'State is required'],
            trim: true
        },
        country: {
            type: String,
            required: [true, 'Country is required'],
            trim: true,
            default: 'Turkey'
        },
        isRemote: {
            type: Boolean,
            default: false
        },
        remoteType: {
            type: String,
            enum: ['fully-remote', 'hybrid', 'remote-friendly', 'on-site'],
            default: 'on-site'
        }
    },

    // Compensation
    salary: {
        min: {
            type: Number,
            min: [0, 'Minimum salary cannot be negative']
        },
        max: {
            type: Number,
            min: [0, 'Maximum salary cannot be negative']
        },
        currency: {
            type: String,
            default: 'TRY',
            enum: ['TRY', 'USD', 'EUR', 'GBP']
        },
        period: {
            type: String,
            enum: ['hourly', 'monthly', 'annually'],
            default: 'monthly'
        },
        negotiable: {
            type: Boolean,
            default: true
        }
    },

    // Requirements and Qualifications
    requirements: {
        education: [{
            type: String,
            enum: ['High School', 'Associate', 'Bachelor', 'Master', 'PhD', 'Certification']
        }],
        experience: {
            min: {
                type: Number,
                default: 0,
                min: [0, 'Minimum experience cannot be negative']
            },
            max: {
                type: Number,
                min: [0, 'Maximum experience cannot be negative']
            }
        },
        skills: [{
            name: {
                type: String,
                required: true,
                trim: true
            },
            level: {
                type: String,
                enum: ['beginner', 'intermediate', 'advanced', 'expert'],
                default: 'intermediate'
            },
            required: {
                type: Boolean,
                default: true
            }
        }],
        languages: [{
            language: {
                type: String,
                required: true
            },
            level: {
                type: String,
                enum: ['basic', 'conversational', 'fluent', 'native'],
                default: 'conversational'
            }
        }],
        certifications: [String]
    },

    // Company Information
    companyInfo: {
        size: {
            type: String,
            enum: ['startup', 'small', 'medium', 'large', 'enterprise'],
            default: 'medium'
        },
        industry: {
            type: String,
            enum: [
                'Technology',
                'Healthcare',
                'Finance',
                'Education',
                'E-commerce',
                'Manufacturing',
                'Consulting',
                'Government',
                'Non-profit',
                'Entertainment',
                'Transportation',
                'Energy',
                'Real Estate',
                'Other'
            ]
        },
        website: {
            type: String,
            match: [/^https?:\/\/.*$/, 'Please enter a valid website URL']
        },
        logo: String,
        description: {
            type: String,
            maxlength: [500, 'Company description cannot exceed 500 characters']
        }
    },

    // Benefits and Perks
    benefits: [{
        type: String,
        enum: [
            'Health Insurance',
            'Dental Insurance',
            'Vision Insurance',
            'Life Insurance',
            'Retirement Plan',
            'Paid Time Off',
            'Flexible Hours',
            'Remote Work',
            'Professional Development',
            'Training Budget',
            'Conference Attendance',
            'Gym Membership',
            'Free Meals',
            'Transportation',
            'Stock Options',
            'Bonus Program',
            'Performance Incentives',
            'Childcare',
            'Parental Leave',
            'Other'
        ]
    }],

    // Application Information
    applicationDeadline: {
        type: Date,
        required: [true, 'Application deadline is required'],
        validate: {
            validator: function (value) {
                return value > new Date();
            },
            message: 'Application deadline must be in the future'
        }
    },
    applicationMethod: {
        type: String,
        enum: ['platform', 'email', 'external-link'],
        default: 'platform'
    },
    applicationEmail: {
        type: String,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    applicationUrl: {
        type: String,
        match: [/^https?:\/\/.*$/, 'Please enter a valid URL']
    },

    // Job Status and Metadata
    status: {
        type: String,
        enum: ['active', 'paused', 'filled', 'expired', 'cancelled'],
        default: 'active'
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    },
    featured: {
        type: Boolean,
        default: false
    },

    // Posted By (Alumni/Recruiter)
    postedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Job must be posted by a user']
    },
    postedByRole: {
        type: String,
        enum: ['alumni', 'recruiter', 'admin'],
        required: true
    },

    // Referral Information
    referralBonus: {
        amount: {
            type: Number,
            min: [0, 'Referral bonus cannot be negative']
        },
        currency: {
            type: String,
            default: 'TRY'
        }
    },
    allowReferrals: {
        type: Boolean,
        default: true
    },

    // Statistics and Engagement
    views: {
        type: Number,
        default: 0
    },
    applicationsCount: {
        type: Number,
        default: 0
    },
    savedCount: {
        type: Number,
        default: 0
    },

    // Tags for better searchability
    tags: [{
        type: String,
        trim: true,
        maxlength: [30, 'Tag cannot exceed 30 characters']
    }],

    // Internal Notes (Admin only)
    internalNotes: {
        type: String,
        maxlength: [500, 'Internal notes cannot exceed 500 characters'],
        select: false
    },

    // Approval Status (if moderation is enabled)
    approved: {
        type: Boolean,
        default: true
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvedAt: Date,

    // Auto-close job after deadline
    autoClose: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better search performance
jobSchema.index({ title: 'text', description: 'text', 'companyInfo.description': 'text' });
jobSchema.index({ category: 1, level: 1 });
jobSchema.index({ 'location.city': 1, 'location.country': 1 });
jobSchema.index({ status: 1, applicationDeadline: 1 });
jobSchema.index({ postedBy: 1 });
jobSchema.index({ 'requirements.skills.name': 1 });
jobSchema.index({ tags: 1 });
jobSchema.index({ featured: 1, createdAt: -1 });
jobSchema.index({ 'salary.min': 1, 'salary.max': 1 });

// Virtual for days remaining until deadline
jobSchema.virtual('daysUntilDeadline').get(function () {
    const today = new Date();
    const deadline = new Date(this.applicationDeadline);
    const diffTime = deadline - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
});

// Virtual for formatted salary range
jobSchema.virtual('salaryRange').get(function () {
    if (!this.salary.min && !this.salary.max) return 'Not specified';

    const formatSalary = (amount) => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency: this.salary.currency || 'TRY',
            minimumFractionDigits: 0
        }).format(amount);
    };

    if (this.salary.min && this.salary.max) {
        return `${formatSalary(this.salary.min)} - ${formatSalary(this.salary.max)}`;
    } else if (this.salary.min) {
        return `${formatSalary(this.salary.min)}+`;
    } else if (this.salary.max) {
        return `Up to ${formatSalary(this.salary.max)}`;
    }

    return 'Not specified';
});

// Virtual for job age in days
jobSchema.virtual('daysOld').get(function () {
    const today = new Date();
    const created = new Date(this.createdAt);
    const diffTime = today - created;
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
});

// Pre-save middleware to auto-expire jobs
jobSchema.pre('save', function (next) {
    if (this.autoClose && this.applicationDeadline < new Date() && this.status === 'active') {
        this.status = 'expired';
    }
    next();
});

// Pre-save middleware to set tags based on title and description
jobSchema.pre('save', function (next) {
    if (this.isModified('title') || this.isModified('description')) {
        const text = `${this.title} ${this.description}`.toLowerCase();
        const techTags = [
            'javascript', 'python', 'java', 'react', 'node.js', 'angular', 'vue.js',
            'docker', 'kubernetes', 'aws', 'azure', 'machine learning', 'ai',
            'blockchain', 'mobile', 'ios', 'android', 'devops', 'ci/cd'
        ];

        const foundTags = techTags.filter(tag =>
            text.includes(tag.toLowerCase()) && !this.tags.includes(tag)
        );

        this.tags = [...this.tags, ...foundTags].slice(0, 10); // Limit to 10 tags
    }
    next();
});

// Static method to find similar jobs
jobSchema.statics.findSimilar = function (jobId, limit = 5) {
    return this.findById(jobId)
        .then(job => {
            if (!job) throw new Error('Job not found');

            return this.find({
                _id: { $ne: jobId },
                $or: [
                    { category: job.category },
                    { 'requirements.skills.name': { $in: job.requirements.skills.map(s => s.name) } },
                    { tags: { $in: job.tags } }
                ],
                status: 'active',
                applicationDeadline: { $gte: new Date() }
            })
                .populate('postedBy', 'firstName lastName profilePicture')
                .limit(limit)
                .sort({ createdAt: -1 });
        });
};

// Static method to get job statistics
jobSchema.statics.getStatistics = function () {
    return this.aggregate([
        {
            $group: {
                _id: null,
                totalJobs: { $sum: 1 },
                activeJobs: {
                    $sum: {
                        $cond: [{ $eq: ['$status', 'active'] }, 1, 0]
                    }
                },
                totalApplications: { $sum: '$applicationsCount' },
                averageViews: { $avg: '$views' }
            }
        }
    ]);
};

// Static method for advanced job search
jobSchema.statics.advancedSearch = function (filters, options = {}) {
    const query = { status: 'active', applicationDeadline: { $gte: new Date() } };

    // Location filter
    if (filters.location) {
        if (filters.includeRemote) {
            query.$or = [
                { 'location.city': new RegExp(filters.location, 'i') },
                { 'location.isRemote': true }
            ];
        } else {
            query['location.city'] = new RegExp(filters.location, 'i');
        }
    } else if (filters.remoteOnly) {
        query['location.isRemote'] = true;
    }

    // Category filter
    if (filters.category && filters.category !== 'all') {
        query.category = filters.category;
    }

    // Experience level filter
    if (filters.level && filters.level !== 'all') {
        query.level = filters.level;
    }

    // Job type filter
    if (filters.type && filters.type !== 'all') {
        query.type = filters.type;
    }

    // Salary range filter
    if (filters.minSalary || filters.maxSalary) {
        query.$and = query.$and || [];
        if (filters.minSalary) {
            query.$and.push({
                $or: [
                    { 'salary.min': { $gte: filters.minSalary } },
                    { 'salary.max': { $gte: filters.minSalary } }
                ]
            });
        }
        if (filters.maxSalary) {
            query.$and.push({
                $or: [
                    { 'salary.max': { $lte: filters.maxSalary } },
                    { 'salary.min': { $lte: filters.maxSalary } }
                ]
            });
        }
    }

    // Skills filter
    if (filters.skills && filters.skills.length > 0) {
        query['requirements.skills.name'] = { $in: filters.skills };
    }

    // Text search
    if (filters.searchText) {
        query.$text = { $search: filters.searchText };
    }

    // Company filter
    if (filters.company) {
        query.company = new RegExp(filters.company, 'i');
    }

    const sort = {};
    switch (options.sortBy) {
        case 'salary-high':
            sort['salary.max'] = -1;
            break;
        case 'salary-low':
            sort['salary.min'] = 1;
            break;
        case 'deadline':
            sort.applicationDeadline = 1;
            break;
        case 'relevance':
            if (filters.searchText) {
                sort.score = { $meta: 'textScore' };
            } else {
                sort.createdAt = -1;
            }
            break;
        default:
            sort.featured = -1;
            sort.createdAt = -1;
    }

    return this.find(query)
        .populate('postedBy', 'firstName lastName profilePicture currentPosition')
        .sort(sort)
        .limit(options.limit || 20)
        .skip(options.skip || 0);
};

module.exports = mongoose.model('Job', jobSchema);
