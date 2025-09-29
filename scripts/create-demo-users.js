#!/usr/bin/env node

/**
 * Demo User Creation Script for EPCS
 *
 * This script creates demo users in Supabase Auth with predefined UUIDs.
 * Run this after applying the seed data migrations.
 *
 * Usage:
 *   SUPABASE_URL=<url> SUPABASE_SERVICE_ROLE_KEY=<key> node scripts/create-demo-users.js
 */

import { createClient } from '@supabase/supabase-js';

// Environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables');
  process.exit(1);
}

// Create Supabase client with service role key (can create users)
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Demo users to create
const demoUsers = [
  // Admin users
  {
    id: 'admin001-0000-0000-0000-000000000001',
    email: 'admin@epcs.gov.in',
    password: 'password123',
    role: 'admin',
    name: 'Dr. Rajesh Kumar (Admin)'
  },
  {
    id: 'admin002-0000-0000-0000-000000000002',
    email: 'admin2@epcs.gov.in',
    password: 'password123',
    role: 'admin',
    name: 'Ms. Priya Sharma (Admin)'
  },

  // Ministry users
  {
    id: 'ministry1-0000-0000-0000-000000000001',
    email: 'meity@epcs.gov.in',
    password: 'password123',
    role: 'ministry',
    name: 'Suresh Gupta (MeitY)',
    ministryId: '11111111-1111-1111-1111-111111111111'
  },
  {
    id: 'ministry2-0000-0000-0000-000000000002',
    email: 'health@epcs.gov.in',
    password: 'password123',
    role: 'ministry',
    name: 'Dr. Meera Reddy (Health)',
    ministryId: '22222222-2222-2222-2222-222222222222'
  },
  {
    id: 'ministry3-0000-0000-0000-000000000003',
    email: 'education@epcs.gov.in',
    password: 'password123',
    role: 'ministry',
    name: 'Prof. Ashok Verma (Education)',
    ministryId: '33333333-3333-3333-3333-333333333333'
  },
  {
    id: 'ministry4-0000-0000-0000-000000000004',
    email: 'rural@epcs.gov.in',
    password: 'password123',
    role: 'ministry',
    name: 'Ravi Singh (Rural Dev)',
    ministryId: '44444444-4444-4444-4444-444444444444'
  },
  {
    id: 'ministry5-0000-0000-0000-000000000005',
    email: 'agriculture@epcs.gov.in',
    password: 'password123',
    role: 'ministry',
    name: 'Dr. Kavitha Nair (Agriculture)',
    ministryId: '55555555-5555-5555-5555-555555555555'
  },

  // Manager users
  {
    id: 'manager01-0000-0000-0000-000000000001',
    email: 'manager1@epcs.gov.in',
    password: 'password123',
    role: 'manager',
    name: 'Amit Kumar Singh (NIC)',
    ministryId: '11111111-1111-1111-1111-111111111111'
  },
  {
    id: 'manager02-0000-0000-0000-000000000002',
    email: 'manager2@epcs.gov.in',
    password: 'password123',
    role: 'manager',
    name: 'Pooja Agrawal (DIC)',
    ministryId: '11111111-1111-1111-1111-111111111111'
  },
  {
    id: 'manager03-0000-0000-0000-000000000003',
    email: 'manager3@epcs.gov.in',
    password: 'password123',
    role: 'manager',
    name: 'Dr. Kiran Shetty (NHA)',
    ministryId: '22222222-2222-2222-2222-222222222222'
  },
  {
    id: 'manager04-0000-0000-0000-000000000004',
    email: 'manager4@epcs.gov.in',
    password: 'password123',
    role: 'manager',
    name: 'Sneha Banerjee (AIIMS)',
    ministryId: '22222222-2222-2222-2222-222222222222'
  },
  {
    id: 'manager05-0000-0000-0000-000000000005',
    email: 'manager5@epcs.gov.in',
    password: 'password123',
    role: 'manager',
    name: 'Rahul Verma (UGC)',
    ministryId: '33333333-3333-3333-3333-333333333333'
  },

  // Participant users
  {
    id: 'partici1-0000-0000-0000-000000000001',
    email: 'participant1@example.com',
    password: 'password123',
    role: 'participant',
    name: 'Rajesh Participant'
  },
  {
    id: 'partici2-0000-0000-0000-000000000002',
    email: 'participant2@example.com',
    password: 'password123',
    role: 'participant',
    name: 'Anita Participant'
  },
  {
    id: 'partici3-0000-0000-0000-000000000003',
    email: 'participant3@example.com',
    password: 'password123',
    role: 'participant',
    name: 'Mohammed Participant'
  }
];

async function createDemoUsers() {
  console.log('Creating demo users...');

  for (const user of demoUsers) {
    try {
      console.log(`Creating user: ${user.email} (${user.role})`);

      // Create user with admin API using service role
      const { error } = await supabase.auth.admin.createUser({
        user_id: user.id,
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          full_name: user.name,
          role: user.role
        },
        app_metadata: {
          app_role: user.role,
          ministry_id: user.ministryId || null
        }
      });

      if (error) {
        console.error(`Error creating ${user.email}:`, error.message);
      } else {
        console.log(`✓ Created ${user.email} successfully`);
      }
    } catch (err) {
      console.error(`Exception creating ${user.email}:`, err.message);
    }
  }

  console.log('\nDemo user creation completed!');
  console.log('\nYou can now log in with any of these accounts:');
  console.log('- admin@epcs.gov.in / password123 (Admin)');
  console.log('- meity@epcs.gov.in / password123 (Ministry)');
  console.log('- manager1@epcs.gov.in / password123 (Manager)');
  console.log('- participant1@example.com / password123 (Participant)');
}

async function main() {
  try {
    await createDemoUsers();
  } catch (error) {
    console.error('Script failed:', error);
    process.exit(1);
  }
}

main();