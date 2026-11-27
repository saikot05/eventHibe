import bcrypt from "bcrypt";
import { pool } from "../../db";


const signupUserIntoDB = async(payload: {name:string; email: string; password: string; role?: "attendee" | "organizer"}) =>{
    const {name,email,password,role} = payload;
    const user = await pool.query(`
        SELECT id FROM users WHERE email = $1
        `,
        [email]
    )
    const len = user.rows.length;
    if(len > 0){
        throw new Error("Email already registered");
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, email, role, created_at, updated_at
        `,
        [name, email, hashedPassword, role]
    )
    return result.rows[0]
}


export const authService = {
    signupUserIntoDB,
}