import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

async function checkAndCreateSchema() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
        console.error('❌ DATABASE_URL not found');
        process.exit(1);
    }

    console.log('🔍 Checking Neon PostgreSQL schema...\n');
    const sql = neon(databaseUrl);

    try {
        // Check existing tables
        console.log('📊 Checking existing tables...\n');
        const tables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;

        console.log(`Found ${tables.length} tables:\n`);
        tables.forEach((t: any, i: number) => {
            console.log(`${i + 1}. ${t.table_name}`);
        });
        console.log('');

        const expectedTables = [
            'sessions', 'users', 'cruise_lines', 'ships', 'destinations',
            'cruise_itineraries', 'itinerary_ports', 'cruise_sailings',
            'cabin_categories', 'sailing_cabin_prices', 'bookings'
        ];

        const existingTableNames = tables.map((t: any) => t.table_name);
        const missingTables = expectedTables.filter(t => !existingTableNames.includes(t));

        if (missingTables.length === 0) {
            console.log('✅ All required tables exist!\n');

            // Check data in each table
            console.log('📈 Checking data in tables...\n');
            for (const tableName of expectedTables) {
                const count = await sql`SELECT COUNT(*) as count FROM ${sql(tableName)}`;
                const rowCount = count[0].count;
                console.log(`   ${tableName}: ${rowCount} rows`);
            }
            console.log('');

            return { status: 'exists', tables: tables.length };
        }

        console.log(`⚠️  Missing ${missingTables.length} tables:\n`);
        missingTables.forEach(t => console.log(`   - ${t}`));
        console.log('\n🔧 Creating missing tables...\n');

        // Create missing tables
        if (missingTables.includes('sessions')) {
            await sql`
        CREATE TABLE IF NOT EXISTS sessions (
          sid VARCHAR PRIMARY KEY,
          sess JSONB NOT NULL,
          expire TIMESTAMP NOT NULL
        )
      `;
            await sql`CREATE INDEX IF NOT EXISTS IDX_session_expire ON sessions(expire)`;
            console.log('✅ Created: sessions');
        }

        if (missingTables.includes('users')) {
            await sql`
        CREATE TABLE IF NOT EXISTS users (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          email VARCHAR UNIQUE,
          first_name VARCHAR,
          last_name VARCHAR,
          profile_image_url VARCHAR,
          role VARCHAR NOT NULL DEFAULT 'user',
          language VARCHAR DEFAULT 'en',
          currency VARCHAR DEFAULT 'USD',
          stripe_customer_id VARCHAR,
          stripe_subscription_id VARCHAR,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `;
            console.log('✅ Created: users');
        }

        if (missingTables.includes('cruise_lines')) {
            await sql`
        CREATE TABLE IF NOT EXISTS cruise_lines (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          name VARCHAR NOT NULL,
          code VARCHAR NOT NULL UNIQUE,
          logo VARCHAR,
          description TEXT,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `;
            console.log('✅ Created: cruise_lines');
        }

        if (missingTables.includes('ships')) {
            await sql`
        CREATE TABLE IF NOT EXISTS ships (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          name VARCHAR NOT NULL,
          cruise_line_id VARCHAR NOT NULL REFERENCES cruise_lines(id),
          capacity INTEGER,
          year_built INTEGER,
          description TEXT,
          images TEXT[],
          amenities TEXT[],
          created_at TIMESTAMP DEFAULT NOW()
        )
      `;
            console.log('✅ Created: ships');
        }

        if (missingTables.includes('destinations')) {
            await sql`
        CREATE TABLE IF NOT EXISTS destinations (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          name VARCHAR NOT NULL,
          code VARCHAR NOT NULL UNIQUE,
          region VARCHAR NOT NULL,
          country VARCHAR NOT NULL,
          description TEXT,
          images TEXT[],
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          created_at TIMESTAMP DEFAULT NOW()
        )
      `;
            console.log('✅ Created: destinations');
        }

        if (missingTables.includes('cruise_itineraries')) {
            await sql`
        CREATE TABLE IF NOT EXISTS cruise_itineraries (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          name VARCHAR NOT NULL,
          ship_id VARCHAR NOT NULL REFERENCES ships(id),
          cruise_line_id VARCHAR NOT NULL REFERENCES cruise_lines(id),
          duration INTEGER NOT NULL,
          region VARCHAR NOT NULL,
          cruise_type VARCHAR NOT NULL,
          description TEXT,
          highlights TEXT[],
          inclusions TEXT[],
          tags TEXT[],
          images TEXT[],
          is_active BOOLEAN DEFAULT false,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `;
            console.log('✅ Created: cruise_itineraries');
        }

        if (missingTables.includes('itinerary_ports')) {
            await sql`
        CREATE TABLE IF NOT EXISTS itinerary_ports (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          itinerary_id VARCHAR NOT NULL REFERENCES cruise_itineraries(id) ON DELETE CASCADE,
          destination_id VARCHAR NOT NULL REFERENCES destinations(id),
          day_number INTEGER NOT NULL,
          arrival_time VARCHAR,
          departure_time VARCHAR,
          is_sea_day BOOLEAN DEFAULT false,
          activities TEXT[],
          user_photos TEXT[]
        )
      `;
            console.log('✅ Created: itinerary_ports');
        }

        if (missingTables.includes('cruise_sailings')) {
            await sql`
        CREATE TABLE IF NOT EXISTS cruise_sailings (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          itinerary_id VARCHAR NOT NULL REFERENCES cruise_itineraries(id),
          departure_date DATE NOT NULL,
          return_date DATE NOT NULL,
          departure_port_id VARCHAR NOT NULL REFERENCES destinations(id),
          base_price DECIMAL(10, 2) NOT NULL,
          currency VARCHAR NOT NULL DEFAULT 'USD',
          available_slots INTEGER NOT NULL,
          is_special_offer BOOLEAN DEFAULT false,
          discount_percentage INTEGER DEFAULT 0,
          is_visible BOOLEAN DEFAULT true,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `;
            console.log('✅ Created: cruise_sailings');
        }

        if (missingTables.includes('cabin_categories')) {
            await sql`
        CREATE TABLE IF NOT EXISTS cabin_categories (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          ship_id VARCHAR NOT NULL REFERENCES ships(id),
          name VARCHAR NOT NULL,
          code VARCHAR NOT NULL,
          description TEXT,
          max_occupancy INTEGER NOT NULL,
          amenities TEXT[],
          images TEXT[],
          deck_location VARCHAR,
          size_sqm INTEGER
        )
      `;
            console.log('✅ Created: cabin_categories');
        }

        if (missingTables.includes('sailing_cabin_prices')) {
            await sql`
        CREATE TABLE IF NOT EXISTS sailing_cabin_prices (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          sailing_id VARCHAR NOT NULL REFERENCES cruise_sailings(id),
          cabin_category_id VARCHAR NOT NULL REFERENCES cabin_categories(id),
          price DECIMAL(10, 2) NOT NULL,
          available_cabins INTEGER NOT NULL
        )
      `;
            console.log('✅ Created: sailing_cabin_prices');
        }

        if (missingTables.includes('bookings')) {
            await sql`
        CREATE TABLE IF NOT EXISTS bookings (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
          user_id VARCHAR NOT NULL REFERENCES users(id),
          sailing_id VARCHAR NOT NULL REFERENCES cruise_sailings(id),
          cabin_category_id VARCHAR NOT NULL REFERENCES cabin_categories(id),
          total_price DECIMAL(10, 2) NOT NULL,
          currency VARCHAR NOT NULL DEFAULT 'USD',
          adults INTEGER NOT NULL,
          children INTEGER DEFAULT 0,
          infants INTEGER DEFAULT 0,
          status VARCHAR NOT NULL DEFAULT 'pending',
          booking_reference VARCHAR NOT NULL UNIQUE,
          passenger_details JSONB,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `;
            console.log('✅ Created: bookings');
        }

        console.log('\n🎉 Schema creation complete!\n');
        return { status: 'created', tables: expectedTables.length };

    } catch (error) {
        console.error('\n❌ Error:', error);
        throw error;
    }
}

checkAndCreateSchema()
    .then(result => {
        console.log('📋 FINAL REPORT:');
        console.log(`   Status: ${result.status === 'exists' ? 'Schema already exists' : 'Schema created'}`);
        console.log(`   Total tables: ${result.tables}`);
        console.log('\n✅ Database is ready for use!\n');
    })
    .catch(err => {
        console.error('Failed to check/create schema:', err);
        process.exit(1);
    });
