import { getServerSession } from 'next-auth';
import connectDB from '../../services/database/mongodb';
import Book from '../../models/booklisting';
import { priceStockError } from '../../lib/listingRules';
import { imageInUse } from '../../lib/listingGuards';
import { authOptions } from '../auth/[...nextauth]/route';

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const {
      title,
      author,
      description,
      price,
      coverImageUrl,
      coverImagePublicId,
      stock,
      genre,
      condition,
      type,
      wantedInReturn,
    } = await request.json();

    if (!title || !description || !coverImageUrl || price === undefined) {
      return Response.json(
        { error: 'Missing required field.' },
        { status: 400 }
      );
    }
    await connectDB();

    const invalid = priceStockError(price, stock);
    if (invalid) return Response.json({ error: invalid }, { status: 400 });
    if (
      typeof coverImagePublicId !== 'string' ||
      !coverImagePublicId ||
      !String(coverImageUrl).includes(coverImagePublicId) ||
      (await imageInUse(coverImagePublicId))
    ) {
      return Response.json(
        { error: 'Please upload a new cover image.' },
        { status: 400 }
      );
    }

    const newListing = await Book.create({
      title,
      author,
      description,
      price,
      coverImageUrl,
      coverImagePublicId,
      stock,
      genre,
      condition,
      type,
      wantedInReturn,
      ownerId: session.user.id,
    });

    return Response.json(
      {
        message: 'Book listed successfully!',
        book: newListing,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Listing Error:', error);

    return Response.json(
      { error: 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
