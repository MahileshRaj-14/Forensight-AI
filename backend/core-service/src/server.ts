import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load .env from root
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app: Express = express();
const port = 4000;

import emailRoutes from './routes/emailRoutes';
import mailRoutes from './routes/mailRoutes';
import { startAllActiveWorkers, stopAllWorkers } from './services/imapWorker';

app.use(cors());
app.use(express.json());

app.use('/api/emails', emailRoutes);
app.use('/api/mail', mailRoutes);

app.get('/', (req: Request, res: Response) => {
    res.json({ status: 'Core Service Operational', monitoring: 'IMAP worker active' });
});

const server = app.listen(port, async () => {
    console.log(`[server]: Core Service running at http://localhost:${port}`);
    // Auto-start IMAP workers for all active connections
    await startAllActiveWorkers();
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('[server]: Shutting down gracefully...');
    stopAllWorkers();
    server.close(() => process.exit(0));
});

process.on('SIGTERM', () => {
    stopAllWorkers();
    server.close(() => process.exit(0));
});
