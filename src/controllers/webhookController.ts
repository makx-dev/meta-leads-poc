// Logic to handle webhook

import { Request, Response } from 'express';

export const verifyWebhook = (req: Request, res: Response) => {
    // to verify parameters sent by Meta
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    // check if token and mode are present in request
    if (mode && token) {
        if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
            console.log('Webhook verified');
            return res.status(200).send(challenge);
        }
        else {
            console.log('Verification failed')
            res.sendStatus(403);
        }
    }
    return res.sendStatus(400); //if mode/token is not present
};

export const handleWebhook = (req: Request, res: Response) => {
    const body = req.body; //extract body sent by meta
    res.status(200).send('Event Received'); // send received to avoid meta retyring
    try {
        if (body.object === 'page') {
            body.entry.forEach((entry: any) => {
                if (entry.changes && entry.changes[0].field == 'leadgen') {
                    const leadData = entry.changes[0].value;
                    const leadgenId = leadData.leadgen_id;
                    const pageId = leadData.page_id;
                    const formId = leadData.form_id;
                    console.log('Leadgen event received');
                    console.log(`Leadgen ID: ${leadgenId}`);
                    console.log(`Page ID: ${pageId}`);
                    console.log(`Form ID: ${formId}`);
                    console.log('\n');
                }
            });
        }
    }
    catch (err) {
        console.log('Webhook error', err);

    }
};