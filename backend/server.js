import app from "./src/app.js"
import connectDB from "./src/db/db.js"
import dotenv from"dotenv"
dotenv.config();

try {
    await connectDB();
    const port = process.env.PORT || 3000; // Hosting platforms assign the port through PORT.
    app.listen(port, () => {
        console.log(`server is running on port :${port}`);
    });
} catch {
    console.error("Backend did not start because MongoDB is unavailable.");
    process.exit(1);
}
