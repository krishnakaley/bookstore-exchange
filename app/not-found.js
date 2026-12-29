import Link from 'next/link';

export const metadata = { title: 'Page not found | BookSwap' };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-md px-6 py-20 text-center">
      <p className="mb-2 font-display text-6xl font-bold text-spine">404</p>
      <h1 className="mb-3 font-display text-3xl font-bold">Page not found</h1>
      <p className="mb-8 text-muted">
        That shelf is empty. The page or book you want may have been moved or
        removed.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/books-items"
          className="rounded-md bg-spine px-5 py-3 text-sm font-semibold text-white hover:bg-spine-dark"
        >
          Browse books
        </Link>
        <Link
          href="/"
          className="rounded-md border border-line px-5 py-3 text-sm font-semibold hover:bg-paper-2"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
