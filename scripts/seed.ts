/**
 * Seed Script - Populate initial categories and sample data
 * 
 * Run: npx tsx scripts/seed.ts
 * (Install tsx first: npm install -D tsx)
 */

import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import connectDB from '../lib/mongodb';
import Category from '../models/Category';
import Municipality from '../models/Municipality';

const categories = [
  { 
    name: 'Potholes', 
    icon: '🕳️', 
    color: '#ef4444',
    description: 'Road damage, potholes, and craters'
  },
  { 
    name: 'Street Lights', 
    icon: '💡', 
    color: '#f59e0b',
    description: 'Broken or non-functional street lights'
  },
  { 
    name: 'Water Supply', 
    icon: '💧', 
    color: '#3b82f6',
    description: 'Water leaks, shortage, or quality issues'
  },
  { 
    name: 'Drainage', 
    icon: '🚰', 
    color: '#06b6d4',
    description: 'Clogged drains, flooding, sewage issues'
  },
  { 
    name: 'Garbage Collection', 
    icon: '🗑️', 
    color: '#10b981',
    description: 'Waste management and garbage disposal'
  },
  { 
    name: 'Roads & Pavements', 
    icon: '🛣️', 
    color: '#8b5cf6',
    description: 'Road surface, sidewalks, and pedestrian paths'
  },
  { 
    name: 'Parks & Gardens', 
    icon: '🌳', 
    color: '#22c55e',
    description: 'Public parks, green spaces, and gardens'
  },
  { 
    name: 'Public Transport', 
    icon: '🚌', 
    color: '#f97316',
    description: 'Bus stops, shelters, and transport facilities'
  },
  { 
    name: 'Traffic Signals', 
    icon: '🚦', 
    color: '#eab308',
    description: 'Traffic lights and road signs'
  },
  { 
    name: 'Public Buildings', 
    icon: '🏢', 
    color: '#64748b',
    description: 'Government buildings and public facilities'
  },
];

