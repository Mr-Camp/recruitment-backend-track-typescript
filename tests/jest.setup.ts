import { config } from 'dotenv';

// Load test-specific env if present
config({ path: '.env.test' });

// Fallback for local runs if no env is provided
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/invoice-management-api';
}
