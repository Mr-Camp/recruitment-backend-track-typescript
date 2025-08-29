import 'dotenv/config';
import express from 'express';
import userRoutes from './routes/userRoutes';
import taxProfileRoutes from './routes/taxProfileRoutes';
import invoiceRoutes from './routes/invoiceRoutes';
import authRoutes from './routes/authRoutes';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { swaggerOptions } from './swagger';
import pinoHttp from 'pino-http';
import { logger } from './logger';

const app = express();
app.use(pinoHttp({ logger }));
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/tax-profiles', taxProfileRoutes);
app.use('/invoices', invoiceRoutes);

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;