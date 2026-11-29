import { Request, Response } from 'express';
import { getLeads } from '../store/leadStore';

export const fetchLeads = (req: Request, res: Response) => {
    try {
        const sinceId = req.query.since as string | undefined;
        const leads = getLeads(sinceId);
        res.status(200).json(leads);
    } catch (error) {
        console.error('Error fetching leads:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

