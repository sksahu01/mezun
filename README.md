# Engineering Alumni Network Platform

A comprehensive MERN stack web application for engineering alumni networking, job posting, mentorship, event management, and community building.

## 🚀 Features

### Core Features
- **User Authentication & Profiles** - JWT-based secure authentication with comprehensive user profiles
- **Job & Internship Portal** - Alumni can post opportunities, students can apply with resume uploads
- **Mentorship System** - Connect students with alumni mentors based on expertise areas
- **Event Management** - Create, manage, and RSVP to networking events, webinars, and reunions
- **Discussion Forums** - Topic-based discussions and Q&A (planned)
- **Admin Dashboard** - Comprehensive admin panel with analytics and user management

### Advanced Features
- **Real-time Notifications** - Socket.io powered live updates
- **Advanced Search & Filtering** - Smart job and user discovery
- **Analytics Dashboard** - Track engagement and platform usage
- **Gamification** - Points, badges, and leaderboards for active users
- **Mobile Responsive** - Optimized for all devices
- **Dark Mode Support** - Toggle between light and dark themes

## 🛠 Tech Stack

### Backend
- **Node.js** with **Express.js** - RESTful API server
- **MongoDB** with **Mongoose** - NoSQL database with ODM
- **JWT** with **bcryptjs** - Authentication and password hashing
- **Socket.io** - Real-time communication
- **Cloudinary** - File storage and image processing
- **Express Rate Limiting** - API rate limiting and security

### Frontend
- **React 19** with **TypeScript** - Modern React with type safety
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **React Hook Form** - Form management
- **TanStack Query** - Server state management
- **Headless UI** - Accessible UI components
- **Heroicons** - Beautiful SVG icons

### Development Tools
- **ESLint** & **Prettier** - Code linting and formatting
- **Nodemon** - Development server auto-restart
- **Concurrently** - Run multiple scripts simultaneously

## 📁 Project Structure

```
mezun/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── config/         # Database and app configuration
│   │   ├── controllers/    # Route controllers (planned)
│   │   ├── models/         # Mongoose schemas
│   │   │   ├── User.js     # User model with comprehensive profile
│   │   │   ├── Job.js      # Job posting model
│   │   │   └── Event.js    # Event management model
│   │   ├── routes/         # API routes
│   │   │   ├── auth.js     # Authentication routes
│   │   │   ├── users.js    # User management
│   │   │   ├── jobs.js     # Job posting & search
│   │   │   ├── events.js   # Event management
│   │   │   └── admin.js    # Admin dashboard
│   │   ├── middleware/     # Custom middleware
│   │   │   ├── auth.js     # Authentication middleware
│   │   │   └── errorHandler.js
│   │   └── utils/          # Utility functions
│   ├── server.js           # Express server setup
│   └── package.json
├── frontend/               # React TypeScript app
│   ├── src/
│   │   ├── components/     # Reusable UI components (to be created)
│   │   ├── pages/          # Route components (to be created)
│   │   ├── hooks/          # Custom React hooks (to be created)
│   │   ├── utils/          # Helper functions (to be created)
│   │   └── types/          # TypeScript type definitions (to be created)
│   ├── public/
│   └── package.json
├── .github/
│   └── copilot-instructions.md  # AI coding assistant guidelines
└── README.md
```

## 🚦 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd mezun
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Environment Setup**
   ```bash
   cd ../backend
   cp .env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/alumni-network
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRE=7d
   FRONTEND_URL=http://localhost:3000
   ```

