import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";


const router = Router();

router.post(
    "/",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    eventController.createEvent
);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.patch(
    "/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    eventController.updateEvent
);
export const eventRouter = router;