const sampleMunicipalities = [
  {
    name: 'Bilaspur Municipal Corporation',
    code: 'BMC-CG',
    state: 'Chhattisgarh',
    country: 'India',
    areas: [
      'Tilak Nagar', 'Rajkishore Nagar', 'Torwa', 'Jarhabhata', 'Mangla',
      'Sarkanda (North)', 'Sarkanda (South)', 'Dayalband', 'Kududand', 'Civil Lines',
      'Nehru Nagar', 'Vidya Nagar', 'Gol Bazaar', 'Masanganj', 'Telipara',
      'Tarbahar', 'Railway Colony', 'Sirgitti', 'Tifra', 'Koni',
      'Ameri', 'Sakri', 'Mopka', 'Lingiyadih', 'Uslapur',
      'Chakarbhatha', 'Magarpara', 'Tikrapara', 'Juna Bilaspur', 'Deorikhurd'
    ],
    wards: [
      { wardNumber: 'W-01', wardName: 'Tilak Nagar' },
      { wardNumber: 'W-02', wardName: 'Rajkishore Nagar' },
      { wardNumber: 'W-03', wardName: 'Torwa' },
      { wardNumber: 'W-04', wardName: 'Jarhabhata' },
      { wardNumber: 'W-05', wardName: 'Mangla' },
      { wardNumber: 'W-06', wardName: 'Sarkanda (North)' },
      { wardNumber: 'W-07', wardName: 'Sarkanda (South)' },
      { wardNumber: 'W-08', wardName: 'Dayalband' },
      { wardNumber: 'W-09', wardName: 'Kududand' },
      { wardNumber: 'W-10', wardName: 'Civil Lines' },
      { wardNumber: 'W-11', wardName: 'Nehru Nagar' },
      { wardNumber: 'W-12', wardName: 'Vidya Nagar' },
      { wardNumber: 'W-13', wardName: 'Gol Bazaar' },
      { wardNumber: 'W-14', wardName: 'Masanganj' },
      { wardNumber: 'W-15', wardName: 'Telipara' },
      { wardNumber: 'W-16', wardName: 'Tarbahar' },
      { wardNumber: 'W-17', wardName: 'Railway Colony' },
      { wardNumber: 'W-18', wardName: 'Sirgitti' },
      { wardNumber: 'W-19', wardName: 'Tifra' },
      { wardNumber: 'W-20', wardName: 'Koni' },
      { wardNumber: 'W-21', wardName: 'Ameri' },
      { wardNumber: 'W-22', wardName: 'Sakri' },
      { wardNumber: 'W-23', wardName: 'Mopka' },
      { wardNumber: 'W-24', wardName: 'Lingiyadih' },
      { wardNumber: 'W-25', wardName: 'Uslapur' },
      { wardNumber: 'W-26', wardName: 'Chakarbhatha' },
      { wardNumber: 'W-27', wardName: 'Magarpara' },
      { wardNumber: 'W-28', wardName: 'Tikrapara' },
      { wardNumber: 'W-29', wardName: 'Juna Bilaspur' },
      { wardNumber: 'W-30', wardName: 'Deorikhurd' },
    ],
    contactEmail: 'commissioner@bilaspurnagarnigam.gov.in',
    contactPhone: '+91-7752-223344',
  },
  {
    name: 'Bangalore Municipal Corporation',
    code: 'BMC',
    state: 'Karnataka',
    country: 'India',
    areas: ['Koramangala', 'BTM Layout', 'Jayanagar', 'Indiranagar', 'Whitefield'],
    // Structured ward list for supervisor assignment (new)
    wards: [
      { wardNumber: 'W-01', wardName: 'Koramangala' },
      { wardNumber: 'W-02', wardName: 'BTM Layout' },
      { wardNumber: 'W-03', wardName: 'Jayanagar' },
      { wardNumber: 'W-04', wardName: 'Indiranagar' },
      { wardNumber: 'W-05', wardName: 'Whitefield' },
      { wardNumber: 'W-06', wardName: 'HSR Layout' },
      { wardNumber: 'W-07', wardName: 'Marathahalli' },
      { wardNumber: 'W-08', wardName: 'Bannerghatta Road' },
      { wardNumber: 'W-09', wardName: 'Electronic City' },
      { wardNumber: 'W-10', wardName: 'Yelahanka' },
    ],
    contactEmail: 'contact@bmc.gov.in',
    contactPhone: '+91-80-12345678',
  },
  {
    name: 'Delhi Municipal Corporation',
    code: 'DMC',
    state: 'Delhi',
    country: 'India',
    areas: ['Zone A', 'Zone B', 'Zone C', 'Zone D'],
    wards: [
      { wardNumber: 'W-01', wardName: 'Zone A – Central' },
      { wardNumber: 'W-02', wardName: 'Zone B – North' },
      { wardNumber: 'W-03', wardName: 'Zone C – South' },
      { wardNumber: 'W-04', wardName: 'Zone D – East' },
      { wardNumber: 'W-05', wardName: 'Zone E – West' },
    ],
    contactEmail: 'contact@dmc.gov.in',
    contactPhone: '+91-11-12345678',
  },
];

async function seed() {
  try {
    console.log('🌱 Starting seed process...\n');
    
    await connectDB();
    console.log('✅ Connected to MongoDB\n');
    
    // Seed Categories
    console.log('📋 Seeding categories...');
    let categoryCount = 0;
    for (const cat of categories) {
      const result = await Category.findOneAndUpdate(
        { name: cat.name },
        cat,
        { upsert: true, new: true }
      );
      console.log(`  ✓ ${cat.icon} ${cat.name}`);
      categoryCount++;
    }
    console.log(`✅ Seeded ${categoryCount} categories\n`);
    
    // Seed Municipalities
    console.log('🏛️ Seeding municipalities...');
    let municipalityCount = 0;
    for (const muni of sampleMunicipalities) {
      const result = await Municipality.findOneAndUpdate(
        { code: muni.code },
        muni,
        { upsert: true, new: true }
      );
      console.log(`  ✓ ${muni.name} (${muni.code})`);
      municipalityCount++;
    }
    console.log(`✅ Seeded ${municipalityCount} municipalities\n`);
    
    console.log('🎉 Seed completed successfully!');
    console.log('\nNext steps:');
    console.log('  1. Run: npm run dev');
    console.log('  2. Sign up as a user');
    console.log('  3. Start reporting issues!\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run seed
seed();
