import Link from 'next/link';
import { GENRES } from '../lib/genres';
import { genreHref } from '../lib/groupByGenre';

export default function Footer() {
  const link = 'text-muted hover:text-spine hover:underline';
  const columns = [
    ['Shop', [['/books-items', 'All books'], ['/exchange', 'Exchange'], ['/cart', 'Cart']]],
    ['Genres', GENRES.slice(0, 5).map((name) => [genreHref(name), name])],
    ['Your account', [['/account', 'Dashboard'], ['/account/orders', 'Orders'], ['/newListing', 'Sell a book']]],
  ];

  return (
    <footer className="mt-10 border-t border-line bg-paper-2 text-sm text-muted">
      <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-8 px-6 py-8 md:grid-cols-4">
        {columns.map(([title, links]) => (
          <div key={title}>
            <h2 className="mb-3 font-semibold text-ink">{title}</h2>
            <ul className="space-y-2">
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className={link}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h2 className="mb-3 font-semibold text-ink">BookSwap</h2>
          <ul className="space-y-2">
            <li><Link href="/about" className={link}>About</Link></li>
            <li>
              <a href="https://github.com/krishnakaley/bookstore-exchange" target="_blank" rel="noreferrer" className={link}>
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="border-t border-line py-4 text-center text-xs">
        © {new Date().getFullYear()} BookSwap — student project
      </p>
    </footer>
  );
}
