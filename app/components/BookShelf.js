'use client';

import Link from 'next/link';
import { useRef } from 'react';

// A titled row of books that scrolls sideways
export default function BookShelf({ title, href, children }) {
  const row = useRef(null);
  const scroll = (direction) =>
    row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow =
    'hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-xl hover:bg-paper-2 md:flex';

  return (
    <section className="rounded-xl border border-line bg-white p-4 md:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <h2 className="text-xl font-semibold">{title}</h2>
          {href && (
            <Link href={href} className="text-sm font-semibold text-spine hover:underline">
              See all
            </Link>
          )}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`} className={arrow}>
            ‹
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} right`} className={arrow}>
            ›
          </button>
        </div>
      </div>
      <div ref={row} className="flex snap-x gap-4 overflow-x-auto pb-2 *:w-44 *:shrink-0 *:snap-start sm:*:w-52">
        {children}
      </div>
    </section>
  );
}
