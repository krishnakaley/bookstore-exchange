import mongoose from 'mongoose';
import { getUserId } from '../../../../lib/getUserId';
import { verifyPayment } from '../../../../lib/verifyPayment';
import connectDB from '../../../../services/database/mongodb';
import Payment from '../../../../models/payment';

const fail = (error, status = 400) => Response.json({ error }, { status });

// Lets a buyer recheck their own payment if the return from Khalti was lost
export async function POST(request) {
  const userId = await getUserId(request);
  if (!userId) return fail('Please log in.', 401);

  const body = await request.json().catch(() => null);
  if (!mongoose.isValidObjectId(body?.id)) return fail('Invalid payment.');

  await connectDB();
  const payment = await Payment.findOne({ _id: body.id, userId }).lean();
  if (!payment) return fail('Payment not found.', 404);
  if (payment.status !== 'pending')
    return Response.json({ status: payment.status });

  try {
    const updated = await verifyPayment(payment);
    return Response.json({ status: updated?.status || 'unconfirmed' });
  } catch (error) {
    console.error('Khalti recheck error:', error);
    return fail('Khalti did not answer. Try again later.', 502);
  }
}
