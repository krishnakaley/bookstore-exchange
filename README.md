# BookSwap

Buy new books and exchange used ones. A student project built with Next.js and MongoDB.

**Live site:** https://bookswapx.vercel.app

## Features

- Register and log in with email and password, Google or GitHub (social login needs keys)
- Browse and search books, with genre and condition filters
- List books for sale or exchange, with cover images
- Cart, checkout with Khalti (test mode) or cash on delivery, and order history
- Exchange requests: send, accept, reject or cancel
- In-app badge for requests waiting for your answer
- REST API for a mobile app

## Tech stack

Next.js 16 (App Router), React 19, Tailwind CSS, MongoDB Atlas with Mongoose, NextAuth.js, Cloudinary and Vercel.

## Known limitations

- Khalti runs in test mode only
- If the return from Khalti is lost, the buyer must use "Check payment status" in My Orders
- Stock is not reserved during payment, and refunds are manual
- Automated tests cover only a small part of the payment code
- No rate limiting on login or registration
- Some dependencies have open `npm audit` warnings
