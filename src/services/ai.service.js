import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';

class AIService {
  constructor() {
    // Primary provider for question generation
    this.provider = process.env.AI_PROVIDER || 'gemini';
    // Provider for answer evaluation (defaults to primary provider)
    this.evalProvider = process.env.ANSWER_EVAL_PROVIDER || this.provider;
    
    console.log('🤖 AI Service initialized:');
    console.log(`   Questions: ${this.provider.toUpperCase()}`);
    console.log(`   Evaluation: ${this.evalProvider.toUpperCase()}`);
    
    // Initialize Gemini
    if (process.env.GEMINI_API_KEY) {
      try {
        this.gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        this.geminiModel = this.gemini.getGenerativeModel({ model: 'gemini-pro' });
        console.log('   ✅ Gemini initialized');
      } catch (error) {
        console.error('   ❌ Gemini initialization failed:', error.message);
      }
    } else {
      console.log('   ⚠️  Gemini API key not found');
    }
    
    // Initialize OpenAI
    if (process.env.OPENAI_API_KEY) {
      try {
        this.openai = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY
        });
        console.log('   ✅ OpenAI initialized');
      } catch (error) {
        console.error('   ❌ OpenAI initialization failed:', error.message);
      }
    } else {
      console.log('   ⚠️  OpenAI API key not found');
    }
  }

  /**
   * Get provider for specific task (questions vs evaluation)
   */
  getProviderForTask(task = 'question') {
    if (task === 'evaluation' || task === 'eval') {
      return this.evalProvider;
    }
    return this.provider;
  }

  /**
   * Generate AI response using configured provider
   */
  async generateResponse(prompt, temperature = 0.7, task = 'question') {
    try {
      const providerToUse = this.getProviderForTask(task);
      
      console.log(`🎯 Using provider: ${providerToUse} for task: ${task}`);
      console.log(`   Gemini available: ${!!this.gemini}, Model: ${!!this.geminiModel}`);
      console.log(`   OpenAI available: ${!!this.openai}`);
      
      if (providerToUse === 'gemini' && this.gemini && this.geminiModel) {
        return await this._generateWithGemini(prompt, temperature);
      } else if (providerToUse === 'openai' && this.openai) {
        return await this._generateWithOpenAI(prompt, temperature);
      } else {
        const errorMsg = `No AI provider configured. Provider: ${providerToUse}, Gemini: ${!!this.gemini}, GeminiModel: ${!!this.geminiModel}, OpenAI: ${!!this.openai}`;
        console.error('❌', errorMsg);
        throw new Error(errorMsg);
      }
    } catch (error) {
      console.error('AI Generation Error:', error);
      throw new Error(`AI service error: ${error.message}`);
    }
  }

  async _generateWithGemini(prompt, temperature) {
    const result = await this.geminiModel.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens: 2048,
      }
    });
    
    const response = await result.response;
    return response.text();
  }

  async _generateWithOpenAI(prompt, temperature) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo', // Using GPT-3.5 which is cheaper and covered by free credits
        messages: [{ role: 'user', content: prompt }],
        temperature,
        max_tokens: 2048
      });
      
      return completion.choices[0].message.content;
    } catch (error) {
      console.error('OpenAI API Error:', error.message);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
      throw error;
    }
  }

  /**
   * Evaluate interview answer using AI
   */
  async evaluateAnswer(question, answer, subject, difficulty) {
    const prompt = `
You are an expert technical interviewer evaluating a candidate's answer to a ${subject} question.

QUESTION (${difficulty} difficulty):
${question}

CANDIDATE'S ANSWER:
${answer}

Evaluate this answer comprehensively and provide feedback in the following JSON format:
{
  "score": <number 0-100>,
  "technicalAccuracy": <number 0-100>,
  "communication": <number 0-100>,
  "confidence": <number 0-100>,
  "strengths": [<list of strengths>],
  "weaknesses": [<list of weaknesses>],
  "suggestions": [<specific improvement suggestions>],
  "keyPointsCovered": [<important points covered>],
  "missedPoints": [<important points missed>],
  "overallComment": "<2-3 sentence overall assessment>"
}

Be fair but constructive. Consider:
- Technical accuracy and depth of understanding
- Clarity of explanation and communication skills
- Completeness of the answer relative to difficulty level
- Practical examples or real-world applications mentioned
- Common misconceptions avoided or fallen into

Return ONLY valid JSON, no additional text.
`.trim();

    try {
      // Use evaluation provider for answer evaluation
      const response = await this.generateResponse(prompt, 0.5, 'evaluation');
      
      // Extract JSON from response (handle markdown code blocks)
      let jsonStr = response.trim();
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```\n?$/g, '');
      }
      
      const evaluation = JSON.parse(jsonStr);
      
      // Validate required fields
      if (!evaluation.score || !evaluation.strengths || !evaluation.weaknesses) {
        throw new Error('Invalid evaluation format');
      }
      
      return evaluation;
    } catch (error) {
      console.error('Evaluation parsing error:', error);
      
      // Fallback evaluation if AI fails
      return {
        score: 70,
        technicalAccuracy: 70,
        communication: 70,
        confidence: 70,
        strengths: ['Attempted to answer the question'],
        weaknesses: ['Evaluation temporarily unavailable'],
        suggestions: ['Please review the correct answer'],
        keyPointsCovered: [],
        missedPoints: [],
        overallComment: 'Answer received. Detailed evaluation temporarily unavailable.'
      };
    }
  }

  /**
   * Generate a follow-up question based on answer
   */
  async generateFollowUp(originalQuestion, answer, subject) {
    const prompt = `
You are an interviewer conducting a ${subject} technical interview.

Original question: ${originalQuestion}
Candidate's answer: ${answer}

Based on the candidate's answer, generate ONE insightful follow-up question that:
1. Probes deeper into their understanding
2. Tests practical application of the concept
3. Explores edge cases or related topics

Return ONLY the follow-up question text, nothing else.
`.trim();

    try {
      const followUp = await this.generateResponse(prompt, 0.7);
      return followUp.trim();
    } catch (error) {
      console.error('Follow-up generation error:', error);
      return null;
    }
  }

  /**
   * Generate final interview feedback
   */
  async generateFinalFeedback(session) {
    const { answers, subjects, overallScore, scoresBySubject } = session;
    
    const answersSummary = answers.map((a, i) => 
      `Q${i+1}: Score ${a.aiFeedback?.score || 0}/100`
    ).join('\n');
    
    const subjectScores = scoresBySubject.map(s => 
      `${s.subject}: ${s.score}/100`
    ).join(', ');

    const prompt = `
You are providing final feedback for a technical interview covering ${subjects.join(', ')}.

INTERVIEW SUMMARY:
- Overall Score: ${overallScore}/100
- Subject Scores: ${subjectScores}
- Questions answered: ${answers.length}

INDIVIDUAL QUESTION PERFORMANCE:
${answersSummary}

Provide comprehensive final feedback in the following JSON format:
{
  "overallStrengths": [<3-5 major strengths across the interview>],
  "overallWeaknesses": [<3-5 areas needing improvement>],
  "recommendedTopics": [<5-7 specific topics to study next>],
  "nextSteps": [<3-5 actionable next steps for improvement>],
  "performanceComparison": "<1 paragraph comparing to typical candidates>"
}

Be encouraging but honest. Focus on actionable advice.

Return ONLY valid JSON, no additional text.
`.trim();

    try {
      const response = await this.generateResponse(prompt, 0.6);
      
      let jsonStr = response.trim();
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```\n?$/g, '');
      }
      
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error('Final feedback generation error:', error);
      
      return {
        overallStrengths: ['Completed the interview'],
        overallWeaknesses: ['Areas for improvement identified'],
        recommendedTopics: subjects,
        nextSteps: ['Review weak areas', 'Practice more questions'],
        performanceComparison: 'Keep practicing to improve your performance.'
      };
    }
  }

  /**
   * Transcribe audio (placeholder - integrate with Whisper API or similar)
   */
  async transcribeAudio(audioBuffer) {
    // TODO: Implement audio transcription using OpenAI Whisper or similar
    // For now, return placeholder
    return 'Audio transcription not yet implemented';
  }

  /**
   * Generate content using AI (for question generation, etc.)
   * @param {String} prompt - The prompt to send to AI
   * @param {Number} temperature - Temperature for generation (0-1)
   * @returns {String} Generated content
   */
  async generateContent(prompt, temperature = 0.8) {
    return await this.generateResponse(prompt, temperature);
  }
}

// Singleton instance
const aiService = new AIService();

export default aiService;
