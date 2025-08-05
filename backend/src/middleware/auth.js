const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to authenticate JWT token
const authenticate = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({
                status: 'error',
                message: 'Access denied. No token provided.'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');

        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(401).json({
                status: 'error',
                message: 'Token is valid but user not found.'
            });
        }

        if (user.status !== 'active') {
            return res.status(401).json({
                status: 'error',
                message: 'User account is not active.'
            });
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid token.'
            });
        } else if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                status: 'error',
                message: 'Token expired.'
            });
        }

        console.error('Authentication error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Server error during authentication.'
        });
    }
};

// Middleware to authorize based on user roles
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'error',
                message: 'Authentication required.'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: `Access denied. Required role: ${roles.join(' or ')}.`
            });
        }

        next();
    };
};

// Middleware to check if user is alumni (graduated)
const requireAlumni = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            status: 'error',
            message: 'Authentication required.'
        });
    }

    const currentYear = new Date().getFullYear();
    if (req.user.graduationYear > currentYear || req.user.role === 'student') {
        return res.status(403).json({
            status: 'error',
            message: 'Access denied. Alumni status required.'
        });
    }

    next();
};

// Middleware to check if user can access resource (owner or admin)
const requireOwnershipOrAdmin = (resourceField = 'postedBy') => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'error',
                message: 'Authentication required.'
            });
        }

        // Admin can access everything
        if (req.user.role === 'admin') {
            return next();
        }

        // Check if user owns the resource
        if (req.resource && req.resource[resourceField]) {
            if (req.resource[resourceField].toString() === req.user._id.toString()) {
                return next();
            }
        }

        // For cases where resource is not pre-loaded, we'll check in the route handler
        if (!req.resource) {
            req.requireOwnership = { field: resourceField, userId: req.user._id };
            return next();
        }

        return res.status(403).json({
            status: 'error',
            message: 'Access denied. You can only access your own resources.'
        });
    };
};

// Middleware for optional authentication (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return next();
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
        const user = await User.findById(decoded.id).select('-password');

        if (user && user.status === 'active') {
            req.user = user;
        }

        next();
    } catch (error) {
        // In optional auth, we don't fail on token errors
        next();
    }
};

// Middleware to check if user's profile is complete enough for certain actions
const requireCompleteProfile = (minimumCompleteness = 70) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'error',
                message: 'Authentication required.'
            });
        }

        if (req.user.profileCompleteness < minimumCompleteness) {
            return res.status(400).json({
                status: 'error',
                message: `Profile completion required. Please complete your profile (${req.user.profileCompleteness}% complete, ${minimumCompleteness}% required).`,
                profileCompleteness: req.user.profileCompleteness,
                requiredCompleteness: minimumCompleteness
            });
        }

        next();
    };
};

// Middleware to check if user has verified email
const requireVerifiedEmail = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            status: 'error',
            message: 'Authentication required.'
        });
    }

    if (!req.user.emailVerified) {
        return res.status(403).json({
            status: 'error',
            message: 'Email verification required. Please verify your email address.',
            action: 'verify_email'
        });
    }

    next();
};

// Middleware to track user activity
const trackActivity = async (req, res, next) => {
    if (req.user) {
        try {
            // Update last active timestamp
            await User.findByIdAndUpdate(req.user._id, {
                lastActive: new Date()
            });
        } catch (error) {
            // Don't fail the request if activity tracking fails
            console.error('Error tracking user activity:', error);
        }
    }
    next();
};

// Middleware to check rate limiting for specific users
const userRateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
    const userRequests = new Map();

    return (req, res, next) => {
        if (!req.user) return next();

        const userId = req.user._id.toString();
        const now = Date.now();
        const windowStart = now - windowMs;

        if (!userRequests.has(userId)) {
            userRequests.set(userId, []);
        }

        const requests = userRequests.get(userId);

        // Remove old requests outside the window
        const validRequests = requests.filter(timestamp => timestamp > windowStart);

        if (validRequests.length >= maxRequests) {
            return res.status(429).json({
                status: 'error',
                message: 'Too many requests. Please try again later.',
                retryAfter: Math.ceil(windowMs / 1000)
            });
        }

        validRequests.push(now);
        userRequests.set(userId, validRequests);

        next();
    };
};

module.exports = {
    authenticate,
    authorize,
    requireAlumni,
    requireOwnershipOrAdmin,
    optionalAuth,
    requireCompleteProfile,
    requireVerifiedEmail,
    trackActivity,
    userRateLimit
};
