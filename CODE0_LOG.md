# Code0 Usage Log

Project: Kharcha (MERN expense tracker)
Tool: Code0 VS Code extension (`frigga.code0`)

This log records how I used Code0 while building the project: what I asked, what it produced, what I checked myself, and what I accepted or rejected. I treated its output as input to review, not as an answer to paste in.

## Summary

| # | Date | Task | Code0 feature | Outcome |
|---|---|---|---|---|
| 1 | 20 Dec 2026 | Review expense validation and error handling | Chat, review prompt | Fixed 2 real gaps, rejected 3 findings |
| 2 | 20 Dec 2026 | Review the test plan before approving it | Chat, planning | Caught 4 problems in the plan and sent a revised brief |
| 3 | 21 Dec 2026 | Run the Test Writer agent | Test Writer agent | Blocked by the tool; nothing changed; completed the tests another way |

---

## Entry 1: Reviewing expense validation and error handling

**Date:** 20 Dec 2026
**Step:** Expense model and CRUD API
**Feature used:** Chat (free OpenRouter model) <confirm>

**Prompt (summary):** Review the expense validation and error handling. Which invalid inputs could still get through or crash the server?

**What Code0 produced:** A ranked list of six gaps:

| Finding | Its rating |
|---|---|
| `user` not required or validated | High |
| Whitespace-only title gives a misleading error | Medium |
| `amount` sent as a string could cause a Mongoose CastError | Medium |
| Empty `note` is accepted | Low |
| Missing `Content-Type` header gives confusing errors | Low |
| Race condition because there is no unique index | Low |

**What I verified myself:** I did not accept the list as written. I sent these requests in Postman and recorded the status code and message for each:

1. Title of only spaces
2. Amount `"abc"`
3. Amount `"250"` (numeric string)
4. A POST with no `Content-Type` header

**Accepted:**
- Trim the title before validating, so a whitespace-only title returns "title is required".
- Make a non-numeric amount return a clear 400 field error and never a 500.

**Rejected or deferred:**
- `user` not required: this was intentional at that stage. Authentication was the next step, where `user` becomes required and is set from the token.
- Race condition: the `Expense` model has no unique field, so there is nothing to race on. It could matter for `User.email`, which I handle with duplicate-key (E11000) handling in the error middleware.
- Empty `note`: it is an optional field, so an empty value is valid.
- Code0 also speculated that the app might use session-based auth elsewhere. That was a guess, because no auth existed yet, so I ignored it.

**Outcome:** Stricter title and amount validation with clean 400 responses, and a clearer picture of which review findings were real and which were noise.

---

## Entry 2: Reviewing the test plan before approving it

**Date:** 20 Dec 2026
**Step:** Automated tests
**Feature used:** Chat, planning mode (free OpenRouter model) <confirm>

**Prompt (summary):** Plan Jest and Supertest tests, using an in-memory MongoDB, for the auth and expense workflows.

**What Code0 produced:** A plan that added `test` and `test:coverage` scripts, a helpers file, `auth.test.js` and `expenses.test.js`, set `JWT_SECRET` and `NODE_ENV` in the test setup, tested `app.js` directly with Supertest, and cleared collections between tests. It said no application code needed to change.

**What I found by reading the plan critically:**

| Problem | Why it matters |
|---|---|
| The auth rate limiter allows 10 requests per 15 minutes | A full auth test file would exceed it and fail with 429 errors, so one small app change was needed (skip the limiter in the test environment) |
| It planned to drop collections between tests | Dropping a collection also drops its indexes, including the unique index on `User.email`, which makes the duplicate-email test unreliable. `deleteMany({})` is safer |
| The monthly summary tests were missing | The summary aggregation matches on a user ObjectId, which is an easy place for bugs, so it needed tests for totals, user isolation and excluding other months |
| Unclear whether tests would load `index.js` | Tests must import only `app.js`; loading `index.js` would connect to the real database |

I also asked for test users to be created through the real register endpoint or the model, and for tokens to be signed with the project's own token utility, so the test token always matches what the auth middleware expects. `JWT_SECRET` also had to be set in Jest `setupFiles`, before `app.js` is first imported.

**What I did:** Sent Code0 a revised, numbered list of requirements instead of approving the plan as written.

**Outcome:** The final suite skips rate limiting in the test environment, clears data with `deleteMany`, covers summary totals and ownership, and all tests pass. I also broke the code on purpose in a few places (for example, removing the user filter from a query) and confirmed that a test failed each time.

---

## Entry 3: Attempting the Test Writer agent (blocked)

**Date:** 21 Dec 2026
**Step:** Automated tests
**Feature used:** Test Writer agent, using the GitHub Copilot CLI provider after the free chat limit ran out

**Prompt (summary):** Use the Test Writer agent to write the server tests from the revised plan.

**What happened:** Code0 stopped before starting. It reported that the task-start and task-complete controls it needs for its task-by-task workflow were not available in that chat. It made no changes, and said the working tree had no `server/tests` folder and no test scripts or test dependencies.

**What I verified:** I checked the project to confirm nothing had been modified. I then followed the suggested workarounds (a fresh session, running the plan from the Tasks view, Normal mode) and finished the test suite using the reviewed plan from Entry 2.

**Outcome:** A documented limitation of the tool in my setup. The useful lesson was to always check that a blocked or failed agent run really did leave the repository unchanged.

---

## What I learned about using Code0

- It is most useful for reviewing and explaining code. Its findings need to be sorted into real, not applicable and speculative.
- Reading its plan before approving it caught several problems, such as the rate limiter and the dropped-index issue, that would have caused confusing test failures later.
- I checked every claim by running the code, sending requests or breaking things on purpose, and I record both the accepted and the rejected findings.
- A free-tier request limit and a provider switch can interrupt a session, so I saved my requirements as a written brief that could be reused.

<!-- Add Entry 4 and Entry 5 ONLY if you really did them (for example the Security Reviewer on the auth code, or the explanation of the frontend auth flow). Use the same format: prompt, what it produced, what I verified, accepted, rejected, outcome. Then update the Summary table and delete this comment. -->
