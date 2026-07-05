import { seedAdmin } from '../services/auth.service.js';

async function seed() {
  console.log('Seeding database (admin account only — no sample projects)...');
  await seedAdmin();
  console.log('Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
