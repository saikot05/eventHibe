import type {Request, Response, NextFunction } from 'express';
import { eventService } from './event.service';
import sendResponse from '../../utils/sendResponse';


const createEvent = async(req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventService.createEventIntoDB(req.body, req.user!.id);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

const getAllEvents = async(req: Request, res: Response, next: NextFunction) => {
    try {
        const search = typeof req.query.search === "string" ? req.query.search : undefined;
        const result = await eventService.getAllEventsFromDB(search);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export const eventController = {
    createEvent,
    getAllEvents,
};