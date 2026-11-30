import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import validateRequest from "../../middleware/validateRequest";
import { eventValidation } from './event.validation';


const router = Router();

router.post(
    "/",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    validateRequest(eventValidation.createEventSchema),
    eventController.createEvent
);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.patch(
    "/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    validateRequest(eventValidation.updateEventSchema),
    eventController.updateEvent
);
router.delete(
    "/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    eventController.deleteEvent
)
export const eventRouter = router;