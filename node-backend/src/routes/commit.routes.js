import { Router } from "express";
import { announceCommitMessages } from "../controllers/commitAnnounce.controller.js";

const router = Router();
// Called only by GitHub Actions: each commit message is announced via Sync DM + official group
router.post("/announce", announceCommitMessages);
export default router;
