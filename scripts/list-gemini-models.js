/**
 * List Available Gemini Models
 * 
 * This script fetches and displays all available models from the Google Gemini API
 * along with their supported methods.
 * 
 * Usage: 
 *   node scripts/list-gemini-models.js YOUR_API_KEY
 *   
 * Or set GEMINI_API_KEY environment variable:
 *   GEMINI_API_KEY=xxx node scripts/list-gemini-models.js
 */

async function listModels() {
  // Get API key from command line or environment
  const apiKey = process.argv[2] || "api-key-here";
  
  if (!apiKey) {
    console.error('❌ Error: API key required');
    console.log('\nUsage:');
    console.log('  node scripts/list-gemini-models.js YOUR_API_KEY');
    console.log('  OR');
    console.log('  GEMINI_API_KEY=xxx node scripts/list-gemini-models.js');
    process.exit(1);
  }

  console.log('🔍 Fetching available models from Google Gemini API...\n');

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ API Error:', errorData.error?.message || 'Unknown error');
      process.exit(1);
    }

    const data = await response.json();
    const models = data.models || [];

    console.log(`📋 Found ${models.length} available model(s):\n`);
    console.log('='.repeat(100));

    // Group models by type
    const geminiModels = models.filter(m => m.name.includes('gemini'));
    const gemmaModels = models.filter(m => m.name.includes('gemma'));
    const otherModels = models.filter(m => !m.name.includes('gemini') && !m.name.includes('gemma'));

    // Helper function to display model info
    const displayModel = (model) => {
      const modelId = model.name.replace('models/', '');
      const methods = model.supportedGenerationMethods?.join(', ') || 'N/A';
      const supportsGenContent = model.supportedGenerationMethods?.includes('generateContent') ? '✅' : '❌';
      
      console.log(`\n📦 ${modelId}`);
      console.log(`   Display Name: ${model.displayName || 'N/A'}`);
      console.log(`   Description:  ${model.description?.substring(0, 80) || 'N/A'}${model.description?.length > 80 ? '...' : ''}`);
      console.log(`   Methods:      ${methods}`);
      console.log(`   generateContent: ${supportsGenContent}`);
      
      if (model.inputTokenLimit || model.outputTokenLimit) {
        console.log(`   Token Limits: Input: ${model.inputTokenLimit || 'N/A'} | Output: ${model.outputTokenLimit || 'N/A'}`);
      }
    };

    // Display Gemini models
    if (geminiModels.length > 0) {
      console.log('\n\n🌟 GEMINI MODELS');
      console.log('─'.repeat(50));
      
      // Sort by name for easier reading
      geminiModels.sort((a, b) => a.name.localeCompare(b.name));
      
      for (const model of geminiModels) {
        displayModel(model);
      }
    }

    // Display Gemma models
    if (gemmaModels.length > 0) {
      console.log('\n\n🔷 GEMMA MODELS');
      console.log('─'.repeat(50));
      
      gemmaModels.sort((a, b) => a.name.localeCompare(b.name));
      
      for (const model of gemmaModels) {
        displayModel(model);
      }
    }

    // Display other models
    if (otherModels.length > 0) {
      console.log('\n\n🔶 OTHER MODELS');
      console.log('─'.repeat(50));
      
      for (const model of otherModels) {
        displayModel(model);
      }
    }

    // Summary of models that support generateContent
    console.log('\n\n' + '='.repeat(100));
    console.log('\n📊 SUMMARY: Models supporting generateContent\n');
    
    const contentModels = models
      .filter(m => m.supportedGenerationMethods?.includes('generateContent'))
      .map(m => m.name.replace('models/', ''));
    
    console.log('These model IDs can be used with the JSON Prompt converter:\n');
    
    for (const modelId of contentModels.sort()) {
      console.log(`  • ${modelId}`);
    }

    console.log(`\n✅ Total: ${contentModels.length} model(s) support generateContent`);
    console.log('\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Run the script
listModels();
