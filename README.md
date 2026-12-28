# BookSwap

Buy new books and exchange used ones. A student project built with Next.js and MongoDB.

**Live site:** https://bookswapx.vercel.app

## Features

- Register and log in with email and password, Google or GitHub (social login needs keys)
- Browse and search books, with genre and condition filters
- List books for sale or exchange, with cover images
- Cart, mock checkout and order history (no real payments)
- Exchange requests: send, accept, reject or cancel
- In-app badge for requests waiting for your answer
- REST API for a mobile app

## Tech stack

Next.js 16 (App Router), React 19, Tailwind CSS, MongoDB Atlas with Mongoose, NextAuth.js, Cloudinary and Vercel.

## Getting started

You need Node.js 20.9 or newer, a MongoDB Atlas cluster and a Cloudinary account. A standalone local MongoDB will not work, because checkout and exchanges use transactions.

```bash
git clone https://github.com/krishnakaley/bookstore-exchange.git
cd bookstore-exchange
npm install
# create .env.local (see below)
npm run dev
```

Open http://localhost:3000.

## Environment variables

Create `.env.local` in the project root. Never commit it.

```env
# Keep /bookswap in the address so login and book data share one database
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/bookswap

NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=long-random-string

# Signs mobile login tokens
JWT_SECRET=another-long-random-string

NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional social login
GOOGLE_ID=
GOOGLE_SECRET=
GITHUB_ID=
GITHUB_SECRET=

# Only if the mobile app uses its own Google client ID
GOOGLE_CLIENT_ID=
```

Image uploads are signed by the server, so no upload preset is needed. In Atlas, add your IP address under Network Access.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run lint` | Check the code with ESLint |
| `npm run format` | Format the code with Prettier |

## Mobile API

All paths start with `/api/mobile`. Protected routes need `Authorization: Bearer <token>`, using the token returned by login.

| Route | Purpose | Token |
|---|---|---|
| `POST /register`, `/login`, `/google-login` | Accounts | No |
| `GET /books`, `/books/:id`, `/featuredbooks` | Browse books | No |
| `GET /me`, `/mybooks` | Profile and own listings | Yes |
| `GET, POST, PATCH, DELETE /cart` | Cart | Yes |
| `GET, POST /orders` | Order history and checkout | Yes |
| `GET, POST, PATCH /exchange-requests` | Exchanges | Yes |

## Project structure

```
app/
  api/          Web and mobile API routes
  components/   Shared UI
  lib/          Data access, auth and validation helpers
  models/       Mongoose models
  services/     Database connections
docs/           Requirements, sitemap and wireframes
prototype/      Early clickable prototype
```

## Deployment

Vercel deploys `main` automatically. Add the same environment variables in the Vercel project settings, with `NEXTAUTH_URL` set to the live address. Work on a branch and merge through a pull request.

## Known limitations

- Payments are mocked
- No automated tests yet
- No rate limiting on login or registration
- Some dependencies have open `npm audit` warnings
