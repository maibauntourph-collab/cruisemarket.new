import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

async function fixItineraries() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
        console.error('ERROR: DATABASE_URL not found');
        process.exit(1);
    }

    console.log('Connecting to database...');
    const sql = neon(databaseUrl);

    try {
        // First, check current status
        const before = await sql`SELECT COUNT(*) as total, SUM(CASE WHEN is_active THEN 1 ELSE 0 END) as active FROM cruise_itineraries`;
        console.log('BEFORE:');
        console.log('Total itineraries:', before[0].total);
        console.log('Active (출시):', before[0].active);
        console.log('Inactive (미출시):', Number(before[0].total) - Number(before[0].active));
        console.log('');

        // Update all to inactive
        const result = await sql`
      UPDATE cruise_itineraries
      SET is_active = false
      WHERE is_active = true
      RETURNING id, name
    `;

        console.log('Updated', result.length, 'itineraries to INACTIVE (미출시):');
        result.forEach((r: any) => {
            console.log(' -', r.name);
        });
        console.log('');

        // Check after
        const after = await sql`SELECT COUNT(*) as total, SUM(CASE WHEN is_active THEN 1 ELSE 0 END) as active FROM cruise_itineraries`;
        console.log('AFTER:');
        console.log('Total itineraries:', after[0].total);
        console.log('Active (출시):', after[0].active || 0);
        console.log('Inactive (미출시):', Number(after[0].total) - Number(after[0].active || 0));
        console.log('');
        console.log('SUCCESS! All itineraries are now set to 미출시 (inactive)');
        console.log('Refresh the main page - no products should be visible now.');

    } catch (error) {
        console.error('ERROR:', error);
        process.exit(1);
    }
}

fixItineraries();