5. **Start the development servers**
   
   **Backend (Terminal 1):**
   ```bash
   cd backend
   npm run dev
   ```
   
   **Frontend (Terminal 2):**
   ```bash
   cd frontend
   npm start
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Health Check: http://localhost:5000/api/health

## 📊 API Endpoints

### Authentication Routes (`/api/auth`)
- `POST /register` - User registration
- `POST /login` - User login
- `POST /logout` - User logout
- `GET /me` - Get current user profile
- `POST /forgot-password` - Request password reset
- `POST /reset-password` - Reset password with token
- `POST /change-password` - Change password (authenticated)
- `POST /verify-email` - Verify email address

### User Routes (`/api/users`)
- `GET /` - Get all users (with filtering)
- `GET /mentors` - Get available mentors
- `GET /stats` - Get user statistics
- `GET /:id` - Get user by ID
- `PUT /:id` - Update user profile
- `DELETE /:id` - Delete user account
- `GET /:id/similar` - Get similar users

### Job Routes (`/api/jobs`)
- `GET /` - Get all jobs (with search & filtering)
- `GET /featured` - Get featured jobs
- `GET /stats` - Get job statistics
- `POST /` - Create job posting (Alumni/Recruiters)
- `GET /:id` - Get single job
- `PUT /:id` - Update job posting
- `DELETE /:id` - Delete job posting
- `POST /:id/apply` - Apply to job
- `POST /:id/save` - Save/unsave job

### Event Routes (`/api/events`)
- `GET /` - Get all events (with filtering)
- `GET /upcoming` - Get upcoming events
- `GET /featured` - Get featured events
- `GET /stats` - Get event statistics
- `POST /` - Create event (Alumni/Admin)
- `GET /:id` - Get single event
- `PUT /:id` - Update event
- `DELETE /:id` - Delete event
- `POST /:id/register` - Register for event

### Admin Routes (`/api/admin`)
- `GET /dashboard` - Admin dashboard statistics
- `GET /users` - Get all users for management
- `PUT /users/:id/status` - Update user status
- `GET /jobs` - Get all jobs for management
- `PUT /jobs/:id/approve` - Approve/reject job posting
- `PUT /jobs/:id/feature` - Feature/unfeature job
- `GET /events` - Get all events for management
- `PUT /events/:id/feature` - Feature/unfeature event
- `GET /analytics` - Detailed analytics

## 🗃 Database Models

### User Model
Comprehensive user profiles with:
- Basic information (name, email, password)
- Academic details (department, graduation year, degree, GPA)
- Professional information (current position, experience history)
- Skills and interests
- Contact information and social links
- Privacy settings and notification preferences
- Mentorship capabilities and availability
- Gamification (points, badges)
- Activity tracking and analytics

### Job Model
Detailed job postings with:
- Job information (title, company, description, type, level)
- Location and remote work options
- Salary range and benefits
- Requirements (education, experience, skills, languages)
- Company information and branding
- Application process and deadlines
- Analytics (views, applications, saves)
- Admin moderation features

### Event Model
Comprehensive event management:
- Event details (title, description, type, category)
- Date, time, and timezone handling
- Location (physical, virtual, or hybrid)
- Registration and attendance management
- Pricing and discount options
- Speaker and agenda management
- Media and resource attachments
- Analytics and engagement tracking

## 🎯 User Roles & Permissions

### Student
- Create and manage profile
- Browse jobs and apply
- Request mentorship
- Attend events
- Participate in forums

### Alumni
- All student permissions
- Post job opportunities
- Offer mentorship services
- Create and organize events
- Advanced networking features

### Recruiter
- Post job opportunities
- Browse alumni profiles
- Attend networking events
- Limited platform access

### Admin
- Full platform management
- User and content moderation
- Analytics and reporting
- Feature management
- System administration

## 🔒 Security Features

- **JWT Authentication** with secure token handling
- **Password Hashing** using bcrypt with salt
- **Rate Limiting** to prevent abuse
- **Input Validation** and sanitization
- **CORS Protection** with configured origins
- **Helmet.js** for security headers
- **Environment Variables** for sensitive data
- **Role-based Access Control** (RBAC)

## 📈 Performance Features

- **Database Indexing** for optimized queries
- **Response Compression** using gzip
- **Caching Strategies** (planned)
- **Image Optimization** via Cloudinary
- **Lazy Loading** and code splitting (planned)
- **CDN Integration** for static assets (planned)

## 🚀 Deployment

### Backend Deployment (Node.js)
Recommended platforms:
- **Heroku** - Easy deployment with add-ons
- **DigitalOcean App Platform** - Scalable hosting
- **AWS EC2** - Full control and customization
- **Vercel** - Serverless functions (with modifications)

### Frontend Deployment (React)
Recommended platforms:
- **Vercel** - Optimized for React apps
- **Netlify** - JAMstack deployment
- **AWS S3 + CloudFront** - Static hosting with CDN
- **GitHub Pages** - Free hosting for public repos

### Database
- **MongoDB Atlas** - Managed MongoDB in the cloud
- **Local MongoDB** - Self-hosted database

## 🧪 Testing (Planned)

- **Unit Tests** - Jest for backend, React Testing Library for frontend
- **Integration Tests** - API endpoint testing
- **E2E Tests** - Cypress for full user workflows
- **Performance Tests** - Load testing with Artillery

## 📚 Documentation

- **API Documentation** - Swagger/OpenAPI (planned)
- **Component Documentation** - Storybook (planned)
- **User Guides** - Comprehensive user documentation (planned)
- **Developer Guides** - Setup and contribution guidelines

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

Engineering Alumni Network Development Team

## 📞 Support

For support and questions:
- Create an issue in this repository
- Contact the development team
- Check the documentation

## 🗺 Roadmap

### Phase 1 (Current)
- ✅ Backend API with authentication
- ✅ User management system
- ✅ Job posting and search
- ✅ Event management
- ✅ Admin dashboard
- 🔄 Frontend React application (in progress)

### Phase 2 (Upcoming)
- Discussion forums and Q&A
- Advanced mentorship matching
- Real-time messaging system
- Mobile application (React Native)
- Advanced analytics and reporting

### Phase 3 (Future)
- AI-powered job recommendations
- Video conferencing integration
- Blockchain-based certificates
- Machine learning for user matching
- Advanced gamification features

---

**Built with ❤️ for the Engineering Alumni Community**
