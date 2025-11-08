/**
 * Expand Question Bank - FREE
 * Adds more question variations to database (no AI costs)
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import freeQuestionService from '../services/freeQuestionService.js';

dotenv.config();

const expandQuestionBank = async () => {
  try {
    console.log('\n💰 FREE Question Bank Expansion');
    console.log('================================\n');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Expand question bank
    console.log('📝 Adding question variations...\n');
    const added = await freeQuestionService.expandQuestionBank();

    console.log('\n✅ Question bank expansion complete!');
    console.log(`   Total added: ${added} questions`);
    console.log('   Cost: $0 (completely free!)\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

expandQuestionBank();
