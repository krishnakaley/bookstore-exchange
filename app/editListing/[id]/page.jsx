
import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../api/auth/[...nextauth]/route';
import connectDB from '../../services/database/mongodb';
import Book from '../../models/booklisting';
import ListingForm from '../../components/books/ListingForm';

export default async function EditListingPage({ params }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login');
  }

  const { id } = await params;

  await connectDB();
  // An id that is not a valid ObjectId counts as not found
  const book = await Book.findById(id)
    .lean()
    .catch(() => null);

  if (!book || book.ownerId.toString() !== session.user.id) {
    notFound();
  }

  return <ListingForm book={JSON.parse(JSON.stringify(book))} />;
}
