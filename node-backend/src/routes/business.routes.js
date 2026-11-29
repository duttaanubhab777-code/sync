import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import { businessRequestSchema } from "../validators/business.validator.js";
import {
    getMyBusinessRequest,
    requestBusiness,
    cancelMyBusinessRequest
} from "../controllers/business.controller.js";

const router = Router();

router.use(verifyJWT);

router.get("/request", getMyBusinessRequest);
router.post("/request", validate(businessRequestSchema), requestBusiness);
router.delete("/request", cancelMyBusinessRequest);

export default router;
