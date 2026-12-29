'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

function PaymentRow({ payment }) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function recheck() {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/payments/khalti/recheck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: payment.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.status === 'unconfirmed')
        setMessage('Khalti has not confirmed this payment.');
      else router.refresh();
    } catch (error) {
      setMessage(error.message || 'Could not check. Try again later.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-3 rounded-lg border border-line bg-white p-4 text-sm">
      <p className="font-semibold">Rs. {payment.total.toFixed(2)}</p>
      <p className="break-all text-muted">Reference: {payment.reference}</p>
      {payment.status === 'paid_no_stock' ? (
        <p>Paid, but sold out. Contact us with this reference for a refund.</p>
      ) : (
        <button onClick={recheck} disabled={busy} className="mt-2 underline">
          {busy ? 'Checking...' : 'Check payment status'}
        </button>
      )}
      {message && <p className="mt-1">{message}</p>}
    </div>
  );
}

export default function UnfinishedPayments({ payments }) {
  if (!payments.length) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 font-display text-xl font-bold">
        Khalti payments without an order
      </h2>
      {payments.map((payment) => (
        <PaymentRow key={payment.id} payment={payment} />
      ))}
    </section>
  );
}
