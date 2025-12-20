/**
 * Seed AI Models to PostgreSQL Database
 * 
 * Run this script to insert default AI models into the database.
 * Usage: node scripts/seed-models-pg.js
 * 
 * Note: Make sure to run `npx prisma migrate dev` first if the database doesn't exist.
 */

require('dotenv').config();
const { Client } = require('pg');
const crypto = require('crypto');

// Database connection from environment variable
const DATABASE_URL = process.env.DATABASE_URL;

// Default Gemini models - comprehensive list
const DEFAULT_MODELS = [
  // Latest 2.5 models
  {
    name: "Gemini 2.5 Flash",
    modelId: "gemini-2.5-flash",
    provider: "gemini",
    description: "Fast and efficient with thinking capabilities",
    isActive: true,
    order: 0,
  },
  {
    name: "Gemini 2.5 Flash Lite",
    modelId: "gemini-2.5-flash-lite",
    provider: "gemini",
    description: "Lightweight version of 2.5 Flash",
    isActive: true,
    order: 1,
  },
  {
    name: "Gemini 2.5 Pro",
    modelId: "gemini-2.5-pro",
    provider: "gemini",
    description: "Most capable model with thinking",
    isActive: true,
    order: 2,
  },
  // 2.0 models
  {
    name: "Gemini 2.0 Flash",
    modelId: "gemini-2.0-flash",
    provider: "gemini",
    description: "Previous generation flash model",
    isActive: true,
    order: 3,
  },
  {
    name: "Gemini 2.0 Flash Lite",
    modelId: "gemini-2.0-flash-lite",
    provider: "gemini",
    description: "Lightweight version of 2.0 Flash",
    isActive: false,
    order: 4,
  },
  // 1.5 models
  {
    name: "Gemini 1.5 Flash",
    modelId: "gemini-1.5-flash",
    provider: "gemini",
    description: "Lightweight and fast",
    isActive: false,
    order: 5,
  },
  {
    name: "Gemini 1.5 Pro",
    modelId: "gemini-1.5-pro",
    provider: "gemini",
    description: "More capable for complex tasks",
    isActive: false,
    order: 6,
  },
  // Gemma models (open source)
  {
    name: "Gemma 3 27B",
    modelId: "gemma-3-27b",
    provider: "gemini",
    description: "Large open-source model (27B params)",
    isActive: false,
    order: 7,
  },
  {
    name: "Gemma 3 12B",
    modelId: "gemma-3-12b",
    provider: "gemini",
    description: "Medium open-source model (12B params)",
    isActive: false,
    order: 8,
  },
  {
    name: "Gemma 3 4B",
    modelId: "gemma-3-4b",
    provider: "gemini",
    description: "Small open-source model (4B params)",
    isActive: false,
    order: 9,
  },
  {
    name: "Gemma 3 2B",
    modelId: "gemma-3-2b",
    provider: "gemini",
    description: "Compact open-source model (2B params)",
    isActive: false,
    order: 10,
  },
  {
    name: "Gemma 3 1B",
    modelId: "gemma-3-1b",
    provider: "gemini",
    description: "Tiny open-source model (1B params)",
    isActive: false,
    order: 11,
  },
];

function generateId() {
  // Generate a CUID-like ID
  return 'c' + crypto.randomUUID().replace(/-/g, '').substring(0, 24);
}

async function seedModels() {
  console.log('🚀 Starting AI Models seeding to PostgreSQL...\n');
  
  if (!DATABASE_URL) {
    console.error('❌ DATABASE_URL environment variable is not set');
    process.exit(1);
  }
  
  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: false, // Adjust based on your PostgreSQL setup
  });
  
  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL database\n');
    
    // Check if table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'AIModel'
      )
    `);
    
    if (!tableCheck.rows[0].exists) {
      console.log('❌ AIModel table does not exist. Please run: npx prisma migrate dev');
      await client.end();
      process.exit(1);
    }
    
    // Get existing models
    const existingResult = await client.query('SELECT model_id FROM "AIModel"');
    const existingModelIds = new Set(existingResult.rows.map(m => m.model_id));
    
    console.log(`📊 Found ${existingResult.rows.length} existing model(s) in database\n`);
    
    let inserted = 0;
    let skipped = 0;
    
    for (const model of DEFAULT_MODELS) {
      if (existingModelIds.has(model.modelId)) {
        console.log(`⏭️  Skipping "${model.name}" (already exists)`);
        skipped++;
      } else {
        await client.query(
          `INSERT INTO "AIModel" (id, name, model_id, provider, description, is_active, "order", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
          [
            generateId(),
            model.name,
            model.modelId,
            model.provider,
            model.description,
            model.isActive,
            model.order
          ]
        );
        console.log(`✅ Inserted "${model.name}" (${model.modelId})`);
        inserted++;
      }
    }
    
    await client.end();
    
    console.log('\n========================================');
    console.log(`📈 Seeding complete!`);
    console.log(`   ✅ Inserted: ${inserted} model(s)`);
    console.log(`   ⏭️  Skipped:  ${skipped} model(s)`);
    console.log('========================================\n');
    
  } catch (error) {
    console.error('❌ Error seeding models:', error.message);
    await client.end();
    process.exit(1);
  }
}

// Run the seed function
seedModels();
