const express = require('express');
const router = express.Router();
const verifyJWT = require('../middleware/auth');
const requireAdmin = require('../middleware/role');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Attendance = require('../models/Attendance');
const exportCSV = require('../utils/csvExport');
const dayjs = require('dayjs');

// All admin routes require JWT + admin role
router.use(verifyJWT, requireAdmin);

// GET /api/admin/members
router.get('/members', async (req, res) => {
  try {
    const { search, plan, status, page = 1, limit = 20 } = req.query;
    const query = { role: 'member' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (plan) query.plan = plan;
    if (status) query.membershipStatus = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const members = await User.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({ members, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error('Admin members error:', err);
    res.status(500).json({ error: 'Failed to fetch members.' });
  }
});

// PATCH /api/admin/members/:id/toggle-status
router.patch('/members/:id/toggle-status', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    user.membershipStatus = user.membershipStatus === 'active' ? 'suspended' : 'active';
    await user.save();

    res.json({ success: true, membershipStatus: user.membershipStatus });
  } catch (err) {
    console.error('Toggle status error:', err);
    res.status(500).json({ error: 'Failed to toggle status.' });
  }
});

// GET /api/admin/payments
router.get('/payments', async (req, res) => {
  try {
    const { from, to, plan, page = 1, limit = 20 } = req.query;
    const query = {};

    if (plan) query.plan = plan;
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to + 'T23:59:59.999Z');
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const payments = await Payment.find(query)
      .populate('userId', 'name mobile email')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Payment.countDocuments(query);

    // Calculate totals
    const allPayments = await Payment.find({ ...query, status: 'success' });
    const totalRevenue = allPayments.reduce((sum, p) => sum + p.amount, 0);

    res.json({
      payments,
      total,
      totalRevenue,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (err) {
    console.error('Admin payments error:', err);
    res.status(500).json({ error: 'Failed to fetch payments.' });
  }
});

// GET /api/admin/export-attendance
router.get('/export-attendance', async (req, res) => {
  try {
    const { from, to } = req.query;
    const query = {};
    if (from) query.date = { ...query.date, $gte: from };
    if (to) query.date = { ...(query.date || {}), $lte: to };

    const records = await Attendance.find(query)
      .populate('userId', 'name mobile email')
      .sort({ date: -1 });

    const data = records.map(r => ({
      'Member Name': r.userId?.name || 'Unknown',
      'Mobile': r.userId?.mobile || '',
      'Email': r.userId?.email || '',
      'Date': r.date,
      'Time': dayjs(r.timestamp).format('HH:mm:ss'),
      'Marked By': r.markedBy,
      'Gym': r.gymId
    }));

    const fields = ['Member Name', 'Mobile', 'Email', 'Date', 'Time', 'Marked By', 'Gym'];
    const csv = exportCSV(data, fields);

    const filename = `ironforge-attendance-${dayjs().format('YYYY-MM-DD')}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csv);
  } catch (err) {
    console.error('Export attendance error:', err);
    res.status(500).json({ error: 'Failed to export attendance.' });
  }
});

module.exports = router;
