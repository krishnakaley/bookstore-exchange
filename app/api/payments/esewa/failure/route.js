import { NextResponse } from 'next/server';

// eSewa sends the buyer here when a payment is cancelled or fails
export function GET(request) {
  return NextResponse.redirect(
    new URL('/payment/failed?reason=cancelled', request.url)
  );
}
