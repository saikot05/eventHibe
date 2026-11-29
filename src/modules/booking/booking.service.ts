import { pool } from "../../db";
import { appError } from "../../utils/appError";
import type { ICreateBooking } from "./booking.interface";

const createBookingIntoDB = async (userId: number, payload: ICreateBooking) => {
    const { event_id, tickets_booked } = payload;

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query(`
            SELECT * FROM events WHERE id = $1 FOR UPDATE
            `,
            [event_id]
        );
        const event = eventResult.rows[0];

        if(!event) {
            throw new appError(404, "Event not found");
        }

        if(event.organizer_id === userId) {
            throw new appError(403, "Organizers cannot book tickets for their own events");
        }

        if(new Date(event.date) <= new Date()) {
            throw new appError(400, "Event has already passed");
        }

        if(event.available_seats < tickets_booked) {
            throw new appError(400, "Insufficient available seats for this event");
        }

        const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);

        await client.query(`
            UPDATE events
            SET available_seats = available_seats - $1, updated_at = NOW()
            WHERE id = $2
            `,
            [tickets_booked, event_id]
        );

        const bookingResult = await client.query(`
            INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
            VALUES ($1, $2, $3, $4)
            RETURNING *
            `,
            [event_id, userId, tickets_booked, totalPrice]
        );

        await client.query("COMMIT");
        return bookingResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const bookingService = {
    createBookingIntoDB,
};