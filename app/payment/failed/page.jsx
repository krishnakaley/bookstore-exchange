import Link from 'next/link';

export const metadata = { title: 'Payment not completed | BookSwap' };

const MESSAGES = {
  cancelled:
    'The payment was cancelled or did not go through. Your cart is unchanged.',
  invalid: 'We could not read the reply from Khalti. No order was created.',
  unverified:
    'We could not confirm the payment with Khalti. If money left your account, do not pay again. Check its status under My Orders.',
  stock:
    'You paid, but a book sold out in the meantime. Keep the reference to request a refund.',
};

export default async function PaymentFailedPage({ searchParams }) {
  const { reason, ref } = await searchParams;

  return (
    <div className="mx-auto w-full max-w-md px-6 py-16 text-center">
      <h1 className="mb-4 font-display text-3xl font-bold">
        Payment not completed
      </h1>
      <p className="mb-6 text-muted">
        {MESSAGES[reason] || MESSAGES.cancelled}
      </p>
      {ref && <p className="mb-6 break-all text-sm">Reference: {ref}</p>}
      <Link
        href="/cart"
        className="rounded-md bg-spine px-5 py-3 text-sm font-semibold text-white"
      >
        Back to cart
      </Link>
    </div>
  );
}
