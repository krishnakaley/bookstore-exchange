import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../api/auth/[...nextauth]/route';
import connectDB from '../../services/database/mongodb';
import Order from '../../models/order';

export default async function OrderPage({ params }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login');
  const { orderId } = await params;
  if (!/^[a-f0-9]{24}$/i.test(orderId)) notFound();
  await connectDB();
  const order = await Order.findOne({
    _id: orderId,
    userId: session.user.id,
  }).lean();
  if (!order) notFound();

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-10">
      <h1 className="mb-4 font-display text-3xl font-bold">
        Order {order.status}
      </h1>
      <p className="mb-4 text-sm text-muted">
        {order.paymentStatus === 'paid'
          ? `Paid with ${order.paymentMethod === 'khalti' ? 'Khalti' : 'eSewa'} (reference ${order.transactionCode})`
          : order.paymentStatus === 'simulated'
            ? `Demo payment, no money was taken (reference ${order.transactionCode})`
            : 'Cash on delivery'}
      </p>
      {order.items.map((item) => (
        <div key={String(item.bookId)} className="py-1">
          <p className="flex justify-between">
            <span>
              {item.title} × {item.quantity}
            </span>
            <span>Rs. {(item.price * item.quantity).toFixed(2)}</span>
          </p>
          {order.buyerEmail && item.sellerId && (
            <p className="text-sm text-muted">
              {item.sellerEmail ? (
                <>
                  Seller contact:{' '}
                  <a href={`mailto:${item.sellerEmail}`} className="underline">
                    {item.sellerEmail}
                  </a>
                </>
              ) : (
                'Waiting for the seller to share their email.'
              )}
            </p>
          )}
        </div>
      ))}
      <p className="mt-3 flex justify-between border-t border-line pt-3 font-bold">
        <span>Total</span>
        <span>Rs. {order.total.toFixed(2)}</span>
      </p>
      <Link href="/account/orders" className="mt-6 inline-block underline">
        View all orders
      </Link>
    </main>
  );
}
