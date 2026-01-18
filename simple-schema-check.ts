import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

async function simpleSchemaCheck() {
    const sql = neon(process.env.DATABASE_URL!);

    console.log('🔍 Checking Neon database schema...\n');

    // Check tables
    const tables = await sql`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;

    console.log(`📊 Found ${tables.length} tables:\n`);
    tables.forEach((t: any, i: number) => {
        console.log(`${i + 1}. ${t.table_name}`);
    });

    if (tables.length === 0) {
        console.log('\n❌ No tables found! Running create-tables.ts...\n');
        process.exit(1);
    } else {
        console.log('\n✅ Schema exists!\n');
    }
}

simpleSchemaCheck().catch(console.error);
