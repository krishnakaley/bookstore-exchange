'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { demoEnabled } from '../lib/demoPayment';

export default function CheckoutPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: session } = useSession();
  const [typedEmail, setTypedEmail] = useState(null);
  // Starts as the account email, and can be changed
  const contactEmail = typedEmail ?? session?.user?.email ?? '';

  async function placeOrder(event) {
    event.preventDefault();
    // Which button was pressed: "khalti", "demo" or "cod"
    const method = event.nativeEvent.submitter?.value || 'khalti';
    const details = Object.fromEntries(new FormData(event.currentTarget));
    if (
      method === 'demo' &&
      !window.confirm('Simulate a successful payment? No money is taken.')
    ) {
      return;
    }
    setBusy(true);
    setError('');

    try {
      const response = await fetch(
        method === 'khalti' ? '/api/payments/khalti/initiate' : '/api/orders',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...details, paymentMethod: method }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout failed.');

      if (method === 'khalti') {
        window.location.assign(data.url);
        return;
      }
      window.dispatchEvent(new Event('cartUpdated'));
      router.push(`/orders/${data.orderId}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-md px-6 py-10">
      <h1 className="mb-2 font-display text-3xl font-bold">Checkout</h1>
      <p className="mb-6 text-sm text-muted">
        Khalti is in test mode: no real money is taken.
      </p>
      <form onSubmit={placeOrder} className="space-y-4">
        <input
          name="name"
          required
          placeholder="Full name"
          className="w-full rounded-md border border-line bg-white p-3"
        />
        <textarea
          name="address"
          required
          placeholder="Shipping address"
          className="w-full rounded-md border border-line bg-white p-3"
        />
        <label className="block text-sm">
          Your contact email
          <input
            name="contactEmail"
            type="email"
            required
            value={contactEmail}
            onChange={(event) => setTypedEmail(event.target.value)}
            className="mt-1 w-full rounded-md border border-line bg-white p-3"
          />
          <span className="text-muted">
            A seller sees it only after sharing theirs.
          </span>
        </label>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button
          value="khalti"
          disabled={busy}
          className="w-full rounded-md bg-[#5c2d91] py-3 font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'Please wait...' : 'Pay with Khalti'}
        </button>
        {demoEnabled() && (
          <button
            value="demo"
            disabled={busy}
            className="w-full rounded-md bg-mustard py-3 font-semibold text-ink disabled:opacity-50"
          >
            Demo payment (no real money)
          </button>
        )}
        <button
          value="cod"
          disabled={busy}
          className="w-full rounded-md border border-spine py-3 font-semibold text-spine disabled:opacity-50"
        >
          Cash on delivery
        </button>
      </form>
    </main>
  );
}
