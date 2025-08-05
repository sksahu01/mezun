const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    // Basic Information
    firstName: {
        type: String,
        required: [true, 'First name is required'],
        trim: true,
        maxlength: [50, 'First name cannot exceed 50 characters']
    },
    lastName: {
        type: String,
        required: [true, 'Last name is required'],
        trim: true,
        maxlength: [50, 'Last name cannot exceed 50 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters'],
        select: false
    },

    // Profile Information
    profilePicture: {
        type: String,
        default: ''
    },
    bio: {
        type: String,
        maxlength: [500, 'Bio cannot exceed 500 characters']
    },

    // Academic Information
    studentId: {
        type: String,
        unique: true,
        sparse: true
    },
    department: {
        type: String,
        required: [true, 'Department is required'],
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
            'Materials Engineering'
        ]
    },
    graduationYear: {
        type: Number,
        required: [true, 'Graduation year is required'],
        min: [1950, 'Invalid graduation year'],
        max: [new Date().getFullYear() + 6, 'Invalid graduation year']
    },
    degree: {
        type: String,
        required: [true, 'Degree is required'],
        enum: ['Bachelor', 'Master', 'PhD', 'Associate']
    },
    gpa: {
        type: Number,
        min: [0, 'GPA cannot be negative'],
        max: [10, 'GPA cannot exceed 10.0']
    },

    // Professional Information
    currentPosition: {
        title: {
            type: String,
            maxlength: [100, 'Position title cannot exceed 100 characters']
        },
        company: {
            type: String,
            maxlength: [100, 'Company name cannot exceed 100 characters']
        },
        location: {
            type: String,
            maxlength: [100, 'Location cannot exceed 100 characters']
        },
        startDate: Date,
        description: {
            type: String,
            maxlength: [500, 'Description cannot exceed 500 characters']
        }
    },

    // Experience History
    experience: [{
        title: {
            type: String,
            required: true,
            maxlength: [100, 'Position title cannot exceed 100 characters']
        },
        company: {
            type: String,
            required: true,
            maxlength: [100, 'Company name cannot exceed 100 characters']
        },
        location: String,
        startDate: {
            type: Date,
            required: true
        },
        endDate: Date,
        current: {
            type: Boolean,
            default: false
        },
        description: {
            type: String,
            maxlength: [500, 'Description cannot exceed 500 characters']
        }
    }],

    // Skills and Interests
    skills: [{
        type: String,
        maxlength: [50, 'Skill name cannot exceed 50 characters']
    }],
    interests: [{
        type: String,
        maxlength: [50, 'Interest cannot exceed 50 characters']
    }],

    // Contact Information
    phone: {
        type: String,
        match: [/^\+?[\d\s\-\(\)]+$/, 'Please enter a valid phone number']
    },
    location: {
        city: String,
        state: String,
        country: String,
        timezone: String
    },

    // Social Media Links
    socialLinks: {
        linkedin: {
            type: String,
            match: [/^https?:\/\/(www\.)?linkedin\.com\/.*$/, 'Please enter a valid LinkedIn URL']
        },
        github: {
            type: String,
            match: [/^https?:\/\/(www\.)?github\.com\/.*$/, 'Please enter a valid GitHub URL']
        },
        twitter: {
            type: String,
            match: [/^https?:\/\/(www\.)?twitter\.com\/.*$/, 'Please enter a valid Twitter URL']
        },
        website: {
            type: String,
            match: [/^https?:\/\/.*$/, 'Please enter a valid website URL']
        }
    },

    // User Role and Status
    role: {
        type: String,
        enum: ['student', 'alumni', 'admin', 'recruiter'],
        default: 'student'
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active'
    },

    // Privacy Settings
    privacy: {
        profileVisibility: {
            type: String,
            enum: ['public', 'alumni-only', 'private'],
            default: 'alumni-only'
        },
        contactInfoVisible: {
            type: Boolean,
            default: false
        },
        showInDirectory: {
            type: Boolean,
            default: true
        }
    },

    // Mentorship Information
    mentorship: {
        isMentor: {
            type: Boolean,
            default: false
        },
        mentorAreas: [{
            type: String,
            enum: [
                'Career Guidance',
                'Technical Skills',
                'Leadership',
                'Entrepreneurship',
                'Job Search',
                'Graduate School',
                'Research',
                'Industry Transition',
                'Work-Life Balance',
                'Networking'
            ]
        }],
        availability: {
            type: String,
            enum: ['very-active', 'active', 'limited', 'not-available'],
            default: 'not-available'
        },
        maxMentees: {
            type: Number,
            default: 0,
            min: [0, 'Max mentees cannot be negative'],
            max: [10, 'Max mentees cannot exceed 10']
        }
    },

    // Notification Preferences
    notifications: {
        email: {
            jobAlerts: { type: Boolean, default: true },
            eventReminders: { type: Boolean, default: true },
            mentorshipRequests: { type: Boolean, default: true },
            forumActivity: { type: Boolean, default: false },
            newsletter: { type: Boolean, default: true }
        },
        push: {
            jobAlerts: { type: Boolean, default: false },
            eventReminders: { type: Boolean, default: true },
            mentorshipRequests: { type: Boolean, default: true },
            forumActivity: { type: Boolean, default: false }
        }
    },

    // Account Security
    emailVerified: {
        type: Boolean,
        default: false
    },
    emailVerificationToken: String,
    passwordResetToken: String,
    passwordResetExpires: Date,

    // Activity Tracking
    lastLogin: Date,
    lastActive: Date,
    profileCompleteness: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },

    // Gamification
    points: {
        type: Number,
        default: 0,
        min: 0
    },
    badges: [{
        name: String,
        description: String,
        earnedAt: {
            type: Date,
            default: Date.now
        },
        icon: String
    }],

    // Analytics
    profileViews: {
        type: Number,
        default: 0
    },
    connectionsCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ department: 1, graduationYear: 1 });
