// Logic to handle webhook

import { Request, Response } from 'express';


//helper function to fetch lead details(hydrate)
const hydrateLead = async (leadgenId: string, pageAccessToken: string) => {
    try {
        const fields = 'created_time,ad_id,form_id,field_data';
        const url = `https://graph.facebook.com/v27.0/${leadgenId}?fields=${fields}&access_token=${pageAccessToken}`;

        console.log(`Hydrating lead: ${leadgenId}`);

        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            console.error('Failed to hydrate lead:', data.error.message);
            return;
        }

        //Log the hydrated data (user info is inside field_data)
        console.log('LEAD HYDRATED SUCCESSFULLY');
        console.log('Lead ID:', data.id);
        console.log('Created At:', data.created_time);
        console.log('Form ID:', data.form_id);
        console.log('Field Data:', JSON.stringify(data.field_data, null, 2));
    }
    catch (error) {
        console.log('Error hydrating lead', error) //unable to make Graph API request
    }
}

export const handleLeadgen = async (req: Request, res: Response) => {
    const body = req.body;
    res.status(200).send('Event Received');

    try {
        if (body.object === 'page') {
            body.entry.forEach((entry: any) => {
                if (entry.changes && entry.changes[0].field === 'leadgen') {
                    const leadData = entry.changes[0].value;
                    const leadgenId = leadData.leadgen_id;

                    console.log(`Webhook received for Leadgen ID: ${leadgenId}`);

                    //Trigger the hydration function asynchronously
                    if (process.env.ACCESS_TOKEN) {
                        hydrateLead(leadgenId, process.env.ACCESS_TOKEN);
                    }
                    else {
                        console.error('ACCESS_TOKEN is missing from .env');
                    }
                }
            });
        }
    }
    catch (error) {
        console.log('Error handling leadgen', error)
    }
}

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
                    console.log(`Webhook received for Leadgen ID: ${leadgenId}`);
                    if (process.env.ACCESS_TOKEN) {
                        hydrateLead(leadgenId, process.env.ACCESS_TOKEN);
                    }
                    else {
                        console.error('ACCESS_TOKEN not found');
                    }
                }
            });
        }
    }
    catch (err) {
        console.log('Webhook error', err);
    }
};