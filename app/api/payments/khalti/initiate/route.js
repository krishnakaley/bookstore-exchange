import crypto from 'node:crypto';
import { getUserId } from '../../../../lib/getUserId';
import { cleanEmail } from '../../../../lib/contactEmail';
import { initiatePayment, toPaisa } from '../../../../lib/khalti';
import connectDB from '../../../../services/database/mongodb';
import Cart from '../../../../models/cart';
import Payment from '../../../../models/payment';
import '../../../../models/booklisting';

const fail = (error, status = 400) => Response.json({ error }, { status });

// Saves what is being bought and returns Khalti's payment page link
export async function POST(request) {
  const userId = await getUserId(request);
  if (!userId) return fail('Please log in.', 401);

  const body = await request.json().catch(() => null);
  const name = String(body?.name || '').trim();
  const address = String(body?.address || '').trim();
  if (!name || !address) return fail('Name and address are required.');
  const buyerEmail = cleanEmail(body.contactEmail);
  if (!buyerEmail) return fail('Enter a valid email address.');

  await connectDB();
  const cart = await Cart.findOne({ userId }).populate('items.bookId');
  if (!cart?.items.length) return fail('Your cart is empty.', 409);

  const items = [];
  for (const { bookId: book, quantity } of cart.items) {
    // Price and stock come from the database, never from the browser
    const available =
      book &&
      book.type === 'new' &&
      !['pending', 'closed'].includes(book.status) &&
      String(book.ownerId) !== userId &&
      book.price >= 0 &&
      book.stock >= quantity;
    if (!available) {
      return fail(
        'A book in your cart is no longer available. Please check your cart.',
        409
      );
    }
    items.push({
      bookId: book._id,
      title: book.title,
      price: book.price,
      quantity,
      sellerId: book.ownerId,
    });
  }

  const total =
    toPaisa(items.reduce((sum, i) => sum + i.price * i.quantity, 0)) / 100;
  if (total < 10)
    return fail('Khalti needs at least Rs. 10. Use cash on delivery.');

  const payment = await Payment.create({
    userId,
    transactionUuid: crypto.randomUUID(),
    items,
    total,
    buyerEmail,
    shipping: { name, address },
  });

  const origin = new URL(request.url).origin;
  try {
    const khalti = await initiatePayment({
      return_url: `${origin}/api/payments/khalti/verify`,
      website_url: origin,
      amount: toPaisa(total),
      purchase_order_id: payment.transactionUuid,
      purchase_order_name: 'BookSwap order',
      customer_info: { name, email: buyerEmail },
    });
    await Payment.updateOne({ _id: payment._id }, { pidx: khalti.pidx });
    return Response.json({ url: khalti.payment_url });
  } catch (error) {
    console.error('Khalti initiate error:', error);
    return fail(
      'Could not start Khalti payment. Try again or use cash on delivery.',
      502
    );
  }
}
