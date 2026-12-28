import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../api/auth/[...nextauth]/route';
import connectDB from '../../services/database/mongodb';
import Order from '../../models/order';

export default async function OrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login');
  await connectDB();
  const orders = await Order.find({ userId: session.user.id }).sort({ createdAt: -1 }).lean();

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl font-bold">My Orders</h1>
      {orders.length === 0 && <p className="text-muted">No orders yet.</p>}
      {orders.map((order) => (
        <Link key={String(order._id)} href={`/orders/${order._id}`} className="mb-3 flex justify-between rounded-lg border border-line bg-white p-4">
          <span>{order.createdAt.toDateString()} · {order.items.length} title(s)</span>
          <span>Rs. {order.total.toFixed(2)}</span>
        </Link>
      ))}
    </main>
  );
}
