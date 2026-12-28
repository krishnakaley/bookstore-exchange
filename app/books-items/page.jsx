import Link from 'next/link';
import BookCard from '../components/BookCard';
import BookFilters from '../components/BookFilters';
import { getBooks } from '../lib/books';
import { getServerSession } from 'next-auth';
import { authOptions } from '../api/auth/[...nextauth]/route';

export default async function BookItems({ searchParams }) {
  const { search = '', genre = '', condition = '' } = await searchParams;
  const books = await getBooks({ search, genre, condition });
  const session = await getServerSession(authOptions);
  const isFiltered = Boolean(search || genre || condition);

  return (
    <>
      {/* ---------- All Available Books ---------- */}
      <section className="max-w-[1120px] w-full mx-auto px-6 p-10 ">
        <h1 className="mb-8 font-display text-3xl font-semibold text-ink">
          Browse Books
        </h1>

        <BookFilters
          action="/books-items"
          search={search}
          genre={genre}
          condition={condition}
        />

        {books.length === 0 ? (
          <div className="text-center py-12 border border-line rounded-lg bg-white">
            <h3 className="font-display text-lg font-semibold mb-2">
              {isFiltered
                ? 'No books match your search'
                : 'No books available yet'}
            </h3>

            <p className="text-muted text-sm mb-5">
              {isFiltered
                ? 'Try another genre or condition, or clear the filters.'
                : 'Be the first to list a book and help grow our community.'}
            </p>

            <Link
              href={
                isFiltered ? '/books-items' : session ? '/newListing' : '/login'
              }
              className="inline-block bg-spine hover:bg-spine-dark text-white rounded-md px-5 py-3 text-sm font-semibold transition-colors"
            >
              {isFiltered ? 'Clear filters' : 'List a Book'}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-15 gap-y-8 justify-items-center">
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
      </section>
    </>
  );
}
