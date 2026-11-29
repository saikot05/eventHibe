import type { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { appError } from "../utils/appError";


const validateRequest = (schema: ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body ?? {});

        if(!result.success){
            const errors = result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message
            }))
            throw new appError(400, "Validation Error", errors)
        }

        req.body = result.data;
        next();
    }
}

export default validateRequest;