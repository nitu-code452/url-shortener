# URL Shortener

A URL shortening service built with **Node.js, Express.js and MongoDB**. It generates short links, redirects visitors to the original address, tracks **clicks per day**, protects the API with **rate limiting**, and supports **link expiry**.

## Features

- **Short link generation** – random 7-character base62 codes (crypto-secure) or a custom alias; every link is stored in MongoDB.
- **Redirects** – `GET /:code` sends a `302` redirect to the original URL; expired or disabled links return `410 Gone`.
- **Click analytics** – total clicks, last click time and a **clicks-per-day** series (one `DailyClick` document per link per day, updated with an atomic upsert).
- **Rate limiting** – `express-rate-limit`: 20 link creations per IP per 15 minutes, 100 API requests per minute.
- **Link expiry** – optional `expiresInDays`; owners can also disable a link or change its expiry.
- **Owner key** – each link gets a secret key at creation, required to view stats or edit the link (compared in constant time).
- **URL validation** – only `http` / `https` URLs are accepted (blocks `javascript:` etc.).
- Minimal web UI in `public/index.html`.

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/links` | Body `{ url, customCode?, expiresInDays? }` → short URL + owner key |
| GET | `/:code` | Redirect to the original URL |
| GET | `/api/links/:code/stats?days=30` | Clicks per day (header `x-owner-key`) |
| PATCH | `/api/links/:code` | `{ disabled?, expiresInDays? }` (header `x-owner-key`) |

Example:

```bash
curl -X POST http://localhost:5000/api/links \
  -H "Content-Type: application/json" \
  -d '{"url":"https://github.com","expiresInDays":7}'
```

## Running locally

```bash
cp .env.example .env   # set MONGO_URI
npm install
npm run dev            # http://localhost:5000
npm test               # unit tests for code generation & URL validation
```

## Project structure

```
src/
├── index.js               # app setup, static UI, redirect route
├── models/Link.js         # link + expiry
├── models/DailyClick.js   # per-day click counters
├── routes/links.js        # create, stats, update, redirect
├── middleware/rateLimit.js
└── utils/code.js          # code generation & URL validation
```
