import dotenv from 'dotenv';
import mongoose from 'mongoose';
import questionGeneratorService from '../services/questionGenerator.service.js';

// Load environment variables
dotenv.config();

/**
 * AI Question Generation Script
 * Use this to generate fresh questions using AI when needed
 */

const subjects = ['OS', 'CN', 'OOPS', 'DBMS', 'SQL', 'DSA'];

async function generateQuestionsWithAI() {
  try {
    // Connect to MongoDB
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    console.log('='.repeat(60));
    console.log('🤖 AI INTERVIEW QUESTION GENERATOR');
    console.log('='.repeat(60));
    console.log('');
    console.log('This script will use AI to generate interview questions');
    console.log('Provider:', process.env.AI_PROVIDER || 'gemini');
    console.log('Subjects:', subjects.join(', '));
    console.log('Target: 15 questions per difficulty level (easy, medium, hard)');
    console.log('');
    console.log('='.repeat(60));
    console.log('');

    const overallResults = {
      totalGenerated: 0,
      totalFailed: 0,
      bySubject: {}
    };

    // Generate questions for each subject
    for (const subject of subjects) {
      const results = await questionGeneratorService.seedQuestionsForSubject(subject, 15);
      
      overallResults.totalGenerated += results.generated;
      overallResults.totalFailed += results.failed;
      overallResults.bySubject[subject] = results;

      console.log(''); // Spacing between subjects
    }

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 GENERATION SUMMARY');
    console.log('='.repeat(60));
    console.log('');

    console.log(`✅ Total Generated: ${overallResults.totalGenerated}`);
    console.log(`❌ Total Failed: ${overallResults.totalFailed}`);
    console.log('');

    console.log('Breakdown by Subject:');
    console.log('-'.repeat(60));

    for (const [subject, results] of Object.entries(overallResults.bySubject)) {
      console.log(`\n${subject}:`);
      for (const [difficulty, stats] of Object.entries(results.byDifficulty)) {
        console.log(`  ${difficulty.padEnd(8)}: ${stats.existing} existing + ${stats.generated} generated${stats.failed ? ` (${stats.failed} failed)` : ''}`);
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('');

    if (overallResults.totalGenerated > 0) {
      console.log('🎉 Question generation complete!');
      console.log(`Generated ${overallResults.totalGenerated} new questions using AI.`);
    } else {
      console.log('ℹ️  No new questions were needed. Database is sufficiently populated.');
    }

    if (overallResults.totalFailed > 0) {
      console.log(`\n⚠️  Warning: ${overallResults.totalFailed} questions failed to generate.`);
      console.log('This may be due to API limits or connection issues.');
    }

    console.log('');

  } catch (error) {
    console.error('\n❌ Error generating questions:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Allow command-line subject specification
const args = process.argv.slice(2);
if (args.length > 0) {
  const selectedSubjects = args.map(s => s.toUpperCase()).filter(s => subjects.includes(s));
  if (selectedSubjects.length > 0) {
    subjects.length = 0;
    subjects.push(...selectedSubjects);
  }
}

// Run the generator
generateQuestionsWithAI().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
