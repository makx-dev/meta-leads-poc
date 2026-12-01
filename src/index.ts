//Application entry point(starts server)

import express, { Application, Request, Response } from 'express';
import dotenv from 'dotenv';
import webhookRoutes from './routes/webhookRoutes';
import leadRoutes from './routes/leadRoutes';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;

app.use(
    express.json({
        verify: (req: Request, res, buf) => {
            req.rawBody = buf;
        }
    })
);

// Routes
app.use("/webhook", webhookRoutes);
app.use("/leads", leadRoutes);

app.get('/', (req: Request, res: Response) => {
    res.send('Server is running');
});

app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});
