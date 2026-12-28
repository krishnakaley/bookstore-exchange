import { NextResponse } from "next/server";
import clientPromise from "../../services/database/db"; 
import { DB_NAME } from '../../services/database/dbName';
import bcrypt from "bcryptjs";

export async function POST(request) {
  try {
    const { name, email, password } = await request.json();

    // Name is optional on the web form; email and password are not
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      (name != null && typeof name !== "string") ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }
    const normalizedEmail = email.trim().toLowerCase();

    // Standard unpacking
    const client = await clientPromise;
    const db = client.db(DB_NAME); 
    const existingUser = await db.collection("users").findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json({ error: "Email is already registered." }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await db.collection("users").insertOne({
      name: name?.trim() || "",
      email: normalizedEmail,
      password: hashedPassword,
      image:'',
      createdAt: new Date(),
    });

    return NextResponse.json({ message: "User registered successfully!" }, { status: 201 });

  } catch (error) {
    console.error("Registration Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
