// ============================================================
//  YashBiz Marketing - Server Entry Point
//  This file is the main entry point of the Express backend.
//  It configures the server, middleware, CORS, environment
//  variables, connects to MongoDB, and starts the HTTP server.
// ============================================================

// ------------------------------------------------------------
// 1. Import required modules
// ------------------------------------------------------------
// dotenv: Loads environment variables from the .env file into process.env
const dotenv = require('dotenv');

// express: The web framework used to build the API server
const express = require('express');
const path = require('path');

// cors: Enables Cross-Origin Resource Sharing so the React
//       frontend (client) can safely make requests to this API
const cors = require('cors');

// connectDB: Clean Architecture MongoDB connection utility
const connectDB = require('./config/db');

// syncEmployeesFromUsers: Populates the Employee collection from active Users
const { syncEmployeesFromUsers } = require('./utils/syncEmployees');

// authRoutes: Authentication module routes (/api/auth)
const authRoutes = require('./routes/authRoutes');

// dashboardRoutes: Admin dashboard module routes (/api/dashboard)
const dashboardRoutes = require('./routes/dashboardRoutes');

// customerRoutes: Customer management module routes (/api/customers)
const customerRoutes = require('./routes/customerRoutes');

// leadRoutes: Lead management module (/api/leads)
const leadRoutes = require('./routes/leadRoutes');

// employeeRoutes: Employee management module (/api/employees)
const employeeRoutes = require('./routes/employeeRoutes');
const emailMarketingRoutes = require('./routes/emailMarketingRoutes');
const { startEmailScheduler } = require('./services/emailScheduler');
const whatsAppMarketingRoutes = require('./routes/whatsAppMarketingRoutes');
const reportRoutes = require('./routes/reportRoutes');
const campaignRoutes = require('./routes/campaignRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const accountRoutes = require('./routes/accountRoutes');

// Error handling middleware
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// ------------------------------------------------------------
// 2. Configure environment variables
// ------------------------------------------------------------
// Loads variables from the .env file (e.g., PORT=5000)
// This MUST be called before accessing any process.env values.
dotenv.config();

// ------------------------------------------------------------
// 3. Initialize the Express application
// ------------------------------------------------------------
const app = express();

// ------------------------------------------------------------
// 4. Configure CORS (Cross-Origin Resource Sharing)
// ------------------------------------------------------------
// Production-ready CORS configuration.
// - Explicit allowlist of trusted origins (development + production).
// - Function-based `origin` callback is required for `credentials: true`
//   to work (the wildcard '*' cannot be combined with credentials).
// - Explicitly allows the `Authorization` header for JWT authentication.
// - Explicitly handles preflight OPTIONS requests.

// Build the allowlist:
//   - Local React dev servers on ports 5173-5175
//   - Any additional origins from CLIENT_URL (comma-separated) for production.
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim())
    : []),
]);

const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header are non-browser requests (for example,
    // curl, Postman, and server-to-server calls) and do not need CORS headers.
    callback(null, !origin || allowedOrigins.has(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 204,
};

// Reject untrusted browser origins with JSON instead of passing a CORS callback
// error to the global handler, which previously surfaced as HTTP 500.
app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({
      status: 'error',
      message: 'Origin is not allowed by CORS.',
    });
  }
  next();
});

app.use(cors(corsOptions));

// Express 5 does not support the old "*" route pattern here. A regular
// expression safely handles every preflight path before body parsers/routes.
app.options(/.*/, cors(corsOptions));

// ------------------------------------------------------------
// 5. Built-in middleware
// ------------------------------------------------------------
// express.json() parses incoming JSON request bodies and makes
// the data available on req.body. This is required for API routes.
app.use(express.json({ verify: (req, res, buffer) => { req.rawBody = buffer; } }));

// express.urlencoded() parses incoming URL-encoded form data
// (e.g., from traditional HTML forms). Needed for form submissions.
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files (e.g. profile avatars, company logos) statically.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ------------------------------------------------------------
// 6. Root route
// ------------------------------------------------------------
// GET "/" returns a friendly message confirming the server is running.
app.get('/', (req, res) => {
  res.status(200).json({
    message: '🚀 YashBiz Marketing Server is Running...',
    status: 'success',
  });
});

// ------------------------------------------------------------
// 7. API Routes
// ------------------------------------------------------------
// Mount the authentication module at /api/auth
app.use('/api/auth', authRoutes);

// Mount the admin dashboard module at /api/dashboard
app.use('/api/dashboard', dashboardRoutes);

// Mount the customer management module at /api/customers
app.use('/api/customers', customerRoutes);

// Mount the lead management module at /api/leads
app.use('/api/leads', leadRoutes);

// Mount the employee management module at /api/employees
app.use('/api/employees', employeeRoutes);

// Mount the email marketing module at /api/email
app.use('/api/email', emailMarketingRoutes);

// Mount the WhatsApp marketing module at /api/whatsapp
app.use('/api/whatsapp', whatsAppMarketingRoutes);

// Mount the reporting module at /api/reports
app.use('/api/reports', reportRoutes);

// Enterprise workspace modules
app.use('/api/campaigns', campaignRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/account', accountRoutes);

// Additional feature modules can be mounted here as they are built,
// e.g. app.use('/api/users', userRoutes);

// ------------------------------------------------------------
// 8. 404 handler (fallback for unknown routes)
// ------------------------------------------------------------
// Catches any request to an undefined route and returns a JSON error.
app.use(notFound);

// ------------------------------------------------------------
// 9. Global error handler
// ------------------------------------------------------------
// Centralizes error handling for the entire application.
// (err, req, res, next) MUST have 4 parameters for Express to
// recognize this as an error-handling middleware.
app.use(errorHandler);

// ------------------------------------------------------------
// 10. Start the server
// ------------------------------------------------------------
// Read the PORT from the .env file; default to 5000 if not set.
const PORT = process.env.PORT || 5000;

// Connect to MongoDB first, then start the HTTP server
// only after a successful database connection.
const startServer = async () => {
  try {
    // Establish the MongoDB connection
    await connectDB();

    // Sync active users into the Employee collection so employee-facing
    // features (e.g. lead assignment) have data on startup.
    try {
      const syncResult = await syncEmployeesFromUsers();
      console.log(`✅ Employee sync completed: ${syncResult.totalUsers} user(s) processed (${syncResult.created} created, ${syncResult.updated} updated, ${syncResult.skipped} skipped)`);
    } catch (syncError) {
      console.error(`❌ Employee sync failed: ${syncError.message}`);
    }

    // Process persisted campaigns that are due every minute.
    startEmailScheduler();

    // Start the Express HTTP server
    app.listen(PORT, () => {
      console.log(`🚀 YashBiz Marketing Server is running on port ${PORT}`);
      console.log(`📍 http://localhost:${PORT}`);
      console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error(`❌ Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

// Bootstrap the server
startServer();

// ------------------------------------------------------------
// Export the app for testing purposes (optional)
// ------------------------------------------------------------
module.exports = app;
