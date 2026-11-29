import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";


const router = Router();

router.post(
    "/",
    authMiddleware.verifyToken,
    bookingController.createBooking
)
router.get(
    "/",
    authMiddleware.verifyToken,
    bookingController.getMyBookings
)

export const bookingRouter = router;