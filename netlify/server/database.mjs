import { getDatabase as getNetlifyDatabase } from '@netlify/database';
import { drizzle } from 'drizzle-orm/netlify-db';

let database;
export const getDatabase = () => database ??= drizzle({ client: getNetlifyDatabase() });
