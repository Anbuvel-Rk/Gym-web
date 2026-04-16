const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const verifyJWT = require('../middleware/auth');
const Plan = require('../models/Plan');
const Payment = require('../models/Payment');
const User = require('../models/User');
const razorpay = require('../utils/razorpay');
const dayjs = require('dayjs');

// POST /api/payment/create-order
router.post('/create-order', verifyJWT, async (req, res) => {
  try {
    const { planId } = req.body;

    // Look up plan
    const plan = await Plan.findOne({ id: planId });
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found.' });
    }

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: plan.price * 100, // Convert to paise
      currency: 'INR',
      receipt: `receipt_${req.user.id}_${Date.now()}`,
      notes: { userId: req.user.id, planId }
    });

    // Save pending payment record
    await Payment.create({
      userId: req.user.id,
      razorpayOrderId: order.id,
      amount: plan.price,
      plan: planId,
      status: 'pending'
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to create payment order.' });
  }
});

// POST /api/payment/verify
router.post('/verify', verifyJWT, async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, planId } = req.body;

    // HMAC-SHA256 verification (server-side only)
    const expectedSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSig !== razorpaySignature) {
      // Mark payment as failed
      await Payment.findOneAndUpdate(
        { razorpayOrderId },
        { status: 'failed' }
      );
      return res.status(400).json({ error: 'Invalid payment signature.' });
    }

    // Look up plan for duration
    const plan = await Plan.findOne({ id: planId });
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found.' });
    }

    // Update payment record
    await Payment.findOneAndUpdate(
      { razorpayOrderId },
      {
        razorpayPaymentId,
        status: 'success'
      }
    );

    // Update user membership
    const expiryDate = dayjs().add(plan.durationDays, 'day').toDate();
    await User.findByIdAndUpdate(req.user.id, {
      plan: planId,
      membershipStatus: 'active',
      expiryDate
    });

    res.json({
      success: true,
      receipt: {
        plan: plan.name,
        amount: plan.price,
        expiryDate
      }
    });
  } catch (err) {
    console.error('Verify payment error:', err);
    res.status(500).json({ error: 'Payment verification failed.' });
  }
});

module.exports = router;
