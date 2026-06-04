import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

/**
 * Configures and initializes Swagger documentation for the API
 * @param app - Express application instance
 * @param baseUrl - Optional base URL for the API server and docs
 */
export function setupSwagger(app: Express, baseUrl: string = 'http://localhost:3001'): void {
  // Swagger definition
  const swaggerOptions: swaggerJsdoc.Options = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'Restful API',
        version: '1.7.0',
        description: 'Restful API'
      },
      servers: [
        {
          url: baseUrl,
          description: 'API server'
        }
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'To login a user, enter `token-<userid>` e.g. token-prefect'
          }
        },
        schemas: {
          Error: {
            type: 'object',
            properties: {
              error: { type: 'string', description: 'Human readable error message' },
              code: { type: 'integer', description: 'Optional numeric error code' },
              details: { type: 'object', description: 'Optional additional error details' }
            },
            required: ['error']
          },
          User: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              role: { type: 'string', description: 'Role identifier (e.g. PREFECT, CENTURION, LEGIONARY)' },
              centuryId: { type: 'string', nullable: true },
              contuberniumId: { type: 'string', nullable: true }
            }
          },
          Assignment: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              date: { type: 'string', format: 'date', description: 'Assignment date (YYYY-MM-DD)' },
              watchId: { type: 'string' },
              dutyId: { type: 'string', nullable: true },
              taskId: { type: 'string', nullable: true },
              userId: { type: 'string', nullable: true },
              contuberniumId: { type: 'string', nullable: true },
              centuryId: { type: 'string', nullable: true },
              cohortId: { type: 'string', nullable: true },
              start: { type: 'string', format: 'date-time', nullable: true },
              end: { type: 'string', format: 'date-time', nullable: true }
            }
          },
          Duty: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              position: { type: 'integer' }
            }
          },
          Contubernium: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              centuryId: { type: 'string' }
            }
          },
          Cohort: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              centuryId: { type: 'string', description: 'Primary century (pilus prior) for the cohort' }
            }
          },
          Watch: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              start: { type: 'string' },
              end: { type: 'string' }
            }
          },
          Task: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              description: { type: 'string', nullable: true }
            }
          }
          ,
          Century: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              cohortId: { type: 'string', nullable: true }
            }
          }
        }
      },
      // Apply bearer auth to all operations by default. Individual routes
      // may still be accessible unauthenticated depending on middleware.
      security: [ { bearerAuth: [] } ]
    },
    apis: ['./app.ts', './routes/*.ts', './middleware/*.ts'], // Paths to API files with JSDoc comments (include routes and middleware)
  };

  const swaggerSpec = swaggerJsdoc(swaggerOptions);

  // Swagger UI setup
  app.use(`/api-docs`, swaggerUi.serve, swaggerUi.setup(null, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'API Documentation',
    customfavIcon: 'https://example.com/favicon.ico',
    swaggerUrl: `${baseUrl}/swagger.json`
  }));
  
  // Serve swagger.json
  app.get('/swagger.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  console.log('Swagger documentation available at /api-docs/ - trailing slash is important!');
}