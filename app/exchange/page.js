import Link from 'next/link';
import { getExchangeBooks } from '../lib/books';
import BookCard from '../components/BookCard';

const GENRES = [
  'Fiction',
  'Non-Fiction',
  'Mystery',
  'Romance',
  'Science Fiction',
  'Textbook',
  'Self-Help',
];

const inputClass =
  'w-full px-3 py-2 border border-line rounded-md text-sm bg-white text-ink outline-none focus:border-spine';

export default async function ExchangePage({ searchParams }) {
  const { search = '', genre = '' } = await searchParams;
  const books = await getExchangeBooks({ search, genre });

  return (
    <main className="min-h-screen bg-paper px-6 py-10 md:px-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 font-display text-3xl font-semibold text-ink">
          Exchange Books
        </h1>

        {/* The key resets the boxes when the URL changes, e.g. after Clear */}
        <form
          key={`${search}|${genre}`}
          action="/exchange"
          className="mb-8 grid gap-3 rounded-lg border border-line bg-paper-2 p-4 md:grid-cols-[1fr_220px_auto_auto]"
        >
          <input
            name="search"
            defaultValue={search}
            placeholder="Search by title or author"
            aria-label="Search by title or author"
            className={inputClass}
          />
          <select
            name="genre"
            defaultValue={genre}
            aria-label="Genre"
            className={inputClass}
          >
            <option value="">All genres</option>
            {GENRES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-md bg-spine px-5 py-2 text-sm font-semibold text-white hover:bg-spine-dark"
          >
            Search
          </button>
          <Link
            href="/exchange"
            className="self-center px-3 text-sm font-semibold text-spine"
          >
            Clear
          </Link>
        </form>

        {books.length === 0 ? (
          <p className="text-muted">No books found for exchange.</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {books.map((book) => (
              <BookCard
                key={book.id}
                id={book.id}
                title={book.title}
                author={book.author}
                price={book.price}
                imageUri={book.coverImageUrl}
                type={book.type}
                ownerId={book.ownerId}
                status={book.status}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
