import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    businessRequestSchema,
    createSenderSchema,
    updateSenderSchema
} from "../validators/business.validator.js";
import {
    getMyBusinessRequest,
    requestBusiness,
    cancelMyBusinessRequest
} from "../controllers/business.controller.js";
import {
    listMySenders,
    createMySender,
    updateMySender,
    revealMySenderKey,
    rotateMySenderKey,
    revokeMySender
} from "../controllers/businessSender.controller.js";

const router = Router();

router.use(verifyJWT);

// Business অ্যাকাউন্ট আবেদন ও অবস্থা
router.get("/request", getMyBusinessRequest);
router.post("/request", validate(businessRequestSchema), requestBusiness);
router.delete("/request", cancelMyBusinessRequest);

// Official Senders & API Keys (শুধু approved Business)
router.get("/senders", listMySenders);
router.post("/senders", validate(createSenderSchema), createMySender);
router.patch("/senders/:id", validate(updateSenderSchema), updateMySender);
router.get("/senders/:id/key", revealMySenderKey);
router.post("/senders/:id/rotate-key", rotateMySenderKey);
router.delete("/senders/:id", revokeMySender);

export default router;
