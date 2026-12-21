# Kharcha - Personal Expense Tracker

A full-stack MERN application for logging personal expenses, filtering them, and seeing where the money goes each month. Amounts are in INR.

**Demo video:** https://drive.google.com/file/d/1Xk2q4MPr-49OonByP2pJH3tJ75g0zX8_/view?usp=sharing

## Problem

People lose track of where their money goes. Kharcha lets a user record expenses, categorise them, search and filter, and see a monthly breakdown by category.

## Features

- Register and log in (JWT authentication, bcrypt password hashing)
- Each user sees only their own data
- Add, edit and delete expenses
- Filter by category and date range, search by text, sort, and paginate
- Monthly dashboard: total spent, expense count and per-category breakdown
- Validation on both client and server, with field-level error messages
- Loading, error and empty states on every data view
- Responsive layout

## Tech Stack

| Layer | Technology |
|---|---|
| Database | MongoDB, Mongoose |
| Backend | Node.js, Express, express-validator, bcryptjs, jsonwebtoken, helmet, express-rate-limit |
| Frontend | React (Vite), React Router, axios, plain CSS |
| Testing | Jest, Supertest, mongodb-memory-server |
| Development tools | Code0 (VS Code extension), plus other AI tools as disclosed below |

## Architecture

```
expense-tracker/
  server/
    src/
      config/        database connection
      models/        User, Expense
      routes/        auth, expenses, status
      controllers/   request handling (thin)
      middleware/    auth, validators, error handling
      utils/         token helpers
      app.js         Express app (exported for tests)
      index.js       starts the server
    tests/           Jest + Supertest tests
  client/
    src/
      api/           axios client and endpoint wrappers
      context/       AuthContext
      components/    shared UI (ProtectedRoute, forms)
      pages/         Login, Register, Dashboard, Expenses, ExpenseForm
      hooks/         useExpenses
      utils/         currency and date formatting
      styles/        design tokens and CSS
```

Request flow: `route -> validator -> auth middleware -> controller -> model`. Errors go to a central error-handling middleware that returns a consistent JSON shape: `{ message, errors? }`.

Design decisions:

- Ownership is enforced in every query by filtering on the logged-in user's id. Another user's expense returns 404, so its existence is not revealed.
- The `user` field in a request body is ignored; the owner always comes from the token.
- Login failures return the same message for a wrong email and a wrong password.
- Monthly totals use a MongoDB aggregation pipeline.
- `app.js` is separate from `index.js`, so tests can run the app without opening a port or touching the real database.

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/status` | No | Server and database status |
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Log in |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/expenses` | Yes | List with filters, search, sort, pagination |
| POST | `/api/expenses` | Yes | Create an expense |
| GET | `/api/expenses/summary?month=YYYY-MM` | Yes | Monthly total and category breakdown |
| GET | `/api/expenses/:id` | Yes | Get one expense |
| PUT | `/api/expenses/:id` | Yes | Update an expense |
| DELETE | `/api/expenses/:id` | Yes | Delete an expense |

## Setup and Installation

