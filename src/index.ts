//Application entry point(starts server)

import express, { Application, Request, Response } from 'express';
import dotenv from 'dotenv';
import webhookRoutes from './routes/webhookRoutes';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;


app.use(express.json());
// Basic middleware
app.use("/webhook", webhookRoutes); // tell express to use the webhook routes for /webhook

app.get('/', (req: Request, res: Response) => {
    res.send('Server is running');
});

app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});
