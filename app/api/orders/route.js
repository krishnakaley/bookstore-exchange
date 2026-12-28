import { getUserId } from '../../lib/getUserId';
import connectDB from '../../services/database/mongodb';
import Book from '../../models/booklisting';
import Cart from '../../models/cart';
import Order from '../../models/order';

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

  const body = await request.json();
  const name = String(body.name || '').trim();
  const address = String(body.address || '').trim();
  if (!name || !address) {
    return Response.json({ error: 'Name and address are required.' }, { status: 400 });
  }

  const db = await connectDB();
  let orderId;
  try {
    await db.connection.transaction(async (tx) => {
      const cart = await Cart.findOne({ userId }).session(tx);
      if (!cart?.items.length) throw new Error('Your cart is empty.');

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
        if (!book) throw new Error('A book in your cart is no longer available.');
        items.push({ bookId, title: book.title, price: book.price, quantity });
      }

      const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const [order] = await Order.create(
        [{ userId, items, total, shipping: { name, address } }],
        { session: tx }
      );
      orderId = String(order._id);
      cart.items = [];
      await cart.save({ session: tx });
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 409 });
  }
  return Response.json({ orderId }, { status: 201 });
}
