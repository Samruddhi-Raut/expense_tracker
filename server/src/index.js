import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { assertJwtSecret } from "./utils/token.js";

assertJwtSecret();

const PORT = process.env.PORT || 5000;

await connectDB();

app.listen(PORT, () => {
  console.log(`Kharcha server listening on port ${PORT}`);
});
