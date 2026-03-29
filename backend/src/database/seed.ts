/**
 * Seed script — run with: npm run seed
 * Creates a demo store, a store owner, and ~5,000 events spread across
 * the last 30 days so the dashboard has real data to show.
 *
 * Login after seeding:
 *   Email:    demo@amboras.com
 *   Password: demo1234
 */

import { default as postgres } from 'postgres';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

dotenv.config();

const sql = postgres(process.env.DATABASE_URL!);

const PRODUCTS = [
  { id: 'prod_001', price: 89.99 },
  { id: 'prod_002', price: 149.99 },
  { id: 'prod_003', price: 49.99 },
  { id: 'prod_004', price: 34.99 },
  { id: 'prod_005', price: 119.99 },
  { id: 'prod_006', price: 24.99 },
  { id: 'prod_007', price: 59.99 },
  { id: 'prod_008', price: 19.99 },
];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function uid() {
  return Math.random().toString(36).slice(2, 10);
}

async function seed() {
  console.log('🌱 Seeding database...');

  const storeId = 'store_demo_001';

  await sql`
    INSERT INTO stores (id, name, owner_email)
    VALUES (${storeId}, 'Demo Electronics Store', 'demo@amboras.com')
    ON CONFLICT (id) DO NOTHING
  `;

  const passwordHash = await bcrypt.hash('demo1234', 10);
  await sql`
    INSERT INTO users (id, email, password_hash, store_id)
    VALUES ('user_demo_001', 'demo@amboras.com', ${passwordHash}, ${storeId})
    ON CONFLICT (email) DO UPDATE
    SET password_hash = EXCLUDED.password_hash,
        store_id = EXCLUDED.store_id
  `;

  // Build events list
  type EventRow = {
    id: string; store_id: string; event_type: string;
    timestamp: string; product_id: string | null;
    amount: number | null; currency: string;
  };
  const events: EventRow[] = [];

  for (let day = 30; day >= 0; day--) {
    const baseDate = daysAgo(day);
    const dailyViews = randomInt(80, Math.max(82, 300 - day * 2));

    for (let i = 0; i < dailyViews; i++) {
      const t = new Date(baseDate);
      t.setHours(randomInt(0, 23), randomInt(0, 59), randomInt(0, 59));
      const p = randomItem(PRODUCTS);

      events.push({ id: `pv_${day}_${i}_${uid()}`, store_id: storeId, event_type: 'page_view', timestamp: t.toISOString(), product_id: p.id, amount: null, currency: 'USD' });

      if (Math.random() < 0.35) {
        const t2 = new Date(t.getTime() + randomInt(30, 300) * 1000);
        events.push({ id: `ac_${day}_${i}_${uid()}`, store_id: storeId, event_type: 'add_to_cart', timestamp: t2.toISOString(), product_id: p.id, amount: p.price, currency: 'USD' });

        if (Math.random() < 0.1) {
          events.push({ id: `rc_${day}_${i}_${uid()}`, store_id: storeId, event_type: 'remove_from_cart', timestamp: new Date(t2.getTime() + randomInt(10, 120) * 1000).toISOString(), product_id: p.id, amount: p.price, currency: 'USD' });
        }

        if (Math.random() < 0.5) {
          const t3 = new Date(t2.getTime() + randomInt(60, 600) * 1000);
          events.push({ id: `cs_${day}_${i}_${uid()}`, store_id: storeId, event_type: 'checkout_started', timestamp: t3.toISOString(), product_id: p.id, amount: p.price, currency: 'USD' });

          if (Math.random() < 0.7) {
            events.push({ id: `pu_${day}_${i}_${uid()}`, store_id: storeId, event_type: 'purchase', timestamp: new Date(t3.getTime() + randomInt(30, 180) * 1000).toISOString(), product_id: p.id, amount: p.price, currency: 'USD' });
          }
        }
      }
    }
  }

  // Insert one row at a time — avoids all TypeScript overload issues
  let inserted = 0;
  for (const ev of events) {
    await sql`
      INSERT INTO events (id, store_id, event_type, timestamp, product_id, amount, currency)
      VALUES (
        ${ev.id},
        ${ev.store_id},
        ${ev.event_type},
        ${ev.timestamp},
        ${ev.product_id},
        ${ev.amount},
        ${ev.currency}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    inserted++;
    if (inserted % 100 === 0) {
      process.stdout.write(`  ${inserted}/${events.length} events\r`);
    }
  }

  console.log(`\n✅ Seeded ${events.length} events across 30 days`);
  console.log('');
  console.log('  Email:    demo@amboras.com');
  console.log('  Password: demo1234');

  await sql.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
