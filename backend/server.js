import app from "./src/app.js"
import connectDB from "./src/db/db.js"
import dotenv from"dotenv"
dotenv.config();

try {
    await connectDB();
    app.listen(3000, () => {
        console.log("server is running on port :3000");
    });
} catch {
    console.error("Backend did not start because MongoDB is unavailable.");
    process.exit(1);
}
