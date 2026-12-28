import crypto from 'node:crypto';
import { getUserId } from '../../../../lib/getUserId';
import { cleanEmail } from '../../../../lib/contactEmail';
import { esewaConfig, paymentFields } from '../../../../lib/esewa';
import connectDB from '../../../../services/database/mongodb';
import Cart from '../../../../models/cart';
import Payment from '../../../../models/payment';
import '../../../../models/booklisting';

const fail = (error, status = 400) => Response.json({ error }, { status });

// Saves what is being bought and returns the signed eSewa form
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
    Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) /
    100;
  if (total <= 0) return fail('There is nothing to pay. Use cash on delivery.');

  const transactionUuid = crypto.randomUUID();
  await Payment.create({
    userId,
    transactionUuid,
    items,
    total,
    buyerEmail,
    shipping: { name, address },
  });

  return Response.json({
    url: esewaConfig().formUrl,
    fields: paymentFields({
      total,
      transactionUuid,
      origin: new URL(request.url).origin,
    }),
  });
}
