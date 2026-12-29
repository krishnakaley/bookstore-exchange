import Link from 'next/link';
import { getServerSession } from 'next-auth';
import BookCard from './components/BookCard';
import BookShelf from './components/BookShelf';
import { getBooks } from './lib/books';
import { smallCover } from './lib/coverImage';
import { groupByGenre, genreHref } from './lib/groupByGenre';
import { authOptions } from './api/auth/[...nextauth]/route';

const card = (book) => (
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
);

export default async function Home() {
  const books = await getBooks();
  books.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const session = await getServerSession(authOptions);
  const groups = groupByGenre(books);
  const genreGroups = groups.filter((group) => !group.isOther);
  const exchange = books.filter((book) => book.type === 'exchange');

  return (
    <div className="w-full pb-10">
      {/* Banner */}
      <section className="border-b border-line bg-paper-2 px-6 py-12 md:py-16">
        <div className="mx-auto max-w-[1280px]">
          <h1 className="mb-3 max-w-xl text-4xl font-semibold leading-tight md:text-5xl">
            Buy new books. <span className="italic text-spine">Exchange</span> old ones.
          </h1>
          <p className="mb-6 max-w-md text-muted">
            Shop new titles, or trade the books on your shelf for something new to you.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/books-items" className="rounded-full bg-spine px-6 py-3 text-sm font-semibold text-white hover:bg-spine-dark">
              Browse Books
            </Link>
            <Link
              href={session ? '/newListing' : '/login?callbackUrl=/newListing'}
              className="rounded-full border border-spine px-6 py-3 text-sm font-semibold text-spine hover:bg-white"
            >
              List a Book
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1280px] flex-col gap-5 px-4 pt-5">
        {books.length === 0 && (
          <div className="rounded-lg border border-line bg-white py-12 text-center">
            <h2 className="mb-2 text-lg font-semibold">No books available yet</h2>
            <p className="text-sm text-muted">Be the first to list one.</p>
          </div>
        )}

        {/* Genre tiles */}
        {genreGroups.length > 0 && (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {genreGroups.map((group, groupIndex) => (
              <div key={group.name} className="flex flex-col rounded-lg border border-line bg-white p-4">
                <h2 className="mb-3 text-lg font-semibold">{group.name}</h2>
                <div className="grid grid-cols-2 gap-3">
                  {group.books.slice(0, 4).map((book) => (
                    <Link key={book.id} href={`/books-items/${book.id}`} className="group">
                      <img
                        src={smallCover(book.coverImageUrl)}
                        alt={book.title}
                        width={180}
                        height={270}
                        // The first tile is on screen at once; the rest can wait
                        loading={groupIndex === 0 ? 'eager' : 'lazy'}
                        fetchPriority={groupIndex === 0 ? 'high' : 'auto'}
                        className="h-32 w-full rounded bg-paper-2 object-contain p-1 group-hover:opacity-80" />
                      <span className="mt-1 block truncate text-xs">{book.title}</span>
                    </Link>
                  ))}
                </div>
                <Link href={genreHref(group.name)} className="mt-auto pt-3 text-sm font-semibold text-spine hover:underline">
                  Shop {group.name}
                </Link>
              </div>
            ))}
          </section>
        )}

        {books.length > 0 && (
          <BookShelf title="New arrivals" href="/books-items?sort=newest">
            {books.slice(0, 12).map(card)}
          </BookShelf>
        )}
        {exchange.length > 0 && (
          <BookShelf title="Swap with readers" href="/exchange">
            {exchange.slice(0, 12).map(card)}
          </BookShelf>
        )}
        {genreGroups
          .filter((group) => group.books.length > 1)
          .map((group) => (
            <BookShelf key={group.name} title={group.name} href={genreHref(group.name)}>
              {group.books.slice(0, 12).map(card)}
            </BookShelf>
          ))}
      </div>
    </div>
  );
}
