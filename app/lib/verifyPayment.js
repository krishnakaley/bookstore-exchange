import Payment from '../models/payment';
import { lookupPayment, toPaisa } from './khalti';
import { fulfilPayment } from './fulfilPayment';

// Asks Khalti about a pending payment and updates it to match
export async function verifyPayment(payment) {
  const result = await lookupPayment(payment.pidx);

  if (['User canceled', 'Expired', 'Refunded'].includes(result.status)) {
    await Payment.updateOne(
      { _id: payment._id, status: 'pending' },
      { status: 'failed' }
    );
    return { status: 'failed' };
  }

  if (
    result.status !== 'Completed' ||
    result.total_amount !== toPaisa(payment.total)
  ) {
    return null;
  }
  return fulfilPayment(payment._id, String(result.transaction_id));
}
