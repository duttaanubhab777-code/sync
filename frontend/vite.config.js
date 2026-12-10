import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In production (on Render), the same Express server serves frontend/dist alongside /api and /socket.io.
// In local development (npm run dev), Vite runs on port 5173 and proxies to the Node backend on port 5000 below.
export default defineConfig({
    plugins: [react()],
    publicDir: "../assets",
    build: {
        outDir: "dist",
        emptyOutDir: true,
        sourcemap: false
    },
    server: {
        port: 5173,
        proxy: {
            "/api": {
                target: process.env.VITE_BACKEND_PROXY || "http://localhost:5000",
                changeOrigin: true
            },
            "/health": {
                target: process.env.VITE_BACKEND_PROXY || "http://localhost:5000",
                changeOrigin: true
            },
            "/socket.io": {
                target: process.env.VITE_BACKEND_PROXY || "http://localhost:5000",
                ws: true,
                changeOrigin: true
            }
        }
    }
});
