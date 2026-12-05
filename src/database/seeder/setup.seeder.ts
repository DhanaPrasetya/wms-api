import argon2 from 'argon2';
import { database } from '../config/drizzleConnection';
import { users, settings, warehouseLocations } from '../schema';
import { SettingsEnum } from '../../enums/settings';
import { UserRolesEnum } from '../../enums/userRoles';

export let rootAdminData = {
  role: UserRolesEnum.ROOT_ADMIN,
  email: 'admin@wms-api.com',
  name: 'System Admin',
  password: 'rahasia123',
  is_active: true,
};

const WHITELISTED_IPS: string[] = process.env.WHITELISTED_IPS
  ? process.env.WHITELISTED_IPS.split(',').map((ip) => ip.trim())
  : [''];

const INITIAL_SETTINGS = [
  { name: SettingsEnum.WHITELIST_IPS, value: WHITELISTED_IPS },
  { name: SettingsEnum.WORK_START_TIME, value: ['08:00'] },
  { name: SettingsEnum.WORK_END_TIME, value: ['17:00'] },
];

async function hashPassword(password: string): Promise<string> {
  return await argon2.hash(password);
}

async function seed() {
  console.log('🌱 Starting database seeding...');

  try {
    console.log('Seeding settings...');
    await database
      .insert(settings)
      .values(INITIAL_SETTINGS)
      .onConflictDoNothing();

    rootAdminData.password = await hashPassword(rootAdminData.password);

    // Seed Initial Admin User
    console.log('Seeding root admin user...');
    await database
      .insert(users)
      .values(rootAdminData)
      .onConflictDoNothing({ target: users.email });

    console.log('Seeding PO DOCK location...');
    await database
      .insert(warehouseLocations)
      .values({
        location_code: 'A-1 Dock',
        zone: 'A-1',
        is_po_dock_location: true,
      })
      .onConflictDoNothing({ target: warehouseLocations.location_code });

    console.log('✅ Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

// Execute the seeder
seed();
