// WebHook GET/POST Routes

import { Router } from 'express';
import { verifyWebhook, handleWebhook } from '../controllers/webhookController';
import { verifySign } from '../middleware/verifySign';

const router = Router();

router.get('/', verifyWebhook); //meta sends a GET request to this route to verify the webhook

router.post('/', verifySign, handleWebhook);  //meta sends a POST request to this route to handle the webhook

export default router;
