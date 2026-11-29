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

const getMyBookingsFromDB = async (userId: number) => {
    const result = await pool.query(`
        SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at, e.id AS event_id, e.title, e.date, e.location
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC
        `,
        [userId]
    );

    return result.rows.map((row) => ({
        id: row.id,
        event: {
            id: row.event_id,
            title: row.title,
            date: row.date,
            location: row.location,
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
    }));
};

const cancelBookingIntoDB = async (bookingId: number, userId: number) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const bookingResult = await client.query(`
            SELECT * FROM bookings WHERE id = $1 FOR UPDATE
            `,
            [bookingId]
        );
        const booking = bookingResult.rows[0];

        if(!booking) {
            throw new appError(404, "Booking not found");
        }

        if(booking.attendee_id !== userId) {
            throw new appError(403, "Forbidden: You can only cancel your own bookings");
        }

        if(booking.status === "cancelled") {
            throw new appError(409, "Booking is already cancelled");
        }

        const eventResult = await client.query(`
            SELECT * FROM events WHERE id = $1 FOR UPDATE
            `,
            [booking.event_id]
        );
        const event = eventResult.rows[0];

        if(new Date(event.date) <= new Date()) {
            throw new appError(400, "Cannot cancel a booking after the event has started");
        }

        await client.query(`
            UPDATE events
            SET available_seats = available_seats + $1, updated_at = NOW()
            WHERE id = $2
            `,
            [booking.tickets_booked, booking.event_id]
        );

        const updatedResult = await client.query(`
            UPDATE bookings
            SET status = 'cancelled', updated_at = NOW()
            WHERE id = $1
            RETURNING *
            `,
            [bookingId]
        );

        await client.query("COMMIT");
        return updatedResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const bookingService = {
    createBookingIntoDB,
    getMyBookingsFromDB,
    cancelBookingIntoDB
};