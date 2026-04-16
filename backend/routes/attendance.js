const express = require('express');
const router = express.Router();
const verifyJWT = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const dayjs = require('dayjs');

// POST /api/attendance/mark
router.post('/mark', verifyJWT, async (req, res) => {
  try {
    const { qrPayload } = req.body;

    if (!qrPayload) {
      return res.status(400).json({ error: 'QR payload is required.' });
    }

    // Decode QR payload: "userId_YYYY-MM-DD"
    const parts = qrPayload.split('_');
    if (parts.length < 2) {
      return res.status(400).json({ error: 'Invalid QR payload format.' });
    }

    const userId = parts[0];
    const qrDate = parts.slice(1).join('_'); // Handle potential underscores in date
    const today = dayjs().format('YYYY-MM-DD');

    // Validate date is today
    if (qrDate !== today) {
      return res.status(400).json({ error: 'QR code has expired. Please generate a new one.' });
    }

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'Member not found.' });
    }

    // Check membership status
    if (user.membershipStatus !== 'active') {
      return res.status(403).json({ error: 'Membership is not active.' });
    }

    // Upsert attendance (prevent duplicates)
    const attendance = await Attendance.findOneAndUpdate(
      { userId, date: today },
      {
        userId,
        date: today,
        timestamp: new Date(),
        markedBy: req.user.role === 'admin' ? req.user.id : 'qr-scan'
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      memberName: user.name,
      timestamp: attendance.timestamp
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.json({ success: true, message: 'Already checked in today.' });
    }
    console.error('Attendance mark error:', err);
    res.status(500).json({ error: 'Failed to mark attendance.' });
  }
});

// GET /api/attendance/history
router.get('/history', verifyJWT, async (req, res) => {
  try {
    const { userId, from, to } = req.query;

    // Members can only view their own attendance
    const targetUserId = req.user.role === 'admin' ? (userId || req.user.id) : req.user.id;

    const query = { userId: targetUserId };
    if (from) query.date = { ...query.date, $gte: from };
    if (to) query.date = { ...(query.date || {}), $lte: to };

    const attendance = await Attendance.find(query).sort({ date: -1 });
    res.json(attendance);
  } catch (err) {
    console.error('Attendance history error:', err);
    res.status(500).json({ error: 'Failed to fetch attendance history.' });
  }
});

module.exports = router;
