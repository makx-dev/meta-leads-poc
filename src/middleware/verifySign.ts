import { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';

export const verifySign = (req: Request, res: Response, next: NextFunction) => {
    const sign = req.headers['x-hub-signature-256'] as string;
    if (!sign || !req.rawBody) {
        console.error('Missing sign or raw body');
        return res.status(401).send('Unauthorized: Missing sign or raw body');
    }
    const appSecret = process.env.APP_SECRET;
    if (!appSecret) {
        console.error('Missing APP_SECRET');
        return res.status(500).send('Error: Missing APP_SECRET');
    }

    const expectedSign = 'sha256=' + crypto
        .createHmac('sha256', appSecret)
        .update(req.rawBody)
        .digest('hex');

    const signBuffer = Buffer.from(sign);
    const expectedSignBuffer = Buffer.from(expectedSign);

    if (
        signBuffer.length === expectedSignBuffer.length &&
        crypto.timingSafeEqual(signBuffer, expectedSignBuffer)
    ) {
        //Signature is valid, proceed to the controller
        next();
    } else {
        console.error('Invalid signature');
        return res.status(403).send('Invalid signature');
    }
};