import connectDB from '../../../services/database/mongodb';
import Book from '../../../models/booklisting';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { v2 as cloudinary } from 'cloudinary';
import { NextResponse } from 'next/server';
import { priceStockError } from '../../../lib/listingRules';
import { imageInUse, wasTraded } from '../../../lib/listingGuards';
import Cart from '../../../models/cart';
import ExchangeRequest from '../../../models/ExchangeRequest';

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    console.log('DELETE BOOK ID:', id);

    await connectDB();

    const book = await Book.findById(id);

    if (!book) {
      return Response.json({ error: 'Book not found' }, { status: 404 });
    }

    // Check owner
    if (book.ownerId.toString() !== session.user.id) {
      return Response.json(
        { error: 'You are not allowed to delete this listing' },
        { status: 403 }
      );
    }

    // Both books in an accepted exchange are part of its record
    if (await wasTraded(book._id)) {
      return Response.json(
        { error: 'This book was already exchanged and cannot be deleted.' },
        { status: 409 }
      );
    }

    // Delete Cloudinary image
    if (
      book.coverImagePublicId &&
      !(await imageInUse(book.coverImagePublicId, book._id))
    ) {
      await cloudinary.uploader.destroy(book.coverImagePublicId);
    }

    // Delete MongoDB document
    await Book.findByIdAndDelete(id);

    // Remove the deleted book from carts and close off its pending requests
    await Cart.updateMany(
      { 'items.bookId': book._id },
      { $pull: { items: { bookId: book._id } } }
    );
    await ExchangeRequest.updateMany(
      {
        status: 'pending',
        $or: [{ requestedBookId: book._id }, { offeredBookId: book._id }],
      },
      { status: 'rejected' }
    );

    return Response.json({
      message: 'Book and image deleted successfully',
    });
  } catch (error) {
    console.error('DELETE listing error:', error);

    return Response.json(
      { error: 'Failed to delete listing' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    await connectDB();

    const book = await Book.findById(id);

    if (!book) {
      return Response.json({ error: 'Book not found' }, { status: 404 });
    }

    // Only the owner can update this listing.
    if (book.ownerId.toString() !== session.user.id) {
      return Response.json(
        { error: 'You are not allowed to edit this listing' },
        { status: 403 }
      );
    }

    const allowedTypes = ['new', 'exchange'];
    const allowedStatus = ['open', 'pending', 'closed'];

    if (
      !body.title?.trim() ||
      !body.author?.trim() ||
      !body.description?.trim() ||
      !allowedTypes.includes(body.type) ||
      !allowedStatus.includes(body.status)
    ) {
      return Response.json(
        { error: 'Please provide all required book details' },
        { status: 400 }
      );
    }

    const invalid = priceStockError(body.price, body.stock);
    if (invalid) return Response.json({ error: invalid }, { status: 400 });

    if (
      (body.status !== 'closed' || body.type !== 'exchange') &&
      (await wasTraded(book._id))
    ) {
      return Response.json(
        { error: 'This book was already exchanged and must stay closed.' },
        { status: 409 }
      );
    }

    const oldPublicId = book.coverImagePublicId;
    const newPublicId = body.coverImagePublicId ?? oldPublicId;
    const newUrl = body.coverImageUrl ?? book.coverImageUrl;
    if (
      newPublicId !== oldPublicId &&
      (typeof newPublicId !== 'string' ||
        !newPublicId ||
        !String(newUrl).includes(newPublicId) ||
        (await imageInUse(newPublicId, book._id)))
    ) {
      return Response.json(
        { error: 'Please upload a new cover image.' },
        { status: 400 }
      );
    }

    book.title = body.title.trim();
    book.author = body.author.trim();
    book.description = body.description.trim();
    book.genre = body.genre || '';
    book.condition = body.condition || '';
    book.type = body.type;
    book.status = body.status;
    book.price = Number(body.price || 0);
    book.stock = Number(body.stock || 0);
    book.wantedInReturn = body.wantedInReturn || '';

    // Keep the existing image if no new image was selected.
    book.coverImageUrl = body.coverImageUrl ?? book.coverImageUrl;

    book.coverImagePublicId =
      body.coverImagePublicId ?? book.coverImagePublicId;

    await book.save();

    // Delete the old Cloudinary image only when it was replaced.
    if (
      oldPublicId &&
      book.coverImagePublicId &&
      oldPublicId !== book.coverImagePublicId &&
      !(await imageInUse(oldPublicId, book._id))
    ) {
      try {
        await cloudinary.uploader.destroy(oldPublicId);
      } catch (imageError) {
        console.error('Old image deletion failed:', imageError);
      }
    }

    return Response.json({
      message: 'Book updated successfully',
      book,
    });
  } catch (error) {
    console.error('UPDATE listing error:', error);

    return Response.json(
      { error: 'Failed to update listing' },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;
    const { status } = await request.json();

    const allowedStatuses = ['open', 'pending', 'closed'];

    if (!allowedStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    if (status !== 'closed' && (await wasTraded(id))) {
      return NextResponse.json(
        { error: 'This book was already exchanged and must stay closed.' },
        { status: 409 }
      );
    }

    const updatedBook = await Book.findOneAndUpdate(
      { _id: id, ownerId: session.user.id },
      { status },
      { new: true, runValidators: true }
    );

    if (!updatedBook) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    return NextResponse.json(updatedBook);
  } catch (error) {
    console.error('Status update error:', error);

    return NextResponse.json(
      { error: 'Failed to update listing status' },
      { status: 500 }
    );
  }
}
