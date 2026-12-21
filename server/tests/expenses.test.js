import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.js";
import Expense from "../src/models/Expense.js";
import { createExpense, registerUser } from "./helpers.js";

describe("Expenses API", () => {
  describe("Authentication guard", () => {
    it("returns 401 on every /api/expenses route without a token", async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();

      const responses = await Promise.all([
        request(app).post("/api/expenses").send({ title: "Tea", amount: 20, category: "Food" }),
        request(app).get("/api/expenses"),
        request(app).get("/api/expenses/summary"),
        request(app).get(`/api/expenses/${fakeId}`),
        request(app).put(`/api/expenses/${fakeId}`).send({ amount: 30 }),
        request(app).delete(`/api/expenses/${fakeId}`),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(401);
        expect(res.body).toEqual({ message: "Authentication token is missing" });
      }
    });
  });

  describe("POST /api/expenses", () => {
    it("creates a valid expense (201) and saves it in DB with the authenticated user", async () => {
      const { token, user } = await registerUser();

      const res = await request(app)
        .post("/api/expenses")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Metro pass",
          amount: 500.256,
          category: "Transport",
          note: "Monthly recharge",
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe("Metro pass");
      expect(res.body.amount).toBe(500.26);
      expect(res.body.user).toBe(user.id);

      const saved = await Expense.findById(res.body._id);
      expect(saved).not.toBeNull();
      expect(saved.user.toString()).toBe(user.id);
    });

    it("ignores a user field in the request body and uses req.user.id", async () => {
      const { token, user } = await registerUser();
      const spoofedUserId = new mongoose.Types.ObjectId().toString();

      const res = await request(app)
        .post("/api/expenses")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Lunch",
          amount: 180,
          category: "Food",
          user: spoofedUserId,
        });

      expect(res.status).toBe(201);
      expect(res.body.user).toBe(user.id);

      const saved = await Expense.findById(res.body._id);
      expect(saved.user.toString()).toBe(user.id);
    });

    it.each([
      ["negative amount", { title: "Coffee", amount: -10, category: "Food" }, "amount"],
      ["non-numeric amount", { title: "Coffee", amount: "abc", category: "Food" }, "amount"],
      ["whitespace-only title", { title: "   ", amount: 50, category: "Food" }, "title"],
      ["unknown category", { title: "Coffee", amount: 50, category: "Travel" }, "category"],
      [
        "future date",
        {
          title: "Coffee",
          amount: 50,
          category: "Food",
          date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        },
        "date",
      ],
    ])("returns 400 for %s", async (_label, payload, expectedField) => {
      const { token } = await registerUser();

      const res = await request(app)
        .post("/api/expenses")
        .set("Authorization", `Bearer ${token}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Validation failed");
      expect(res.body.errors).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: expectedField })])
      );
    });
  });

  describe("GET /api/expenses", () => {
    it("supports pagination, category filter, search, and sort", async () => {
      const { token } = await registerUser();

      await createExpense(token, {
        title: "Morning Chai",
        amount: 30,
        category: "Food",
        date: "2026-12-01T10:00:00.000Z",
      });
      await createExpense(token, {
        title: "Dinner Thali",
        amount: 250,
        category: "Food",
        note: "Includes chai",
        date: "2026-12-02T10:00:00.000Z",
      });
      await createExpense(token, {
        title: "Evening Chai",
        amount: 120,
        category: "Food",
        date: "2026-12-03T10:00:00.000Z",
      });
      await createExpense(token, {
        title: "Cab to office",
        amount: 300,
        category: "Transport",
        date: "2026-12-04T10:00:00.000Z",
      });

      const res = await request(app)
        .get("/api/expenses")
        .query({ category: "Food", search: "chai", sort: "amount_desc", page: 1, limit: 2 })
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(2);
      expect(res.body.total).toBe(3);
      expect(res.body.totalPages).toBe(2);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data.map((e) => e.amount)).toEqual([250, 120]);

      const page2Res = await request(app)
        .get("/api/expenses")
        .query({ category: "Food", search: "chai", sort: "amount_desc", page: 2, limit: 2 })
        .set("Authorization", `Bearer ${token}`);

      expect(page2Res.status).toBe(200);
      expect(page2Res.body.data).toHaveLength(1);
      expect(page2Res.body.data[0].amount).toBe(30);
    });
  });

  describe("GET / PUT / DELETE /api/expenses/:id", () => {
    it("gets, updates, and deletes an expense", async () => {
      const { token } = await registerUser();
      const { expense } = await createExpense(token, {
        title: "Internet bill",
        amount: 999,
        category: "Bills",
      });

      const getRes = await request(app)
        .get(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${token}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.title).toBe("Internet bill");

      const putRes = await request(app)
        .put(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 1099 });
      expect(putRes.status).toBe(200);
      expect(putRes.body.amount).toBe(1099);
      expect(putRes.body.title).toBe("Internet bill");

      const delRes = await request(app)
        .delete(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${token}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body.id).toBe(expense._id);

      const inDb = await Expense.findById(expense._id);
      expect(inDb).toBeNull();
    });

    it("returns 400 for an invalid id", async () => {
      const { token } = await registerUser();

      const res = await request(app)
        .get("/api/expenses/not-a-valid-id")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Validation failed");
      expect(res.body.errors).toEqual([{ field: "id", message: "Invalid expense id" }]);
    });

    it("returns 404 for a valid but non-existent id", async () => {
      const { token } = await registerUser();
      const missingId = new mongoose.Types.ObjectId().toString();

      const res = await request(app)
        .get(`/api/expenses/${missingId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: "Expense not found" });
    });
  });

  describe("Ownership isolation", () => {
    it("returns 404 when user B tries to get, update, or delete user A's expense", async () => {
      const userA = await registerUser();
      const userB = await registerUser();
      const { expense } = await createExpense(userA.token, {
        title: "Private Rent",
        amount: 15000,
        category: "Rent",
      });

      const getRes = await request(app)
        .get(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${userB.token}`);
      expect(getRes.status).toBe(404);
      expect(getRes.body).toEqual({ message: "Expense not found" });

      const putRes = await request(app)
        .put(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${userB.token}`)
        .send({ amount: 1 });
      expect(putRes.status).toBe(404);
      expect(putRes.body).toEqual({ message: "Expense not found" });

      const delRes = await request(app)
        .delete(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${userB.token}`);
      expect(delRes.status).toBe(404);
      expect(delRes.body).toEqual({ message: "Expense not found" });

      const unchanged = await Expense.findById(expense._id);
      expect(unchanged).not.toBeNull();
      expect(unchanged.amount).toBe(15000);
      expect(unchanged.title).toBe("Private Rent");
    });
  });

  describe("GET /api/expenses/summary", () => {
    it("aggregates monthly totals by category for the logged-in user only", async () => {
      const userA = await registerUser();
      const userB = await registerUser();

      await createExpense(userA.token, {
        title: "Groceries",
        amount: 1200.5,
        category: "Food",
        date: "2026-12-05T10:00:00.000Z",
      });
      await createExpense(userA.token, {
        title: "Snacks",
        amount: 300,
        category: "Food",
        date: "2026-12-10T10:00:00.000Z",
      });
      await createExpense(userA.token, {
        title: "Electricity",
        amount: 2100,
        category: "Bills",
        date: "2026-12-12T10:00:00.000Z",
      });
      // Different month (excluded)
      await createExpense(userA.token, {
        title: "November Rent",
        amount: 18000,
        category: "Rent",
        date: "2026-11-15T10:00:00.000Z",
      });
      // Different user (excluded)
      await createExpense(userB.token, {
        title: "User B Food",
        amount: 5000,
        category: "Food",
        date: "2026-12-15T10:00:00.000Z",
      });

      const res = await request(app)
        .get("/api/expenses/summary")
        .query({ month: "2026-12" })
        .set("Authorization", `Bearer ${userA.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        month: "2026-12",
        total: 3600.5,
        count: 3,
        byCategory: [
          { category: "Bills", total: 2100, count: 1 },
          { category: "Food", total: 1500.5, count: 2 },
        ],
      });
    });
  });
});
