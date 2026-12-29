import mongoose from 'mongoose';
import { getUserId } from '../../lib/getUserId';
import connectDB from '../../services/database/mongodb';
import Order from '../../models/order';
import { cleanEmail } from '../../lib/contactEmail';

const fail = (error, status = 400) => Response.json({ error }, { status });

// Orders that include the logged-in user's books, showing only their own items
export async function GET(request) {
  const me = await getUserId(request);
  if (!me) return fail('Please log in.', 401);
  await connectDB();

  const orders = await Order.find({ 'items.sellerId': me })
    .sort({ createdAt: -1 })
    .lean();

  const sales = orders.map((order) => {
    const items = order.items.filter((i) => String(i.sellerId) === me);
    const sellerEmail = items[0]?.sellerEmail || '';
    return {
      orderId: String(order._id),
      createdAt: order.createdAt,
      paid: order.paymentStatus === 'paid',
      cash: order.paymentMethod === 'cod',
      items: items.map(({ title, price, quantity }) => ({ title, price, quantity })),
      canShare: Boolean(order.buyerEmail),
      sellerEmail,
      // The buyer's email stays private until the seller shares theirs
      buyerEmail: sellerEmail ? order.buyerEmail : '',
    };
  });
  return Response.json({ sales });
}

export async function PATCH(request) {
  const me = await getUserId(request);
  if (!me) return fail('Please log in.', 401);

  const { orderId, contactEmail } = await request.json();
  const email = cleanEmail(contactEmail);
  if (!mongoose.isValidObjectId(orderId)) return fail('Invalid order.');
  if (!email) return fail('Enter a valid email address.');
  await connectDB();

  const result = await Order.updateOne(
    { _id: orderId, 'items.sellerId': me, buyerEmail: { $nin: [null, ''] } },
    { $set: { 'items.$[mine].sellerEmail': email } },
    { arrayFilters: [{ 'mine.sellerId': new mongoose.Types.ObjectId(me) }] }
  );
  if (!result.matchedCount) return fail('Contact sharing is not available for this order.', 409);
  return Response.json({ message: 'Email shared.' });
}
