import { Router } from "express";
import { createPart, addPartQuantity } from "../controllers/partController";

const router = Router();

router.post("/part", createPart);
router.post("/part/:partId", addPartQuantity);

export default router;