userSchema.index({ 'currentPosition.company': 1 });
userSchema.index({ skills: 1 });
userSchema.index({ role: 1, status: 1 });
userSchema.index({ 'mentorship.isMentor': 1, 'mentorship.mentorAreas': 1 });

// Virtual for full name
userSchema.virtual('fullName').get(function () {
    return `${this.firstName} ${this.lastName}`;
});

// Virtual for years since graduation
userSchema.virtual('yearsSinceGraduation').get(function () {
    return new Date().getFullYear() - this.graduationYear;
});

// Pre-save middleware to hash password
userSchema.pre('save', async function (next) {
    // Only hash password if it's modified or new
    if (!this.isModified('password')) return next();

    try {
        // Hash password with cost of 12
        const salt = await bcrypt.genSalt(12);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Pre-save middleware to calculate profile completeness
userSchema.pre('save', function (next) {
    let completeness = 0;
    const totalFields = 15; // Adjust based on important fields

    // Basic info (required, so should always be complete)
    if (this.firstName && this.lastName && this.email) completeness += 3;

    // Profile picture and bio
    if (this.profilePicture) completeness += 1;
    if (this.bio) completeness += 1;

    // Academic info
    if (this.department && this.graduationYear && this.degree) completeness += 2;

    // Professional info
    if (this.currentPosition && this.currentPosition.title && this.currentPosition.company) completeness += 2;

    // Skills and experience
    if (this.skills && this.skills.length > 0) completeness += 1;
    if (this.experience && this.experience.length > 0) completeness += 1;

    // Contact info
    if (this.phone) completeness += 1;
    if (this.location && this.location.city) completeness += 1;

    // Social links
    if (this.socialLinks && Object.keys(this.socialLinks).some(key => this.socialLinks[key])) completeness += 1;

    this.profileCompleteness = Math.round((completeness / totalFields) * 100);
    next();
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
    try {
        return await bcrypt.compare(candidatePassword, this.password);
    } catch (error) {
        throw error;
    }
};

// Instance method to generate password reset token
userSchema.methods.createPasswordResetToken = function () {
    const resetToken = require('crypto').randomBytes(32).toString('hex');

    this.passwordResetToken = require('crypto')
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    // Token expires in 10 minutes
    this.passwordResetExpires = Date.now() + 10 * 60 * 1000;

    return resetToken;
};

// Static method to find users by skills
userSchema.statics.findBySkills = function (skills) {
    return this.find({
        skills: { $in: skills },
        status: 'active',
        'privacy.showInDirectory': true
    });
};

// Static method to find mentors
userSchema.statics.findMentors = function (area = null, limit = 10) {
    const query = {
        'mentorship.isMentor': true,
        'mentorship.availability': { $in: ['very-active', 'active'] },
        status: 'active'
    };

    if (area) {
        query['mentorship.mentorAreas'] = area;
    }

    return this.find(query)
        .select('firstName lastName profilePicture currentPosition mentorship bio')
        .limit(limit);
};

module.exports = mongoose.model('User', userSchema);
