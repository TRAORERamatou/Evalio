// eslint-disable @typescript-eslint/no-explicit-any
import express, { Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Evalio API',
      version: '1.0.0',
      description: 'API for Evalio Android assessment application',
    },
    servers: [
      {
        url: 'http://localhost:3000/api/v1',
        description: 'Development server',
      },
    ],
    tags: [
      { name: 'Attempts', description: 'Attempt management endpoints' },
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Quizzes', description: 'Quiz management endpoints' },
      { name: 'Courses', description: 'Course management endpoints' },
      { name: 'Admin', description: 'Admin endpoints' },
      { name: 'Super', description: 'Super admin endpoints' },
    ],
    components: {
      schemas: {},
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/api.routes.ts'],
};

const specs = swaggerJsdoc(options);

export const swaggerDocs = (app: express.Application) => {
  // Serve Swagger UI at /api-docs
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

  // Serve OpenAPI spec at /api-spec
  app.get('/api-spec', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
};
