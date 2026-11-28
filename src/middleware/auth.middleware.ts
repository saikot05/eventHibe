import type { Request,Response, NextFunction} from "express";
import { appError } from "../utils/appError";
import { jwtHelpers } from "../utils/jwtHelpers";


const verifyToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if(!authHeader){
        throw new appError(401, "Access denied! Token not found");
    }

    const token = authHeader.replace("Bearer ", "");

    try {
        const decoded = jwtHelpers.verifyToken(token);
        req.user = {
            id: decoded.id,
            role: decoded.role
        };
    } catch (error) {
        throw new appError(401, "Invalid or expired token");
    }
    next();
}

const authorizedRoles = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if(!req.user || !roles.includes(req.user.role)){
            throw new appError(403, "Forbidden: You don't have access");
        }
        next();
    }
}

export const authMiddleware = {verifyToken, authorizedRoles}