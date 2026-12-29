'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

export default function SalesPage() {
  const { data: session, status } = useSession();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [typedEmails, setTypedEmails] = useState({});
  // Each sale starts with the account email, and can be changed
  const emailFor = (id) => typedEmails[id] ?? session?.user?.email ?? '';

  const loadSales = useCallback(async () => {
    try {
      const response = await fetch('/api/sales', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to load sales.');
      setSales(data.sales);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') queueMicrotask(loadSales);
  }, [status, loadSales]);

  async function shareEmail(event, orderId) {
    event.preventDefault();
    setError('');
    try {
      const response = await fetch('/api/sales', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, contactEmail: emailFor(orderId) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to share email.');
      await loadSales();
    } catch (err) {
      setError(err.message);
    }
  }

  if (status === 'unauthenticated') {
    return (
      <main className="mx-auto w-full max-w-2xl px-6 py-10">
        <Link href="/login?callbackUrl=/account/sales" className="underline">
          Log in to see your sales
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl font-bold">My Sales</h1>
      {error && <p className="mb-4 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-muted">Loading…</p>}
      {!loading && !error && sales.length === 0 && (
        <p className="text-muted">No sales yet.</p>
      )}

      {sales.map((sale) => (
        <article key={sale.orderId} className="mb-3 rounded-lg border border-line bg-white p-4">
          <p className="text-sm text-muted">{new Date(sale.createdAt).toDateString()}</p>
          {(sale.paid || sale.cash) && (
            <p className="text-sm font-semibold">
              {sale.paid
                ? 'Paid online. Do not collect cash.'
                : 'Cash on delivery: collect payment from the buyer.'}
            </p>
          )}
          {sale.items.map((item, index) => (
            <p key={index} className="flex justify-between py-1">
              <span>{item.title} × {item.quantity}</span>
              <span>Rs. {(item.price * item.quantity).toFixed(2)}</span>
            </p>
          ))}

          {sale.buyerEmail ? (
            <p className="mt-2 text-sm">
              Buyer contact:{' '}
              <a href={`mailto:${sale.buyerEmail}`} className="underline">
                {sale.buyerEmail}
              </a>
            </p>
          ) : sale.canShare ? (
            <form onSubmit={(event) => shareEmail(event, sale.orderId)} className="mt-3">
              <label className="block text-sm">
                Share your email to see the buyer&apos;s
                <input
                  type="email"
                  required
                  value={emailFor(sale.orderId)}
                  onChange={(event) =>
                    setTypedEmails((prev) => ({ ...prev, [sale.orderId]: event.target.value }))
                  }
                  className="mt-1 w-full rounded-md border border-line p-2"
                />
              </label>
              <button className="mt-2 rounded-md bg-spine px-4 py-2 text-sm font-semibold text-white">
                Share email
              </button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-muted">The buyer did not provide a contact email.</p>
          )}
        </article>
      ))}
    </main>
  );
}
