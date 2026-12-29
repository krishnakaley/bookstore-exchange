export const metadata = { title: 'About | BookSwap' };

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-xl px-6 py-16 text-center">
      <h1 className="mb-4 text-3xl font-semibold">About BookSwap</h1>
      <p className="leading-7 text-muted">
        BookSwap is a student project where readers can buy new books and
        exchange the ones they have already read. You can pay with Khalti (test
        mode, so no real money moves) or choose cash on delivery.
      </p>
    </div>
  );
}
