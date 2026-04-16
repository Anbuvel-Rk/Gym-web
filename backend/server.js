// Fix DNS resolution for MongoDB Atlas SRV records
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();

// ── Security Middleware ──
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));

// ── Rate Limiting for Auth Routes ──
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { error: 'Too many requests. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

// ── Body Parsing ──
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve Static Frontend ──
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ── API Routes ──
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/payment', require('./routes/payment'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/member', require('./routes/member'));
app.use('/api/admin', require('./routes/admin'));

// ── API Plans route (public) ──
const Plan = require('./models/Plan');
app.get('/api/plans', async (req, res) => {
  try {
    const plans = await Plan.find();
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch plans.' });
  }
});

// ── SPA Fallback: serve index.html for non-API routes ──
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
  }
});

// ── MongoDB Connection & Server Start ──
const PORT = process.env.PORT || 3000;

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('🔗 Connected to MongoDB Atlas');
    app.listen(PORT, () => {
      console.log(`\n🔥 IRONFORGE GYM server running on http://localhost:${PORT}`);
      console.log(`📂 Frontend served from /frontend`);
      console.log(`🔑 Admin: admin@ironforge.com / admin123\n`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = app;
