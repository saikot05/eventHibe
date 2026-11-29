import type {Request, Response, NextFunction } from 'express';
import { eventService } from './event.service';
import sendResponse from '../../utils/sendResponse';
import { appError } from '../../utils/appError';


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

const getSingleEvent = async(req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id);

        if(!Number.isInteger(id) || id<=0){
            throw new appError(400, "Invalid event id");
        }

        const result = await eventService.getSingleEventFromDB(id);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: result,
        })
    } catch (error) {
        next(error)
    }
}

const updateEvent = async(req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id);

        if(!Number.isInteger(id) || id<=0){
            throw new appError(400, "Invalid event id");
        }

        const result = await eventService.updateEventIntoDB(id, req.user!.id, req.body ?? {});

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: result,
        })
    } catch (error) {
        next(error)
    }
}

const deleteEvent = async(req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id);

        if(!Number.isInteger(id) || id<=0){
            throw new appError(400, "Invalid event id");
        }

        await eventService.deleteEventFromDB(id, req.user!.id);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null,
        })
    } catch (error) {
        next(error)
    }
}

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};