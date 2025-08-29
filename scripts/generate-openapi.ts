import { mkdirSync, writeFileSync } from 'node:fs';
import swaggerJsdoc from 'swagger-jsdoc';
import { swaggerOptions } from '../src/swagger';

const spec = swaggerJsdoc(swaggerOptions);
mkdirSync('docs', { recursive: true });
writeFileSync('docs/openapi.json', JSON.stringify(spec, null, 2));
