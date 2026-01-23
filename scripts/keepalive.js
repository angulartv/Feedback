const { Client } = require('pg');

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function keepalive() {
    try {
        await client.connect();
        const res = await client.query(
            'INSERT INTO public.keepalive_log (created_at) VALUES (DEFAULT) RETURNING id, created_at'
        );
        console.log('Keepalive record inserted:', res.rows[0]);
    } catch (err) {
        console.error('Error executing keepalive:', err);
        process.exit(1);
    } finally {
        await client.end();
    }
}

keepalive();