Requirements: Node.js 18+, npm, and a MongoDB database (local, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/Samruddhi-Raut/expense-tracker.git
cd expense-tracker
npm install
npm install --prefix server
npm install --prefix client
```

Create `server/.env` from the example:

```bash
cp server/.env.example server/.env
```

On Windows Command Prompt, use `copy server\.env.example server\.env`.

Then edit it:

```
PORT=5000
MONGO_URI=<your MongoDB connection string>
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Create `client/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

## Running the Application

```bash
npm run dev
```

This starts the API on `http://localhost:5000` and the client on `http://localhost:5173`.

Run the tests:

```bash
cd server
npm test
npm run test:coverage
```

## Testing

Automated tests (Jest and Supertest, against an in-memory MongoDB) cover:

- Registration, login, duplicate emails, and invalid or missing tokens
- Expense creation validation (amount, title, category, future dates)
- Pagination, filtering, search and sorting
- Get, update and delete, including invalid and non-existent ids
- Ownership: a second user cannot read, change or delete another user's expense
- Monthly summary totals and category breakdown

**Result:** 22 tests passing, 86% coverage.

To confirm the tests catch real failures, I deliberately broke the code (for example, removing the user filter from a query) and checked that a test failed each time.

Manual testing: registration and login, creating, editing and deleting expenses, filters, dashboard totals compared against hand calculations, a stopped server (error state with retry), and a narrow browser window.

## Screenshots

| Screen | Image |
|---|---|
| Login | ![Login](screenshots/login.png) |
| Dashboard | ![Dashboard](screenshots/dashboard.png) |
| Expenses list with filters | ![Expenses](screenshots/expenses.png) |
| Add expense  | ![add expenses](screenshots/addExpenses.png) |


## AI Development Experience

I used AI tools on this project and tried to be clear about what each one did.

- **Code0 (`frigga.code0`)** was my main tool for understanding, reviewing and testing the code. I used it to review validation, plan the test suite and understand how parts of the code fit together, then checked its output myself by running requests, reading the code and breaking things on purpose.
- **Other AI tools** were used for part of the initial code generation and for UI mockups. I then ran, tested, reviewed and modified that code myself.

My general workflow was: build a piece, test it manually, ask Code0 to review or explain it, verify its claims independently, then keep, change or reject what it said. The full record is in [`CODE0_LOG.md`](CODE0_LOG.md).

### Code0 tasks

**1. Reviewing expense validation and error handling**
- Asked Code0: to review the expense validation and error handling and list inputs that could still get through or crash the server.
- What it produced: six ranked findings (missing `user` requirement, whitespace-only title, numeric-string amounts, empty note, missing Content-Type, race condition without a unique index).
- What I verified: I tested whitespace-only titles, non-numeric and numeric-string amounts, and requests without a Content-Type in Postman, and recorded the exact responses.
- Accepted: tightening title trimming and amount error messages.
- Rejected or deferred: the missing `user` finding was already planned for the authentication step; the race-condition finding did not apply because `Expense` has no unique field; an empty optional note is valid.
- Outcome: stricter validators with clear 400 responses instead of cast errors.

**2. Reviewing the test plan before approving it**
- Asked Code0: to plan Jest and Supertest tests with an in-memory MongoDB for the auth and expense workflows.
- What it produced: a plan with scripts, helpers, test files and an approach.
- What I found by reviewing it: the auth rate limiter (10 requests per 15 minutes) would make tests fail with 429 errors; dropping collections between tests would also drop the unique email index and make the duplicate-email test unreliable; the plan left out the monthly summary tests; tests must import only `app.js`; and test tokens should come from the project's own token utility.
- Outcome: I sent Code0 a revised list of requirements. The final suite skips rate limiting in the test environment, clears data with `deleteMany`, covers summary totals and ownership, and passes.

**3. Attempting to use the Test Writer agent (blocked)**
- Asked Code0: to run its Test Writer agent for the API tests, after switching provider.
- What happened: it stopped before making changes because its task controls were not available in that session. No files were modified.
- What I did: checked the working tree to confirm nothing had changed, tried restarting the session, and completed the test suite with the reviewed plan above.
- Outcome: a documented limitation of the tool in my setup, and a reminder to verify that nothing changed after a blocked run.

<!-- Add entries 4 and 5 here ONLY if you really did them, for example:
**4. Security review of the auth code** - which findings you accepted, rejected or deferred, and how you tested two-user isolation.
**5. Explaining the frontend auth flow** - AuthContext, axios interceptors and ProtectedRoute, and how you confirmed it in the browser's Network tab.
Delete this comment before submitting. -->

## Known Limitations

- Tokens are stored in `localStorage`, which is exposed to XSS. An httpOnly cookie would be safer.
- No refresh tokens or token revocation; a token is valid until it expires.
- No password reset or email verification.
- Categories are a fixed list, not user-defined.
- Rate limiting is in-memory, so it does not work across multiple server instances.
- The frontend has manual testing only; there are no automated UI tests.
- Single currency (INR).

## Future Improvements

- Custom categories and monthly budgets with over-budget warnings
- CSV export
- Charts over time
- Automated frontend tests

## Author

Samruddhi Raut
