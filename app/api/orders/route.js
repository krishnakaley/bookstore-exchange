import { getUserId } from '../../lib/getUserId';
import connectDB from '../../services/database/mongodb';
import Book from '../../models/booklisting';
import Cart from '../../models/cart';
import Order from '../../models/order';
import { cleanEmail } from '../../lib/contactEmail';
import { demoEnabled, paymentFields } from '../../lib/demoPayment';

// An error whose message is safe to show the buyer
class CheckoutError extends Error {}

export async function GET(request) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: 'Please log in.' }, { status: 401 });
  await connectDB();
  const orders = await Order.find({ userId }).sort({ createdAt: -1 }).lean();
  return Response.json({ orders });
}

export async function POST(request) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: 'Please log in.' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  const name = String(body.name || '').trim();
  const address = String(body.address || '').trim();
  if (!name || !address) {
    return Response.json({ error: 'Name and address are required.' }, { status: 400 });
  }

  // Optional here so that older mobile clients keep working
  const buyerEmail = cleanEmail(body.contactEmail);
  if (body.contactEmail && !buyerEmail) {
    return Response.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  // Checked on the server, so hiding the button is not the only protection
  if (body.paymentMethod === 'demo' && !demoEnabled()) {
    return Response.json({ error: 'Demo payment is turned off.' }, { status: 403 });
  }

  const db = await connectDB();
  let orderId;
  try {
    await db.connection.transaction(async (tx) => {
      const cart = await Cart.findOne({ userId }).session(tx);
      if (!cart?.items.length) throw new CheckoutError('Your cart is empty.');

      const items = [];
      for (const { bookId, quantity } of cart.items) {
        // Stock and price come from the database, never from the browser
        const book = await Book.findOneAndUpdate(
          {
            _id: bookId,
            type: 'new',
            status: { $nin: ['pending', 'closed'] },
            ownerId: { $ne: userId },
            price: { $gte: 0 },
            stock: { $gte: quantity },
          },
          { $inc: { stock: -quantity } },
          { session: tx }
        );
        if (!book) {
          const missing = await Book.findById(bookId).select('title').session(tx);
          throw new CheckoutError(
            `${missing?.title || 'A book in your cart'} is no longer available in that quantity. Please check your cart.`
          );
        }
        items.push({ bookId, title: book.title, price: book.price, quantity, sellerId: book.ownerId });
      }

      const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const [order] = await Order.create(
        [
          {
            userId,
            items,
            total,
            buyerEmail,
            shipping: { name, address },
            ...paymentFields(body.paymentMethod),
          },
        ],
        { session: tx }
      );
      orderId = String(order._id);
      cart.items = [];
      await cart.save({ session: tx });
    });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    console.error('Checkout error:', error);
    return Response.json({ error: 'Checkout failed. Please try again.' }, { status: 500 });
  }
  return Response.json({ orderId }, { status: 201 });
}
