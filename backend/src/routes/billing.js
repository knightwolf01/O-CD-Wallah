import crypto from 'crypto';
import { Router } from 'express';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { PLANS, publicPlans } from '../plans.js';

const router = Router();

let razorpay;

const getRazorpay = () => {
  if (!config.razorpayKeyId || !config.razorpayKeySecret) {
    const error = new Error('Razorpay is not configured yet.');
    error.status = 503;
    throw error;
  }
  if (!razorpay) {
    razorpay = new Razorpay({ key_id: config.razorpayKeyId, key_secret: config.razorpayKeySecret });
  }
  return razorpay;
};

const hmac = (content, secret) => crypto.createHmac('sha256', secret).update(content).digest('hex');

const signaturesMatch = (actual, expected) => {
  if (!actual || !expected) return false;
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
};

const applyCredits = async ({ orderId, paymentId }) => {
  const payment = await Payment.findOne({ orderId });
  if (!payment) return null;

  payment.paymentId = paymentId || payment.paymentId;
  payment.status = 'captured';
  await payment.save();

  const plan = PLANS[payment.plan];
  const user = await User.findOneAndUpdate(
    { _id: payment.user, processedPayments: { $ne: orderId } },
    {
      $set: { plan: payment.plan },
      $inc: { credits: plan.credits },
      $addToSet: { processedPayments: orderId },
    },
    { new: true },
  );

  payment.creditsApplied = true;
  await payment.save();
  return user || User.findById(payment.user);
};

router.get('/plans', (_request, response) => response.json({ plans: publicPlans() }));

router.post('/order', requireAuth, async (request, response, next) => {
  try {
    const result = z.object({ plan: z.enum(['pro', 'studio']) }).safeParse(request.body);
    if (!result.success) return response.status(400).json({ error: 'Choose a valid credit pack.' });

    const plan = PLANS[result.data.plan];
    const order = await getRazorpay().orders.create({
      amount: plan.amount,
      currency: plan.currency,
      receipt: `ocd_${Date.now()}_${request.user._id.toString().slice(-6)}`,
      notes: { plan: plan.id, userId: request.user._id.toString() },
    });

    await Payment.create({
      user: request.user._id,
      plan: plan.id,
      orderId: order.id,
      amount: plan.amount,
      currency: plan.currency,
    });

    return response.status(201).json({
      order: { id: order.id, amount: order.amount, currency: order.currency },
      keyId: config.razorpayKeyId,
      plan: { id: plan.id, name: plan.name, credits: plan.credits },
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/verify', requireAuth, async (request, response, next) => {
  try {
    const result = z.object({
      razorpay_order_id: z.string().min(1),
      razorpay_payment_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
    }).safeParse(request.body);
    if (!result.success) return response.status(400).json({ error: 'Invalid payment response.' });

    const payment = await Payment.findOne({ orderId: result.data.razorpay_order_id, user: request.user._id });
    if (!payment) return response.status(404).json({ error: 'Payment order not found.' });

    const expected = hmac(
      `${result.data.razorpay_order_id}|${result.data.razorpay_payment_id}`,
      config.razorpayKeySecret,
    );
    if (!signaturesMatch(result.data.razorpay_signature, expected)) {
      return response.status(400).json({ error: 'Payment verification failed.' });
    }

    const user = await applyCredits({
      orderId: result.data.razorpay_order_id,
      paymentId: result.data.razorpay_payment_id,
    });
    return response.json({ ok: true, user: user.toJSON() });
  } catch (error) {
    return next(error);
  }
});

export const handleRazorpayWebhook = async (request, response, next) => {
  try {
    if (!config.razorpayWebhookSecret) return response.status(503).json({ error: 'Webhook is not configured.' });
    const signature = request.get('X-Razorpay-Signature');
    const expected = hmac(request.body, config.razorpayWebhookSecret);
    if (!signaturesMatch(signature, expected)) return response.status(400).json({ error: 'Invalid webhook signature.' });

    const event = JSON.parse(request.body.toString('utf8'));
    if (event.event === 'payment.captured') {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id) await applyCredits({ orderId: entity.order_id, paymentId: entity.id });
    }
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
};

export default router;
