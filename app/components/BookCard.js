import Link from 'next/link';
import { smallCover } from '../lib/coverImage';
import { getServerSession } from 'next-auth';
import { authOptions } from '../api/auth/[...nextauth]/route';
import AddToCartButton from '../components/AddToCartButton';

export default async function BookCard({
  id,
  title,
  author,
  price,
  imageUri,
  type,
  ownerId,
  status,
  stock,
}) {
  const session = await getServerSession(authOptions);
  const isExchange = type === 'exchange';
  const isOwner = String(ownerId) === session?.user?.id;
  const STAMP_CLASS = {
    open: 'text-green-700 border-green-700',
    pending: 'text-yellow-700 border-yellow-700',
    closed: 'text-red-600 border-red-600',
  };
  const buttonClass =
    'bg-spine hover:bg-spine-dark text-white text-sm font-semibold px-3 py-1.5 rounded-md transition-colors';

  return (
    <div className="flex w-full">
      <div className="group flex w-full min-w-0 flex-col bg-white rounded-lg border border-line overflow-hidden transition hover:shadow-lg">
        <Link href={`/books-items/${id}`}>
          <div className="relative h-56 overflow-hidden flex items-center justify-center">
            {/* Blurred background */}
            <img
              src={smallCover(imageUri)}
              alt=""
              loading="lazy"
              width={180}
              height={270}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-60"
            />

            {/* Dark overlay for a clean look */}
            <div className="absolute inset-0 bg-black/10" />

            {/* Actual book cover */}
            <img
              src={smallCover(imageUri)}
              alt={title}
              loading="lazy"
              width={180}
              height={270}
              className="relative z-10 w-full h-full object-contain"
            />
          </div>

          <div className="p-3.5 flex flex-col gap-1.5 flex-1">
            <div className="pt-3.5">
              <span
                className={`stamp ${
                  STAMP_CLASS[status] || 'text-gray-500 border-gray-500'
                }`}
              >
                {isExchange ? 'For Exchange' : 'New'}
              </span>
            </div>
            <h2 className="font-display font-semibold text-[15px] truncate">
              {title}
            </h2>

            <p className="text-muted text-[12.5px]">{author}</p>
          </div>
        </Link>

        <div className="p-3.5 pt-0 flex flex-wrap items-center justify-between gap-2 mt-auto">
          <span className="font-mono font-semibold text-spine text-[13.5px]">
            {isExchange ? 'Swap' : `Rs. ${Number(price || 0).toFixed(2)}`}
          </span>

          {isOwner ? (
            <Link href={`/editListing/${id}`} className={buttonClass}>
              Edit
            </Link>
          ) : isExchange ? (
            <Link href={`/books-items/${id}`} className={buttonClass}>
              Request
            </Link>
          ) : status === 'pending' || status === 'closed' ? (
            <span className="text-muted text-sm">Unavailable</span>
          ) : !(stock > 0) ? (
            <span className="text-muted text-sm">Sold out</span>
          ) : (
            <AddToCartButton bookId={id} />
          )}
        </div>
      </div>
    </div>
  );
}
