import { getDb } from '@celestyria/database';

export const db = getDb();

export type Db = typeof db;
