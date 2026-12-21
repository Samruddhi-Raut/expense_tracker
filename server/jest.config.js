export default {
  testEnvironment: "node",
  transform: {},
  setupFiles: ["./tests/env.js"],
  setupFilesAfterEnv: ["./tests/setup.js"],
  testMatch: ["**/tests/**/*.test.js"],
  collectCoverageFrom: ["src/**/*.js", "!src/index.js", "!src/config/db.js"],
};
