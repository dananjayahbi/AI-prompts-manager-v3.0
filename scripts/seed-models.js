/**
 * Seed AI Models to Database
 * 
 * Run this script to insert default AI models into the database.
 * Usage: node scripts/seed-models.js
 * 
 * Note: Make sure to run `npx prisma db push` first if the database doesn't exist.
 */

const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');

// Path to SQLite database (from project root as per .env file: file:./dev.db)
const dbPath = path.join(__dirname, '..', 'dev.db');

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
  return crypto.randomUUID();
}

function seedModels() {
  console.log('🚀 Starting AI Models seeding...\n');
  
  try {
    const db = new Database(dbPath);
    
    // Check if table exists
    const tableExists = db.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='AIModel'
    `).get();
    
    if (!tableExists) {
      console.log('❌ AIModel table does not exist. Please run: npx prisma db push');
      db.close();
      process.exit(1);
    }
    
    // Get existing models (using snake_case column name)
    const existingModels = db.prepare('SELECT model_id FROM AIModel').all();
    const existingModelIds = new Set(existingModels.map(m => m.model_id));
    
    console.log(`📊 Found ${existingModels.length} existing model(s) in database\n`);
    
    // Insert models (using snake_case column names as per SQLite schema)
    const insertStmt = db.prepare(`
      INSERT INTO AIModel (id, name, model_id, provider, description, is_active, "order", createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `);
    
    let inserted = 0;
    let skipped = 0;
    
    for (const model of DEFAULT_MODELS) {
      if (existingModelIds.has(model.modelId)) {
        console.log(`⏭️  Skipping "${model.name}" (already exists)`);
        skipped++;
      } else {
        insertStmt.run(
          generateId(),
          model.name,
          model.modelId,
          model.provider,
          model.description,
          model.isActive ? 1 : 0,
          model.order
        );
        console.log(`✅ Inserted "${model.name}" (${model.modelId})`);
        inserted++;
      }
    }
    
    db.close();
    
    console.log('\n========================================');
    console.log(`📈 Seeding complete!`);
    console.log(`   ✅ Inserted: ${inserted} model(s)`);
    console.log(`   ⏭️  Skipped:  ${skipped} model(s)`);
    console.log('========================================\n');
    
  } catch (error) {
    console.error('❌ Error seeding models:', error.message);
    process.exit(1);
  }
}

// Run the seed function
seedModels();
