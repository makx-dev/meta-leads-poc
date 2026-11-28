// Custom ts types

import type { Request } from "express";

//capture raw body before express.json() modify it
declare global {
    namespace Express {
        interface Request {
            rawBody?: Buffer; // to attach the raw body of the request
        }
    }
}

export { }