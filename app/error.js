'use client';

import { startTransition, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Error({ error, reset }) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  // Fetch the page data again, then clear the error
  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <div className="mx-auto w-full max-w-md px-6 py-20 text-center">
      <h1 className="mb-3 font-display text-3xl font-bold">
        Something went wrong
      </h1>
      <p className="mb-8 text-muted">
        We could not load this page. Please try again in a moment.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          className="rounded-md bg-spine px-5 py-3 text-sm font-semibold text-white hover:bg-spine-dark"
        >
          Try again
        </button>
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
