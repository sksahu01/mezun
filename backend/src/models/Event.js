const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    // Basic Event Information
    title: {
        type: String,
        required: [true, 'Event title is required'],
        trim: true,
        maxlength: [100, 'Event title cannot exceed 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Event description is required'],
        maxlength: [2000, 'Event description cannot exceed 2000 characters']
    },
    shortDescription: {
        type: String,
        maxlength: [200, 'Short description cannot exceed 200 characters']
    },

    // Event Categorization
    type: {
        type: String,
        required: [true, 'Event type is required'],
        enum: [
            'webinar',
            'workshop',
            'seminar',
            'networking',
            'reunion',
            'career-fair',
            'tech-talk',
            'panel-discussion',
            'hackathon',
            'conference',
            'social',
            'fundraiser',
            'other'
        ]
    },
    category: {
        type: String,
        required: [true, 'Event category is required'],
        enum: [
            'Technology',
            'Career Development',
            'Networking',
            'Alumni Reunion',
            'Professional Development',
            'Industry Insights',
            'Entrepreneurship',
            'Research',
            'Social',
            'Fundraising',
            'Education',
            'Other'
        ]
    },
    tags: [{
        type: String,
        trim: true,
        maxlength: [30, 'Tag cannot exceed 30 characters']
    }],

    // Date and Time
    startDate: {
        type: Date,
        required: [true, 'Start date is required'],
        validate: {
            validator: function (value) {
                return value > new Date();
            },
            message: 'Start date must be in the future'
        }
    },
    endDate: {
        type: Date,
        required: [true, 'End date is required'],
        validate: {
            validator: function (value) {
                return value > this.startDate;
            },
            message: 'End date must be after start date'
        }
    },
    timezone: {
        type: String,
        default: 'Europe/Istanbul'
    },
    duration: {
        hours: {
            type: Number,
            min: 0,
            max: 24
        },
        minutes: {
            type: Number,
            min: 0,
            max: 59
        }
    },

    // Location Information
    location: {
        type: {
            type: String,
            enum: ['physical', 'virtual', 'hybrid'],
            required: [true, 'Location type is required']
        },
        venue: {
            name: String,
            address: {
                street: String,
                city: String,
                state: String,
                zipCode: String,
                country: {
                    type: String,
                    default: 'Turkey'
                }
            },
            coordinates: {
                latitude: Number,
                longitude: Number
            },
            capacity: {
                type: Number,
                min: [1, 'Capacity must be at least 1']
            }
        },
        virtual: {
            platform: {
                type: String,
                enum: ['zoom', 'teams', 'meet', 'webex', 'other']
            },
            meetingLink: {
                type: String,
                match: [/^https?:\/\/.*$/, 'Please enter a valid meeting URL']
            },
            meetingId: String,
            passcode: String,
            streamingUrl: String
        }
    },

    // Registration and Attendance
    registration: {
        required: {
            type: Boolean,
            default: true
        },
        deadline: {
            type: Date,
            validate: {
                validator: function (value) {
                    return !value || value <= this.startDate;
                },
                message: 'Registration deadline must be before event start date'
            }
        },
        maxAttendees: {
            type: Number,
            min: [1, 'Maximum attendees must be at least 1']
        },
        currentAttendees: {
            type: Number,
            default: 0,
            min: 0
        },
        waitlistEnabled: {
            type: Boolean,
            default: false
        },
        approvalRequired: {
            type: Boolean,
            default: false
        }
    },

    // Pricing
    pricing: {
        type: {
            type: String,
            enum: ['free', 'paid', 'donation'],
            default: 'free'
        },
        amount: {
            type: Number,
            min: [0, 'Price cannot be negative']
        },
        currency: {
            type: String,
            default: 'TRY',
            enum: ['TRY', 'USD', 'EUR']
        },
        earlyBirdDiscount: {
            percentage: {
                type: Number,
                min: 0,
                max: 100
            },
            deadline: Date
        },
        alumniDiscount: {
            percentage: {
                type: Number,
                min: 0,
                max: 100
            }
        }
    },

    // Organizer Information
    organizer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Event must have an organizer']
    },
    coOrganizers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],

    // Speakers and Guests
    speakers: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        external: {
            name: String,
            title: String,
            company: String,
            bio: String,
            profilePicture: String,
            socialLinks: {
                linkedin: String,
                twitter: String,
                website: String
            }
        },
        topic: String,
        order: {
            type: Number,
            default: 0
        }
    }],

    // Event Content
    agenda: [{
        time: {
            type: String,
            required: true
        },
        title: {
            type: String,
            required: true
        },
        description: String,
        speaker: String,
        duration: Number // in minutes
    }],

    // Media and Resources
    images: [{
        url: {
            type: String,
            required: true
        },
        caption: String,
        isPrimary: {
            type: Boolean,
            default: false
        }
    }],
    documents: [{
        title: {
            type: String,
            required: true
        },
        url: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ['presentation', 'document', 'resource', 'other']
        },
        accessLevel: {
            type: String,
            enum: ['public', 'registered', 'attendees'],
            default: 'registered'
        }
    }],

    // Status and Visibility
    status: {
        type: String,
        enum: ['draft', 'published', 'cancelled', 'completed', 'postponed'],
        default: 'draft'
    },
    visibility: {
        type: String,
        enum: ['public', 'alumni-only', 'private', 'department-only'],
        default: 'alumni-only'
    },
    featured: {
        type: Boolean,
        default: false
    },

    // Department/Program Specific
    targetAudience: {
        departments: [{
            type: String,
            enum: [
                'Computer Engineering',
                'Electrical Engineering',
                'Mechanical Engineering',
                'Civil Engineering',
                'Chemical Engineering',
                'Industrial Engineering',
                'Aerospace Engineering',
                'Biomedical Engineering',
                'Environmental Engineering',
                'Materials Engineering',
                'All Departments'
            ]
        }],
        graduationYears: [{
            type: Number,
            min: 1950,
            max: new Date().getFullYear() + 10
        }],
        roles: [{
            type: String,
            enum: ['student', 'alumni', 'faculty', 'staff', 'all']
        }]
    },

    // Requirements and Prerequisites
    requirements: {
        prerequisites: [String],
        materialsNeeded: [String],
        technicalRequirements: [String]
    },

    // Social and Engagement
    socialLinks: {
        facebook: String,
        twitter: String,
        linkedin: String,
        instagram: String,
        hashtag: String
    },

    // Analytics and Tracking
    analytics: {
        views: {
            type: Number,
            default: 0
        },
        registrations: {
            type: Number,
            default: 0
        },
        actualAttendance: {
            type: Number,
            default: 0
        },
        noShows: {
            type: Number,
            default: 0
        },
        feedback: {
            averageRating: {
                type: Number,
                min: 1,
                max: 5
            },
            totalResponses: {
                type: Number,
                default: 0
            }
        }
    },

    // Notifications
    notifications: {
        reminder24h: {
            type: Boolean,
            default: true
        },
        reminder1h: {
            type: Boolean,
            default: true
        },
        followUp: {
            type: Boolean,
            default: true
        }
    },

    // Recording and Follow-up
    recording: {
        available: {
            type: Boolean,
            default: false
        },
        url: String,
        accessLevel: {
            type: String,
            enum: ['public', 'registered', 'attendees'],
            default: 'attendees'
        },
        downloadable: {
            type: Boolean,
            default: false
        }
    },

    // Comments and Discussion
    allowComments: {
        type: Boolean,
        default: true
    },

    // Internal Notes (Admin only)
    internalNotes: {
        type: String,
        maxlength: [500, 'Internal notes cannot exceed 500 characters'],
        select: false
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better performance
eventSchema.index({ startDate: 1, status: 1 });
eventSchema.index({ type: 1, category: 1 });
eventSchema.index({ organizer: 1 });
eventSchema.index({ title: 'text', description: 'text' });
eventSchema.index({ tags: 1 });
eventSchema.index({ 'targetAudience.departments': 1 });
eventSchema.index({ featured: 1, startDate: 1 });
eventSchema.index({ visibility: 1, status: 1 });
eventSchema.index({ 'location.type': 1 });

// Virtual for event duration
eventSchema.virtual('durationFormatted').get(function () {
    if (!this.duration.hours && !this.duration.minutes) {
        // Calculate from start and end dates
        const diff = new Date(this.endDate) - new Date(this.startDate);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${minutes}m`;
    }

    const hours = this.duration.hours || 0;
    const minutes = this.duration.minutes || 0;
    return `${hours}h ${minutes}m`;
});

// Virtual for registration status
eventSchema.virtual('registrationStatus').get(function () {
    const now = new Date();

    if (this.registration.deadline && now > this.registration.deadline) {
        return 'closed';
    }

    if (this.registration.maxAttendees &&
        this.registration.currentAttendees >= this.registration.maxAttendees) {
        return this.registration.waitlistEnabled ? 'waitlist' : 'full';
    }

    return 'open';
});

// Virtual for time until event
eventSchema.virtual('timeUntilEvent').get(function () {
    const now = new Date();
    const start = new Date(this.startDate);
    const diff = start - now;

    if (diff <= 0) return 'Started';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) {
        return `${days} day${days === 1 ? '' : 's'}`;
    } else {
        return `${hours} hour${hours === 1 ? '' : 's'}`;
    }
});

// Virtual for primary image
eventSchema.virtual('primaryImage').get(function () {
    const primary = this.images.find(img => img.isPrimary);
    return primary ? primary.url : (this.images.length > 0 ? this.images[0].url : null);
});

// Pre-save middleware to calculate duration
eventSchema.pre('save', function (next) {
    if (this.isModified('startDate') || this.isModified('endDate')) {
        const diff = new Date(this.endDate) - new Date(this.startDate);
        this.duration.hours = Math.floor(diff / (1000 * 60 * 60));
        this.duration.minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    }
    next();
});

// Pre-save middleware to ensure only one primary image
eventSchema.pre('save', function (next) {
    if (this.isModified('images')) {
        const primaryImages = this.images.filter(img => img.isPrimary);
        if (primaryImages.length > 1) {
            // Keep only the first primary image
            this.images.forEach((img, index) => {
                if (img.isPrimary && index > 0) {
                    img.isPrimary = false;
                }
            });
        } else if (primaryImages.length === 0 && this.images.length > 0) {
            // Set first image as primary if none is set
            this.images[0].isPrimary = true;
        }
    }
    next();
});

// Static method to find upcoming events
eventSchema.statics.findUpcoming = function (limit = 10, filters = {}) {
    const query = {
        startDate: { $gte: new Date() },
        status: 'published',
        ...filters
    };

    return this.find(query)
        .populate('organizer', 'firstName lastName profilePicture')
        .populate('speakers.user', 'firstName lastName profilePicture currentPosition')
        .sort({ featured: -1, startDate: 1 })
        .limit(limit);
};

// Static method to find events by department
eventSchema.statics.findByDepartment = function (department, limit = 10) {
    return this.find({
        $or: [
            { 'targetAudience.departments': department },
            { 'targetAudience.departments': 'All Departments' },
            { visibility: 'public' }
        ],
        startDate: { $gte: new Date() },
        status: 'published'
    })
        .populate('organizer', 'firstName lastName profilePicture')
        .sort({ startDate: 1 })
        .limit(limit);
};

// Static method to get event statistics
eventSchema.statics.getStatistics = function () {
    return this.aggregate([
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
                averageAttendance: { $avg: '$analytics.actualAttendance' }
            }
        }
    ]);
};

// Static method for event search
eventSchema.statics.search = function (filters, options = {}) {
    const query = { status: 'published' };

    // Date range filter
    if (filters.startDate && filters.endDate) {
        query.startDate = {
            $gte: new Date(filters.startDate),
            $lte: new Date(filters.endDate)
        };
    } else if (filters.upcoming) {
        query.startDate = { $gte: new Date() };
    }

    // Type filter
    if (filters.type && filters.type !== 'all') {
        query.type = filters.type;
    }

    // Category filter
    if (filters.category && filters.category !== 'all') {
        query.category = filters.category;
    }

    // Location type filter
    if (filters.locationType && filters.locationType !== 'all') {
        query['location.type'] = filters.locationType;
    }

    // Department filter
    if (filters.department && filters.department !== 'all') {
        query.$or = [
            { 'targetAudience.departments': filters.department },
            { 'targetAudience.departments': 'All Departments' }
        ];
    }

    // Text search
    if (filters.searchText) {
        query.$text = { $search: filters.searchText };
    }

    // Pricing filter
    if (filters.pricing && filters.pricing !== 'all') {
        query['pricing.type'] = filters.pricing;
    }

    const sort = {};
    switch (options.sortBy) {
        case 'date-asc':
            sort.startDate = 1;
            break;
        case 'date-desc':
            sort.startDate = -1;
            break;
        case 'popular':
            sort['analytics.registrations'] = -1;
            break;
        case 'relevance':
            if (filters.searchText) {
                sort.score = { $meta: 'textScore' };
            } else {
                sort.featured = -1;
                sort.startDate = 1;
            }
            break;
        default:
            sort.featured = -1;
            sort.startDate = 1;
    }

    return this.find(query)
        .populate('organizer', 'firstName lastName profilePicture')
        .populate('speakers.user', 'firstName lastName profilePicture currentPosition')
        .sort(sort)
        .limit(options.limit || 20)
        .skip(options.skip || 0);
};

module.exports = mongoose.model('Event', eventSchema);
