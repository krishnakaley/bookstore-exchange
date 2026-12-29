import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../api/auth/[...nextauth]/route';
import connectDB from '../../services/database/mongodb';
import Order from '../../models/order';
import Payment from '../../models/payment';
import UnfinishedPayments from '../../components/UnfinishedPayments';

export default async function OrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login');
  await connectDB();
  const orders = await Order.find({ userId: session.user.id }).sort({ createdAt: -1 }).lean();
  const unfinished = await Payment.find({
    userId: session.user.id,
    status: { $in: ['pending', 'paid_no_stock'] },
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  const payments = unfinished.map((p) => ({
    id: String(p._id),
    reference: p.pidx || p.transactionUuid,
    total: p.total,
    status: p.status,
  }));

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl font-bold">My Orders</h1>
      <UnfinishedPayments payments={payments} />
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
