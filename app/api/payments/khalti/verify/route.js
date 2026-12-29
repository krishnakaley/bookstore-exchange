import { NextResponse } from 'next/server';
import { verifyPayment } from '../../../../lib/verifyPayment';
import connectDB from '../../../../services/database/mongodb';
import Payment from '../../../../models/payment';

// Khalti sends the buyer back here. The URL is not trusted: we ask Khalti.
export async function GET(request) {
  const go = (path) => NextResponse.redirect(new URL(path, request.url));
  const failed = (reason) => go(`/payment/failed?reason=${reason}`);

  try {
    const pidx = new URL(request.url).searchParams.get('pidx');
    if (!pidx) return failed('invalid');

    await connectDB();
    let payment = await Payment.findOne({ pidx }).lean();
    if (!payment) return failed('invalid');

    const ref = payment.pidx;
    if (payment.status === 'pending') {
      payment = await verifyPayment(payment);
      if (!payment) return failed(`unverified&ref=${ref}`);
    }

    if (payment.status === 'failed') return failed('cancelled');
    if (payment.status === 'completed') return go(`/orders/${payment.orderId}`);
    return failed(`stock&ref=${ref}`);
  } catch (error) {
    console.error('Khalti verification error:', error);
    return failed('unverified');
  }
}
