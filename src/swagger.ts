import path from 'path';

const routesJs = path.resolve(__dirname, 'routes/*.js');
const routesTs = path.resolve(__dirname, '../src/routes/*.ts');

export const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Invoice Management API',
      version: '1.0.0',
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            email: { type: 'string' },
            name: { type: 'string' },
            role: { type: 'string', enum: ['ADMIN', 'USER'] }
          }
        },
        UserInput: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            name: { type: 'string' },
            password: { type: 'string' }
          },
          required: ['email', 'password']
        },
        TaxProfile: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            userId: { type: 'integer' }
          }
        },
        TaxProfileInput: {
          type: 'object',
          properties: {
            userId: { type: 'integer' }
          },
          required: ['userId']
        },
        Invoice: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            taxProfileId: { type: 'integer' },
            amount: { type: 'number' },
            issuedAt: { type: 'string', format: 'date-time' }
          }
        },
        InvoiceInput: {
          type: 'object',
          properties: {
            taxProfileId: { type: 'integer' },
            amount: { type: 'number' }
          },
          required: ['taxProfileId', 'amount']
        },
        LoginInput: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            password: { type: 'string' }
          },
          required: ['email', 'password']
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string' }
          }
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: [routesJs, routesTs]
};
