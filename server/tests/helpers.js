import request from "supertest";
import app from "../src/app.js";

let userCounter = 0;

export async function registerUser(overrides = {}) {
  userCounter += 1;
  const payload = {
    name: `Test User ${userCounter}`,
    email: `user${userCounter}@example.com`,
    password: "password123",
    ...overrides,
  };

  const res = await request(app).post("/api/auth/register").send(payload);
  return {
    token: res.body.token,
    user: res.body.user,
    res,
    password: payload.password,
  };
}

export async function createExpense(token, overrides = {}) {
  const payload = {
    title: "Test Expense",
    amount: 100,
    category: "Food",
    date: new Date().toISOString(),
    ...overrides,
  };

  const res = await request(app)
    .post("/api/expenses")
    .set("Authorization", `Bearer ${token}`)
    .send(payload);

  return {
    expense: res.body,
    res,
  };
}
