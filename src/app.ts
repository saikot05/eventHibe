import express from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route";
import globalErrorHandler from "./middleware/globalErrorHandler";

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

app.use("/api/v1/auth", authRoute);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running"
  })
});
app.use(globalErrorHandler);

export default app;
