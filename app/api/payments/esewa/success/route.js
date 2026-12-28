import { NextResponse } from 'next/server';
import { checkStatus, readResponse } from '../../../../lib/esewa';
import { fulfilPayment } from '../../../../lib/fulfilPayment';
import connectDB from '../../../../services/database/mongodb';
import Payment from '../../../../models/payment';

// eSewa sends the buyer back here. Nothing is trusted until it is verified.
export async function GET(request) {
  const go = (path) => NextResponse.redirect(new URL(path, request.url));
  const failed = (reason) => go(`/payment/failed?reason=${reason}`);

  try {
    const data = readResponse(new URL(request.url).searchParams.get('data'));
    if (!data) return failed('invalid');

    await connectDB();
    let payment = await Payment.findOne({
      transactionUuid: String(data.transaction_uuid),
    }).lean();
    if (!payment) return failed('invalid');

    if (payment.status === 'pending') {
      const result = await checkStatus({
        total: payment.total,
        transactionUuid: payment.transactionUuid,
      });
      const amount = Number(String(result.total_amount).replace(/,/g, ''));
      if (result.status !== 'COMPLETE' || amount !== payment.total)
        return failed('unverified');
      payment = await fulfilPayment(payment._id, String(data.transaction_code));
    }

    if (payment.status === 'completed') return go(`/orders/${payment.orderId}`);
    return failed('stock');
  } catch (error) {
    console.error('eSewa verification error:', error);
    return failed('unverified');
  }
}
