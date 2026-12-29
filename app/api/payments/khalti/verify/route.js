import { NextResponse } from 'next/server';
import { lookupPayment, toPaisa } from '../../../../lib/khalti';
import { fulfilPayment } from '../../../../lib/fulfilPayment';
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

    if (payment.status === 'pending') {
      const result = await lookupPayment(pidx);
      if (['User canceled', 'Expired'].includes(result.status))
        return failed('cancelled');
      if (
        result.status !== 'Completed' ||
        result.total_amount !== toPaisa(payment.total)
      ) {
        return failed('unverified');
      }
      payment = await fulfilPayment(payment._id, String(result.transaction_id));
    }

    if (payment.status === 'completed') return go(`/orders/${payment.orderId}`);
    return failed('stock');
  } catch (error) {
    console.error('Khalti verification error:', error);
    return failed('unverified');
  }
}
