import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";
import validateRequest from "../../middleware/validateRequest";
import { bookingValidation } from "./booking.validation";


const router = Router();

router.post(
    "/",
    authMiddleware.verifyToken,
    validateRequest(bookingValidation.createBookingSchema),
    bookingController.createBooking
)

router.get(
    "/",
    authMiddleware.verifyToken,
    bookingController.getMyBookings
)

router.patch(
    "/:id/cancel",
    authMiddleware.verifyToken,
    bookingController.cancelBooking
)

export const bookingRouter = router;