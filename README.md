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

## Demo payment

Set `NEXT_PUBLIC_DEMO_PAYMENT=true` to show a simulated payment button at checkout, for class demonstrations. No money moves and the order is marked as simulated, but stock is still reduced. Redeploy after changing the value.

## Known limitations

- Khalti runs in test mode only
- If the browser closes before Khalti redirects back, the payment is not turned into an order
- No automated tests yet
- No rate limiting on login or registration
- Some dependencies have open `npm audit` warnings
