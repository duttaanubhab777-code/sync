import mongoose from "mongoose";

// Cache MongoDB connection on global to reduce cold starts in Vercel serverless
let cached = globalThis.__syncVercelMongo;
if (!cached) {
    cached = globalThis.__syncVercelMongo = { conn: null, promise: null };
}

export const connectDb = async () => {
    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }
    if (!process.env.MONGODB_URI) {
        const err = new Error("MONGODB_URI is not configured");
        err.status = 503;
        throw err;
    }
    if (!cached.promise) {
        cached.promise = mongoose
            .connect(process.env.MONGODB_URI, {
                dbName: process.env.MONGODB_DB_NAME || "sync",
                bufferCommands: false,
                maxPoolSize: 5,
                serverSelectionTimeoutMS: 5000
            })
            .catch(err => {
                cached.promise = null;
                throw err;
            });
    }
    cached.conn = await cached.promise;
    return cached.conn;
};
