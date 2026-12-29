import 'dotenv/config';
import pg from 'pg';

const userId = '6bf778ce-a897-43e0-b8b7-e1ca32243b71'; // gaelmandzo@gmail.com
const c = new pg.Client({ connectionString: process.env.SUPABASE_DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const del = await c.query("delete from public.simulations where user_id = $1 and status <> 'completed'", [userId]);
console.log('supprimées:', del.rowCount);
const left = await c.query('select id, type, status from public.simulations where user_id = $1', [userId]);
console.log('restantes:', left.rows);
await c.end();
