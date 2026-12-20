# Kharcha

Personal expense tracker in INR (MERN monorepo).

## Setup

1. Install dependencies in root, `server/`, and `client/`:
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```
2. Copy `server/.env.example` to `server/.env` and set your `MONGO_URI` and `JWT_SECRET`.
3. Run both server and client in development:
   ```bash
   npm run dev
   ```
