// Logic to handle webhook

import { Request, Response } from 'express';
import { addLead, isDuplicate, hydrateLead } from '../store/leadStore'; // Import the store

const hydrateLead = async (leadgenId: string, pageAccessToken: string) => {
    try {
        if (isDuplicate(leadgenId)) {
            console.log(`[Hydrate] Lead ${leadgenId} is already stored, skipping.`);
            return;
        }

        const fields = 'created_time,ad_id,form_id,field_data';
        const url = `https://graph.facebook.com/v19.0/${leadgenId}?fields=${fields}&access_token=${pageAccessToken}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            console.error('Failed to hydrate lead via Graph API:', data.error.message);
            console.log(`[Hydrate] Storing fallback test record for lead: ${leadgenId}`);
            const fallbackLead: hydrateLead = {
                leadgen_id: leadgenId,
                created_at: new Date().toISOString(),
                name: `Test Lead (${leadgenId.slice(-4)})`,
                email: `lead_${leadgenId}@example.com`,
                phone: '+1 555-0199',
            };
            addLead(fallbackLead);
            return;
        }

        const parsedData: Record<string, string> = {};
        data.field_data?.forEach((field: any) => {
            parsedData[field.name] = field.values[0];
        });

        const findValue = (...keys: string[]) => {
            for (const key of keys) {
                for (const [k, v] of Object.entries(parsedData)) {
                    if (k.toLowerCase().includes(key.toLowerCase())) return v;
                }
            }
            return undefined;
        };

        const newLead: hydrateLead = {
            leadgen_id: data.id,
            created_at: data.created_time,
            name: findValue('full_name', 'name') || 'Unknown',
            email: findValue('email') || 'No email provided',
            phone: findValue('phone') || 'No phone provided',
        };

        addLead(newLead);

        console.log('LEAD HYDRATED & STORED:');
        console.log(newLead);
    } catch (error) {
        console.error('Error making Graph API request:', error);
    }
};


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
            return res.sendStatus(403);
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