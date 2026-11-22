import express, { Express } from 'express';
import cors from 'cors';
import routes from './routes';
import { errorMiddleware } from './shared/middlewares/error.middleware';
import { setupSwagger } from './config/swagger';
import { securityHeaders } from './shared/middlewares/security.middleware';

// Global BigInt serialization support for JSON responses (prevents "Do not know how to serialize a BigInt")
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

const app: Express = express();

// Security Headers (OWASP compliant)
app.use(securityHeaders);

// Standard middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger API Documentation (available at /api-docs)
setupSwagger(app);

// Register all API routes under /api
app.use('/api', routes);

// Global Error Handler
app.use(errorMiddleware);

export default app;

