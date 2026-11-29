import { Router } from 'express';
import { fetchLeads } from '../controllers/leadController';

const router = Router();

router.get('/', fetchLeads); // GET /leads

export default router;