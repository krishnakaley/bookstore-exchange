import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import clientPromise from '../../services/database/db';
import { DB_NAME } from '../../services/database/dbName';
import { ObjectId } from 'mongodb';

export async function PATCH(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Not authenticated.' },
        { status: 401 }
      );
    }

    const { name, image } = (await request.json().catch(() => null)) || {};
    if (typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { error: 'Name cannot be empty.' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const filter = { _id: new ObjectId(session.user.id) };
    const current = await db.collection('users').findOne(filter);

    // A new photo must come from our Cloudinary account. The saved one, such as
    // a Google or GitHub picture, may stay as it is.
    const uploads = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/`;
    if (
      image &&
      image !== current?.image &&
      !(typeof image === 'string' && image.startsWith(uploads))
    ) {
      return NextResponse.json(
        { error: 'Please upload a new profile photo.' },
        { status: 400 }
      );
    }

    await db
      .collection('users')
      .updateOne(filter, { $set: { name: name.trim(), image: image || null } });

    return NextResponse.json(
      { message: 'Profile updated successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
