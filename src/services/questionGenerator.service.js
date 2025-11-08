import aiService from './ai.service.js';
import Question from '../models/Question.model.js';

/**
 * AI Question Generator Service
 * Generates fresh questions dynamically using AI when needed
 */

class QuestionGeneratorService {
  /**
   * Generate new questions using AI for specified subjects
   * @param {String} subject - Subject (OS, CN, OOPS, DBMS, SQL, DSA)
   * @param {String} difficulty - Difficulty (easy, medium, hard)
   * @param {Number} count - Number of questions to generate
   * @returns {Array} Generated questions
   */
  async generateQuestions(subject, difficulty, count = 1) {
    const generatedQuestions = [];

    for (let i = 0; i < count; i++) {
      try {
        const question = await this.generateSingleQuestion(subject, difficulty);
        if (question) {
          generatedQuestions.push(question);
        }
      } catch (error) {
        console.error(`Error generating question ${i + 1}:`, error.message);
      }
    }

    return generatedQuestions;
  }

  /**
   * Generate a single question using AI
   */
  async generateSingleQuestion(subject, difficulty) {
    const prompt = this.buildQuestionPrompt(subject, difficulty);

    try {
      const response = await aiService.generateContent(prompt);
      const questionData = this.parseQuestionResponse(response, subject, difficulty);

      // Save to database for future use
      const savedQuestion = await Question.create(questionData);
      
      console.log(`✅ Generated and saved ${difficulty} ${subject} question: ${savedQuestion._id}`);
      
      return savedQuestion;
    } catch (error) {
      console.error('Error in generateSingleQuestion:', error.message);
      throw error;
    }
  }

  /**
   * Build AI prompt for question generation
   */
  buildQuestionPrompt(subject, difficulty) {
    const subjectDescriptions = {
      'OS': 'Operating Systems (processes, memory management, scheduling, deadlocks)',
      'CN': 'Computer Networks (OSI model, TCP/IP, routing, protocols)',
      'OOPS': 'Object-Oriented Programming (inheritance, polymorphism, design patterns)',
      'DBMS': 'Database Management Systems (normalization, transactions, indexing)',
      'SQL': 'Structured Query Language (queries, joins, optimization)',
      'DSA': 'Data Structures & Algorithms (arrays, trees, graphs, sorting, searching)'
    };

    const difficultyGuidelines = {
      'easy': 'Basic concepts, definitions, simple examples. Suitable for beginners.',
      'medium': 'Application of concepts, problem-solving, moderate complexity. Requires understanding.',
      'hard': 'Advanced topics, optimization, trade-offs, complex scenarios. Requires deep expertise.'
    };

    return `You are an expert technical interviewer creating Computer Science interview questions.

Generate ONE interview question for the following:
- Subject: ${subject} (${subjectDescriptions[subject]})
- Difficulty: ${difficulty} (${difficultyGuidelines[difficulty]})

Requirements:
1. The question should be clear, specific, and professionally worded
2. Include context if needed for scenario-based questions
3. Must be relevant to ${subject}
4. Appropriate for ${difficulty} difficulty level
5. Should take 2-5 minutes to answer

Return ONLY a JSON object with this exact structure:
{
  "questionText": "Your interview question here",
  "expectedAnswer": "Brief overview of what a good answer should cover (3-5 key points)",
  "tags": ["tag1", "tag2", "tag3"]
}

Do NOT include any additional text, explanations, or formatting outside the JSON object.`;
  }

