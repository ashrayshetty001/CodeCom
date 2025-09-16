# Coding Club

A full-stack web application where coders can take daily quizzes, compete on leaderboards, participate in discussions, and showcase their LeetCode stats.

## Features

- **Daily Coding Quizzes**: Take MCQ-style coding quizzes and earn points
- **Leaderboard System**: Compete with other users and track your ranking
- **Discussion Forum**: Share coding problems, solutions, and insights
- **User Profiles**: Display personal stats and LeetCode integration
- **JWT Authentication**: Secure signup/login system
- **Responsive Design**: Modern UI with TailwindCSS

## Tech Stack

### Frontend
- React 18 with TypeScript
- TailwindCSS for styling
- React Router for navigation
- Axios for API calls
- Context API for state management

### Backend
- Node.js with Express
- MongoDB with Mongoose
- JWT for authentication
- bcryptjs for password hashing
- CORS and security middleware

### External APIs
- LeetCode Stats API for user coding statistics

## Project Structure

```
coding-club/
├── client/          # React frontend
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── pages/       # Page components
│   │   ├── context/     # React context
│   │   ├── services/    # API services
│   │   └── types/       # TypeScript types
│   └── public/
└── server/          # Node.js backend
    ├── models/      # MongoDB models
    ├── routes/      # API routes
    ├── middleware/  # Custom middleware
    └── scripts/     # Database scripts
```

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Installation

1. **Setup Backend**
   ```bash
   cd server
   npm install
   ```

2. **Configure Environment Variables**
   Create `.env` file in the server directory:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/coding-club
   JWT_SECRET=your_jwt_secret_key_here_change_in_production
   NODE_ENV=development
   ```

3. **Seed the Database**
   ```bash
   node scripts/seedQuizzes.js
   ```

4. **Start Backend Server**
   ```bash
   npm run dev
   ```

5. **Setup Frontend**
   ```bash
   cd ../client
   npm install
   ```

6. **Configure Frontend Environment**
   Create `.env` file in the client/src directory:
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   ```

7. **Start Frontend Development Server**
   ```bash
   npm start
   ```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile

### Quizzes
- `GET /api/quiz/today` - Get today's quiz
- `POST /api/quiz/submit` - Submit quiz answer
- `GET /api/quiz/history` - Get user's quiz history
- `POST /api/quiz/create` - Create new quiz
- `GET /api/quiz/all` - Get all quizzes

### Leaderboard
- `GET /api/leaderboard` - Get top users
- `GET /api/leaderboard/stats` - Get platform statistics
- `GET /api/leaderboard/user/:userId` - Get user rank

### Discussion
- `GET /api/discussion` - Get discussions
- `GET /api/discussion/:id` - Get single discussion
- `POST /api/discussion` - Create discussion
- `POST /api/discussion/:id/comment` - Add comment
- `POST /api/discussion/:id/like` - Toggle like

### Profile
- `GET /api/profile/:id` - Get user profile
- `GET /api/profile/leetcode/:username` - Get LeetCode stats
- `PUT /api/profile/leetcode` - Update LeetCode ID

## License

This project is licensed under the MIT License.
