import { getExchangeBooks } from '../lib/books';
import BookCard from '../components/BookCard';
import BookFilters from '../components/BookFilters';

export default async function ExchangePage({ searchParams }) {
  const { search = '', genre = '', condition = '' } = await searchParams;
  const books = await getExchangeBooks({ search, genre, condition });

  return (
    <main className="min-h-screen bg-paper px-6 py-10 md:px-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 font-display text-3xl font-semibold text-ink">
          Exchange Books
        </h1>

        <BookFilters
          action="/exchange"
          search={search}
          genre={genre}
          condition={condition}
        />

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
                stock={book.stock}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
