import bcrypt from "bcrypt";
import { pool } from "../../db";
import type { IUser } from "./auth.interface";
import { appError } from "../../utils/appError";
import { jwtHelpers } from "../../utils/jwtHelpers";



const signupUserIntoDB = async(payload: IUser) =>{
    const {name,email,password,role} = payload;
    const user = await pool.query(`
        SELECT id FROM users WHERE email = $1
        `,
        [email]
    )
    const len = user.rows.length;
    if(len > 0){
        throw new appError(409,"Email already registered");
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, email, role, created_at, updated_at
        `,
        [name, email, hashedPassword, role ?? "attendee"]
    )
    return result.rows[0]
}

const loginUserFromDB = async(payload: {email: string, password: string}) => {
    const {email,password} = payload;
    const result = await pool.query(`
        SELECT * FROM users WHERE email = $1
        `,
        [email]
    )
    const user = result.rows[0];
    
    if(!user || !(await bcrypt.compare(password, user.password))){
        throw new appError(401, "Invalid email or password");
    }
    
    const token = jwtHelpers.generateToken({
        id: user.id,
        role: user.role,
    });

    const userData = {
        id: user.id,
        name: user.name,
        email:user.email,
        role: user.role
    }

    return {token, user: userData};
    
}

export const authService = {
    signupUserIntoDB,
    loginUserFromDB,
}