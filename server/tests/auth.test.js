import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/User.js";
import { registerUser } from "./helpers.js";

describe("Auth API", () => {
  describe("POST /api/auth/register", () => {
    it("registers a new user, returns 201 with token, and omits password", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Aarav Sharma",
        email: "aarav@example.com",
        password: "password123",
      });

      expect(res.status).toBe(201);
      expect(typeof res.body.token).toBe("string");
      expect(res.body.token.length).toBeGreaterThan(10);
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: "Aarav Sharma",
        email: "aarav@example.com",
      });
      expect(res.body.user.password).toBeUndefined();

      const dbUser = await User.findById(res.body.user.id);
      expect(dbUser).not.toBeNull();
      expect(dbUser.email).toBe("aarav@example.com");
    });

    it("returns 409 when registering with a duplicate email", async () => {
      await registerUser({ email: "dup@example.com" });

      const res = await request(app).post("/api/auth/register").send({
        name: "Another User",
        email: "dup@example.com",
        password: "password123",
      });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ message: "Email already registered" });
    });

    it("returns 400 with field errors for invalid email and short password", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Test User",
        email: "not-an-email",
        password: "short",
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Validation failed");
      expect(res.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "email" }),
          expect.objectContaining({ field: "password" }),
        ])
      );
    });
  });

  describe("POST /api/auth/login", () => {
    it("logs in an existing user with valid credentials", async () => {
      const { user, password } = await registerUser({ email: "login@example.com" });

      const res = await request(app).post("/api/auth/login").send({
        email: "login@example.com",
        password,
      });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe("string");
      expect(res.body.user).toEqual({
        id: user.id,
        name: user.name,
        email: user.email,
      });
    });

    it("returns the same 401 message for wrong password and unknown email", async () => {
      await registerUser({ email: "known@example.com", password: "password123" });

      const wrongPassRes = await request(app).post("/api/auth/login").send({
        email: "known@example.com",
        password: "wrongpassword",
      });

      const unknownEmailRes = await request(app).post("/api/auth/login").send({
        email: "unknown@example.com",
        password: "password123",
      });

      expect(wrongPassRes.status).toBe(401);
      expect(unknownEmailRes.status).toBe(401);
      expect(wrongPassRes.body.message).toBe("Invalid email or password");
      expect(unknownEmailRes.body.message).toBe(wrongPassRes.body.message);
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns current user with a valid token", async () => {
      const { token, user } = await registerUser();

      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app).get("/api/auth/me");

      expect(res.status).toBe(401);
      expect(res.body.message).toBe("Authentication token is missing");
    });

    it("returns 401 when a garbage token is provided", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer not.a.valid.jwt");

      expect(res.status).toBe(401);
      expect(res.body.message).toBe("Invalid authentication token");
    });
  });
});
