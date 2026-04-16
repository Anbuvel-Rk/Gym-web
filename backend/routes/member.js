const express = require('express');
const router = express.Router();
const verifyJWT = require('../middleware/auth');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Attendance = require('../models/Attendance');
const Trainer = require('../models/Trainer');
const Plan = require('../models/Plan');
const dayjs = require('dayjs');

// GET /api/member/dashboard
router.get('/dashboard', verifyJWT, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('assignedTrainerId');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Check and update expired membership
    if (user.expiryDate && dayjs().isAfter(dayjs(user.expiryDate)) && user.membershipStatus === 'active') {
      user.membershipStatus = 'expired';
      await user.save();
    }

    // Get payments
    const payments = await Payment.find({ userId: req.user.id }).sort({ createdAt: -1 });

    // Get attendance for last 30 days
    const thirtyDaysAgo = dayjs().subtract(30, 'day').format('YYYY-MM-DD');
    const today = dayjs().format('YYYY-MM-DD');
    const attendance = await Attendance.find({
      userId: req.user.id,
      date: { $gte: thirtyDaysAgo, $lte: today }
    }).sort({ date: -1 });

    // Get trainer info
    let trainer = null;
    if (user.assignedTrainerId) {
      trainer = user.assignedTrainerId; // Already populated
    } else {
      // Assign first available trainer if none assigned
      trainer = await Trainer.findOne();
    }

    // Get all plans
    const plans = await Plan.find();

    res.json({
      user: user.toJSON(),
      payments,
      attendance,
      trainer,
      plans
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard.' });
  }
});

module.exports = router;
