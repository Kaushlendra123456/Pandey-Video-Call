import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import mongoose from "mongoose";
import cors from "cors";
import { connectToSocket } from "./controllers/socketManager.js";
import userRoutes from "./routes/users.routes.js";

const app = express();
const server = createServer(app);
connectToSocket(server);

app.use(cors());
app.use(express.json({ limit: "40kb" }));
app.use("/api/v1/users", userRoutes);

const PORT = process.env.PORT || 8000;

mongoose.connect(process.env.MONGO_URI)
    .then(() => server.listen(PORT, () => console.log("LISTENING ON PORT", PORT)))
    .catch((e) => {
        console.error("DB Error:", e.message);
        process.exit(1);
    });