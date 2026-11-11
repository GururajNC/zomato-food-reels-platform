import mongoose from "mongoose"

function connectDB(){
    return mongoose.connect(process.env.MONGODB_URI)
        .then(() => {
            console.log("mongodb connected");
            return mongoose.connection;
        })
        .catch((error) => {
            console.error("MongoDB connection failed:", error.name, error.code ?? "");
            throw error;
        });
};

export default connectDB;