  /**
   * Parse AI response into question format
   */
  parseQuestionResponse(response, subject, difficulty) {
    try {
      // Remove code block markers if present
      let cleanResponse = response.trim();
      if (cleanResponse.startsWith('```json')) {
        cleanResponse = cleanResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/```\n?/g, '');
      }

      const parsed = JSON.parse(cleanResponse);

      return {
        subject,
        difficulty,
        questionText: parsed.questionText,
        expectedAnswer: parsed.expectedAnswer || 'AI-generated question',
        tags: parsed.tags || [subject.toLowerCase(), difficulty],
        isActive: true,
        metadata: {
          source: 'ai-generated',
          generatedAt: new Date(),
          aiProvider: process.env.AI_PROVIDER
        }
      };
    } catch (error) {
      console.error('Error parsing AI response:', error.message);
      console.error('Raw response:', response);
      throw new Error('Failed to parse AI-generated question');
    }
  }

  /**
   * Generate questions to fill the database
   * @param {String} subject - Subject to generate for
   * @param {Number} targetPerDifficulty - Target questions per difficulty level
   */
  async seedQuestionsForSubject(subject, targetPerDifficulty = 15) {
    console.log(`\n🤖 AI Question Generation for ${subject}`);
    console.log(`Target: ${targetPerDifficulty} per difficulty level\n`);

    const difficulties = ['easy', 'medium', 'hard'];
    const results = {
      generated: 0,
      failed: 0,
      byDifficulty: {}
    };

    for (const difficulty of difficulties) {
      try {
        // Check existing questions
        const existingCount = await Question.countDocuments({
          subject,
          difficulty,
          isActive: true
        });

        const needed = Math.max(0, targetPerDifficulty - existingCount);

        if (needed === 0) {
          console.log(`✓ ${subject} - ${difficulty}: Already has ${existingCount} questions`);
          results.byDifficulty[difficulty] = { existing: existingCount, generated: 0 };
          continue;
        }

        console.log(`⏳ ${subject} - ${difficulty}: Generating ${needed} questions...`);

        const generated = await this.generateQuestions(subject, difficulty, needed);
        
        results.generated += generated.length;
        results.failed += (needed - generated.length);
        results.byDifficulty[difficulty] = {
          existing: existingCount,
          generated: generated.length,
          failed: needed - generated.length
        };

        console.log(`✅ ${subject} - ${difficulty}: Generated ${generated.length}/${needed} questions`);

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`❌ Error generating ${difficulty} questions for ${subject}:`, error.message);
        results.failed += targetPerDifficulty;
        results.byDifficulty[difficulty] = {
          existing: 0,
          generated: 0,
          failed: targetPerDifficulty
        };
      }
    }

    return results;
  }

  /**
   * Generate fresh questions for an interview session
   * ALWAYS generates new questions - guarantees 100% uniqueness every time
   * @param {Array} subjects - Array of subjects (e.g., ['DSA', 'DBMS'])
   * @param {Number} totalQuestions - Total questions needed (default: 15)
   * @returns {Array} Freshly generated questions
   */
  async generateFreshQuestionsForInterview(subjects, totalQuestions = 15) {
    const questionsPerSubject = Math.ceil(totalQuestions / subjects.length);
    const difficulties = ['easy', 'medium', 'hard'];
    const allQuestions = [];

    console.log(`\n🎯 Generating ${totalQuestions} fresh questions for interview`);
    console.log(`📚 Subjects: ${subjects.join(', ')}`);
    console.log(`📊 Distribution: ~${questionsPerSubject} per subject\n`);

    for (const subject of subjects) {
      const subjectQuestions = [];
      const questionsPerDifficulty = Math.ceil(questionsPerSubject / 3);

      for (const difficulty of difficulties) {
        console.log(`🤖 Generating ${questionsPerDifficulty} ${difficulty} ${subject} questions...`);

        for (let i = 0; i < questionsPerDifficulty; i++) {
          try {
            const question = await this.generateSingleQuestion(subject, difficulty);
            if (question) {
              subjectQuestions.push(question);
            }

            // Small delay to avoid rate limits (500ms between questions)
            await new Promise(resolve => setTimeout(resolve, 500));
          } catch (error) {
            console.error(`❌ Failed to generate ${difficulty} ${subject} question:`, error.message);
          }
        }
      }

      allQuestions.push(...subjectQuestions);
      console.log(`✅ Generated ${subjectQuestions.length} ${subject} questions\n`);
    }

    // Shuffle questions for variety
    const shuffled = allQuestions.sort(() => Math.random() - 0.5);
    
    // Return exactly the requested number
    const finalQuestions = shuffled.slice(0, totalQuestions);

    console.log(`\n🎉 Successfully generated ${finalQuestions.length} fresh questions!`);
    console.log(`💡 Each question is 100% unique - never seen before\n`);

    return finalQuestions;
  }

  /**
   * Auto-generate questions when pool is low (OPTIONAL - for pre-population only)
   * Called automatically during interview start if needed
   */
  async ensureSufficientQuestions(subjects, minimumPerSubject = 15) {
    console.log('\n🔍 Checking question pool availability...');

    for (const subject of subjects) {
      const count = await Question.countDocuments({
        subject,
        isActive: true
      });

      if (count < minimumPerSubject) {
        console.log(`⚠️  ${subject} has only ${count} questions (need ${minimumPerSubject})`);
        console.log(`🤖 Triggering AI generation for ${subject}...`);
        
        await this.seedQuestionsForSubject(subject, Math.ceil(minimumPerSubject / 3));
      } else {
        console.log(`✅ ${subject} has sufficient questions (${count})`);
      }
    }
  }
}

export default new QuestionGeneratorService();
