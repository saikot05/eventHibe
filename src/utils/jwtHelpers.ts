import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";

import config from "../config";


const generateToken = (payload: JwtPayload) =>{
    return jwt.sign(payload, config.jwt_secret as string, {
        expiresIn: config.jwt_expires_in,
    } as SignOptions);
}

const verifyToken = (token: string) => {
    return jwt.verify(token, config.jwt_secret) as JwtPayload;
}

export const jwtHelpers = {
    generateToken,
    verifyToken
}