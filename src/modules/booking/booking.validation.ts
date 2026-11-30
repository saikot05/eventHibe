import { z } from "zod";

const createBookingSchema = z.object({
    event_id: z.number("event_id is required").int("Must be an integer").min(1, "Must be at least 1"),
    tickets_booked: z.number("tickets_booked is required").int("Must be an integer").min(1, "Must be at least 1"),
});

export const bookingValidation = { createBookingSchema };