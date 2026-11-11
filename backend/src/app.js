import express from "express"
import cookies from "cookie-parser"
import router from "./routes/auth.router.js";
import foodRouter from "./routes/food.router.js";
import dotenv from "dotenv"
import cors from'cors'
import foodPartnerRouter from "./routes/food-partner.router.js"
import notificationRouter from "./routes/notification.router.js"; // Register protected user and partner notification endpoints.
dotenv.config();




const app = express();
app.use(express.json());
app.use(cookies());
app.use(cors({
    origin : ["http://localhost:5173", "http://127.0.0.1:5173"],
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
