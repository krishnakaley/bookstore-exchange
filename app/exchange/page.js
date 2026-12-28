import { getBooks } from '../lib/books';
import BookCard from '../components/BookCard';

export default async function ExchangePage() {
  const books = await getBooks();

  const exchangeBooks = books.filter(
    (book) => book.type === 'exchange' && book.status === 'open'
  );

  return (
    <main className="min-h-screen bg-paper px-6 py-10 md:px-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 font-display text-3xl font-semibold text-ink">Exchange Books</h1>

        {exchangeBooks.length === 0 ? (
          <p className="text-muted">
            No books are currently available for exchange.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {exchangeBooks.map((book) => (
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
