import { pool } from "../../db";
import { appError } from "../../utils/appError";
import type { ICreateEvent, IUpdateEvent } from "./event.interface";


const createEventIntoDB = async(payload: ICreateEvent, organizerId:number) => {
    const {title, description, category, date, location, total_seats, price } = payload;

    const result = await pool.query(`
        INSERT INTO events 
        (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING *
        `,
        [title, description, category, date, location, total_seats, price, organizerId]
    );
    return result.rows[0];
}

const getAllEventsFromDB = async(search?: string) => {
    if(search) {
        const result = await pool.query(`
            SELECT * FROM events 
            WHERE title ILIKE $1 OR description ILIKE $1
            ORDER BY created_at DESC
            `,
            [`%${search}%`]
        );
        return result.rows;
    }

    const result = await pool.query(`
        SELECT * FROM events ORDER BY created_at DESC
        `
    )
    return result.rows;
}

const getSingleEventFromDB = async(id: number) => {
    const eventResult = await pool.query(`
        SELECT * FROM events WHERE id = $1
        `,
        [id]
    )
    const event = eventResult.rows[0];

    if(!event){
        throw new appError(404, "Event not found");
    }

    const organizerResult = await pool.query(`
        SELECT id, name, email FROM users WHERE id = $1
        `,
        [event.organizer_id]
    );

    return {...event, organizer: organizerResult.rows[0] }
}

const updateEventIntoDB = async(id: number, userId: number, payload: IUpdateEvent) => {
    const eventResult = await pool.query(`
        SELECT * FROM events WHERE id = $1
        `,
        [id]
    );
    const event = eventResult.rows[0];

    if(!event){
        throw new appError(404, "Event not found");
    }

    if(event.organizer_id !== userId){
        throw new appError(403, "Forbidden: You can only update your own events");
    }

    const updatableFields = ["title", "description", "category", "date", "location", "total_seats", "price"] as const;
    const fields: string[] = [];
    const values: unknown[] = [];

    for(const val of updatableFields){
        if(payload[val] !== undefined){
            values.push(payload[val]);
            fields.push(`${val} = $${values.length}`)
        }
    }

    if(fields.length === 0){
        throw new appError(400, "At least one field is required to update")
    }

    if(payload.total_seats !== undefined){
        const soldResult = await pool.query(`
            SELECT COALESCE(SUM(tickets_booked), 0) AS sold
            FROM bookings
            WHERE event_id = $1 AND status = 'confirmed'
            `,
            [id]
        )
        const sold = Number(soldResult.rows[0].sold);
        const newAvailable = payload.total_seats - sold;

        if(newAvailable < 0){
            throw new appError(400, "total_seats cannot be less than tickets already sold")
        }

        values.push(newAvailable);
        fields.push(`available_seats = $${values.length}`);
    }

    values.push(id);
    const result = await pool.query(`
        UPDATE events
        SET ${fields.join(", ")}, updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
        `,
        values
    )
    return result.rows[0];
}

const deleteEventFromDB = async (id: number, userId: number) => {
    const eventResult = await pool.query(`
        SELECT * FROM events WHERE id = $1
        `,
        [id]
    );
    const event = eventResult.rows[0];

    if (!event) {
        throw new appError(404, "Event not found");
    }

    if (event.organizer_id !== userId) {
        throw new appError(403, "Forbidden: You can only delete your own events");
    }

    const bookingResult = await pool.query(`
        SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1
        `,
        [id]
    );

    if (bookingResult.rows.length > 0) {
        throw new appError(400, "Cannot delete an event that has confirmed bookings");
    }

    await pool.query(`
        DELETE FROM events WHERE id = $1
        `, 
        [id]
    );
};

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB,
}