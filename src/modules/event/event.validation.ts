import { z } from "zod";

const title = z.string("Title is required").trim().min(1, "Title is required");
const description = z.string("Description is required").trim().min(1, "Description is required");
const category = z.string("Category is required").trim().min(1, "Category is required");
const date = z.string("Date is required").refine((v) => !Number.isNaN(Date.parse(v)), "Valid date is required");
const location = z.string("Location is required").trim().min(1, "Location is required");
const totalSeats = z.number("total_seats must be a number").int("Must be an integer").min(1, "Must be at least 1");
const price = z.number("price must be a number").min(0, "Must be 0 or greater");

const createEventSchema = z.object({
    title,
    description,
    category,
    date,
    location,
    total_seats: totalSeats,
    price,
});

const updateEventSchema = z
    .object({
        title: title.optional(),
        description: description.optional(),
        category: category.optional(),
        date: date.optional(),
        location: location.optional(),
        total_seats: totalSeats.optional(),
        price: price.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field is required to update",
    });

export const eventValidation = { createEventSchema, updateEventSchema };