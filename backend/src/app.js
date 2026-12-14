import express from "express"
import cookies from "cookie-parser"
import router from "./routes/auth.router.js";
import foodRouter from "./routes/food.router.js";
import dotenv from "dotenv"
import cors from'cors'
import foodPartnerRouter from "./routes/food-partner.router.js"
import notificationRouter from "./routes/notification.router.js"; // Register protected user and partner notification endpoints.
dotenv.config();




// Browsers allowed to call the API with cookies: local dev plus CLIENT_URL (comma-separated, e.g. your Vercel URL).
const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    ...(process.env.CLIENT_URL || "").split(",").map((url) => url.trim().replace(/\/+$/, "")).filter(Boolean)
];

const app = express();
app.set("trust proxy", 1); // Hosts like Render terminate HTTPS at a proxy; trust it so secure cookies work.
app.use(express.json());
app.use(cookies());
app.use(cors({
    origin : allowedOrigins,
    credentials : true
}))
// This is the default and can be omitted
   

app.get("/",(req,res)=>{
    res.send("hello world");
})



app.use("/api/auth",router);
app.use("/api/food",foodRouter)
app.use("/api/food-partner",foodPartnerRouter);
app.use("/api/notifications", notificationRouter); // Mount the in-app notifications API.



export default app;
