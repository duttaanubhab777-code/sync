import { Router } from "express";
import {
    getAppUpdates,
    notifyAppUpdate
} from "../controllers/appUpdate.controller.js";

const router = Router();
// Works without login: update popup can also be shown on the login page
router.get("/", getAppUpdates);
// Called only by GitHub Actions (requires secret)
router.post("/notify", notifyAppUpdate);
export default router;
