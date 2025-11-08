# InterviewAI Backend

Express.js + MongoDB backend for the AI-Powered Technical Interview Platform.

## 🚀 Features

- **Multi-Subject Interview Support**: OS, CN, OOPS, DBMS, SQL, DSA
- **Intelligent Question Selection**: 90% uniqueness guarantee with balanced difficulty (5 easy, 5 medium, 5 hard per 15 questions)
- **AI-Powered Evaluation**: Integration with Google Gemini / OpenAI GPT for answer analysis
- **Smart Question Pool**: Tracks usage statistics to minimize repeats
- **User Progress Tracking**: Comprehensive analytics and performance metrics
- **RESTful API**: Clean, scalable architecture with JWT authentication

## 📁 Project Structure

```
backend/
├── src/
│   ├── controllers/       # Request handlers
│   ├── models/           # Mongoose schemas
│   ├── routes/           # API routes
│   ├── services/         # Business logic (AI, questions)
│   ├── middleware/       # Auth & validation
│   ├── scripts/          # Database seeding
│   └── server.js         # Entry point
├── package.json
└── .env.example
```

## 🛠️ Installation

### Prerequisites
- Node.js 18+ 
- MongoDB (local or Atlas)
- AI API Key (Gemini or OpenAI)

### Setup

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your credentials
```

3. **Start MongoDB:**
```bash
# Local MongoDB
mongod

# Or use MongoDB Atlas connection string in .env
```

4. **Seed database with questions:**
```bash
npm run seed
```

5. **Run development server:**
```bash
npm run dev
```

Server will start on `http://localhost:5000`

## 🔑 Environment Variables

```env
# Server
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:8080

# MongoDB
MONGODB_URI=mongodb://localhost:27017/interview-ai

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d

# AI Provider (gemini or openai)
AI_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-key
OPENAI_API_KEY=your-openai-key

# Question Uniqueness
QUESTION_UNIQUENESS_THRESHOLD=0.9
QUESTION_HISTORY_DAYS=30
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (Protected)
- `PUT /api/auth/profile` - Update profile (Protected)

### Interviews
- `POST /api/interviews/start` - Start new interview session
- `POST /api/interviews/:sessionId/answer` - Submit answer
- `GET /api/interviews/:sessionId` - Get session details
- `GET /api/interviews` - Get user's interview history
- `PUT /api/interviews/:sessionId/abandon` - Abandon session

### Questions
- `GET /api/questions` - Get questions (with filters)
- `GET /api/questions/stats` - Get question statistics
- `GET /api/questions/:id` - Get specific question

### User
- `GET /api/users/stats` - Get user statistics
- `GET /api/users/dashboard` - Get dashboard data
- `PUT /api/users/preferences` - Update preferences

### Feedback
- `GET /api/feedback/:sessionId` - Get detailed session feedback
- `GET /api/feedback/trends` - Get performance trends

## 🎯 Interview Flow

1. **Start Interview**: Select subjects (OS, CN, DSA, etc.)
2. **Question Generation**: System selects 15 balanced questions (5 easy, 5 medium, 5 hard) with 90% uniqueness
3. **Answer Submission**: User answers each question
4. **AI Evaluation**: Real-time feedback with scores (0-100)
5. **Final Feedback**: Comprehensive analysis after completion

## 🧠 AI Integration

### Question Evaluation
- Technical accuracy assessment
- Communication clarity scoring
- Strengths & weaknesses identification
- Improvement suggestions
- Missed key points detection

### Supported AI Providers
- **Google Gemini** (gemini-pro)
- **OpenAI GPT** (gpt-4-turbo-preview)

## 📊 Question Pool Logic

### Uniqueness Guarantee
- Tracks last 30 days of user question history
- Prioritizes least-used questions
- Ensures 90% of questions are unique per session
- Balanced distribution across subjects and difficulties

### Example: Mixed Interview (OS + DSA + DBMS)
```
Total: 15 questions
- OS: 5 questions (2 easy, 2 medium, 1 hard)
- DSA: 5 questions (2 easy, 2 medium, 1 hard)
- DBMS: 5 questions (1 easy, 2 medium, 2 hard)
```

## 🗄️ Database Schema

### User
- Authentication (email, password)
- Preferences (subjects, difficulty)
- Stats (total interviews, avg score, practice time)
- Question history (with timestamps)

### Question
- Subject, difficulty, text
- Expected answer points, hints
- Usage statistics (times used, last used, avg score)
- Tags for categorization

### InterviewSession
- User reference
- Selected subjects
- Answers with AI feedback
- Overall score, subject scores
- Final feedback and recommendations

## 🔐 Security

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting (100 requests/15 min)
- Helmet.js security headers
- CORS configuration
- Input validation

## 📈 Performance Optimizations

- MongoDB indexes on frequently queried fields
- Lean queries for read-only operations
- Question history pruning (last 500)
- Efficient aggregation pipelines

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test

# Check database connection
curl http://localhost:5000/health
```

## 🚢 Production Deployment

1. Set `NODE_ENV=production`
2. Use strong JWT_SECRET
3. Configure MongoDB Atlas
4. Set up proper CORS origins
5. Enable SSL/TLS
6. Use process manager (PM2)

```bash
npm install -g pm2
pm2 start src/server.js --name interview-ai
```

## 📝 Sample Requests

### Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"John Doe","email":"john@example.com","password":"password123"}'
```

### Start Interview
```bash
curl -X POST http://localhost:5000/api/interviews/start \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"subjects":["DSA","OS"],"totalQuestions":15}'
```

## 🤝 Contributing

1. Follow existing code structure
2. Add proper error handling
3. Document new endpoints
4. Update README for new features

## 📄 License

MIT

## 🔗 Related

- Frontend: Located in `../frontend/`
- MongoDB Schema: See `src/models/`
- AI Service: `src/services/ai.service.js`
