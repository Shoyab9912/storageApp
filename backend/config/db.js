import { env } from "./env.js";
import mongoose from 'mongoose'



async function connect() {
    try {
     const connectionDB = await mongoose.connect(env.MONGO_URI)
     console.log("connection successfull",connectionDB.connection.host)
    } catch(err) {
        console.error("mongoose connection failed",err.message)
        process.exit(1)
    }
}


export default connect;