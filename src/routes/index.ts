import { Router } from "express";

const router = Router();

// Health check route
router.get("/", (req, res) => {
  res.send("🚀 API is running...");
});

export default router;
