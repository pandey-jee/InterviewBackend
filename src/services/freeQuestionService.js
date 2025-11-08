/**
 * FREE Question Service - No AI API costs
 * Uses expanded static question bank with smart rotation
 */

import Question from '../models/Question.model.js';

class FreeQuestionService {
  /**
   * Get questions without AI - 100% free
   * Uses smart rotation to minimize repetition
   */
  async getFreeQuestionsForInterview(subjects, totalQuestions = 15, userId) {
    const allQuestions = [];

    // Try to get questions that user hasn't seen recently (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    for (const subject of subjects) {
      // Get questions user hasn't seen in 30 days
      const unseenQuestions = await Question.find({
        subject,
        isActive: true,
        $or: [
          { 'usage.lastUsedBy': { $ne: userId } },
          { 'usage.lastUsed': { $lt: thirtyDaysAgo } }
        ]
      }).limit(20);

      // If not enough unseen, get any questions
      if (unseenQuestions.length < 10) {
        const anyQuestions = await Question.find({
          subject,
          isActive: true
        }).limit(20);
        
        allQuestions.push(...anyQuestions);
      } else {
        allQuestions.push(...unseenQuestions);
      }
    }

    // Balance difficulty: 5 easy, 5 medium, 5 hard
    const balanced = this.balanceByDifficulty(allQuestions, totalQuestions);
    
    // Shuffle for variety
    const shuffled = balanced.sort(() => Math.random() - 0.5);
    
    return shuffled.slice(0, totalQuestions);
  }

  /**
   * Balance questions by difficulty
   */
  balanceByDifficulty(questions, total) {
    const perDifficulty = Math.ceil(total / 3);
    const easy = questions.filter(q => q.difficulty === 'easy').slice(0, perDifficulty);
    const medium = questions.filter(q => q.difficulty === 'medium').slice(0, perDifficulty);
    const hard = questions.filter(q => q.difficulty === 'hard').slice(0, perDifficulty);
    
    return [...easy, ...medium, ...hard];
  }

  /**
   * Expand question bank by generating variations
   * This runs once to populate database with more questions
   */
  async expandQuestionBank() {
    const subjects = ['OS', 'CN', 'OOPS', 'DBMS', 'SQL', 'DSA'];
    const variations = this.getQuestionVariations();
    
    let added = 0;

    for (const subject of subjects) {
      const subjectVariations = variations[subject] || [];
      
      for (const variation of subjectVariations) {
        try {
          // Check if similar question exists
          const exists = await Question.findOne({
            subject,
            questionText: variation.questionText
          });

          if (!exists) {
            await Question.create({
              ...variation,
              subject,
              isActive: true,
              source: 'manual-expansion',
              metadata: {
                estimatedTimeMinutes: 3,
                category: 'general'
              }
            });
            added++;
          }
        } catch (error) {
          console.error(`Error adding variation:`, error.message);
        }
      }
    }

    console.log(`✅ Added ${added} new question variations`);
    return added;
  }

  /**
   * Manually created question variations (100% free)
   * You can expand this list as much as you want!
   */
  getQuestionVariations() {
    return {
      DSA: [
        // Easy
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is the difference between an array and a linked list?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain the concept of Big O notation.' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is a stack and where is it used?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is a queue and give a real-world example?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is the difference between BFS and DFS?' },
        
        // Medium
        { difficulty: 'medium', questionType: 'problem-solving', questionText: 'How would you detect a cycle in a linked list?' },
        { difficulty: 'medium', questionType: 'problem-solving', questionText: 'Explain how to implement a binary search algorithm.' },
        { difficulty: 'medium', questionType: 'problem-solving', questionText: 'What is the best way to reverse a linked list?' },
        { difficulty: 'medium', questionType: 'problem-solving', questionText: 'How do you find the middle element of a linked list?' },
        { difficulty: 'medium', questionType: 'problem-solving', questionText: 'Explain the merge sort algorithm and its time complexity.' },
        
        // Hard
        { difficulty: 'hard', questionType: 'problem-solving', questionText: 'How would you design a LRU cache with O(1) operations?' },
        { difficulty: 'hard', questionType: 'problem-solving', questionText: 'Explain how to find the longest palindromic substring efficiently.' },
        { difficulty: 'hard', questionType: 'problem-solving', questionText: 'How do you serialize and deserialize a binary tree?' },
        { difficulty: 'hard', questionType: 'problem-solving', questionText: 'Design an algorithm to find the kth largest element in an unsorted array.' },
        { difficulty: 'hard', questionType: 'problem-solving', questionText: 'How would you implement a trie data structure?' }
      ],

      DBMS: [
        // Easy
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is the difference between SQL and NoSQL databases?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain ACID properties in databases.' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is a primary key and why is it important?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is normalization in databases?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain the difference between WHERE and HAVING clauses.' },
        
        // Medium
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What are database indexes and how do they improve performance?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'Explain different types of database joins with examples.' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What is a transaction and how do you ensure data consistency?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'Explain the difference between DELETE, TRUNCATE, and DROP.' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What are stored procedures and their advantages?' },
        
        // Hard
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'How would you design a database schema for a social media platform?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain database sharding and when you would use it.' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'What are the different isolation levels in transactions?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'How do you handle database replication and failover?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain the CAP theorem and its implications.' }
      ],

      OS: [
        // Easy
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is the difference between a process and a thread?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain what is virtual memory.' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is the role of an operating system?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is context switching in operating systems?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain the difference between kernel mode and user mode.' },
        
        // Medium
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What are deadlocks and how can they be prevented?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'Explain different CPU scheduling algorithms.' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What is thrashing in operating systems?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'Explain the producer-consumer problem and its solutions.' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What are semaphores and how are they used?' },
        
        // Hard
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain the banker\'s algorithm for deadlock avoidance.' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'How does memory paging work in detail?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'What are the different page replacement algorithms and their trade-offs?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'How would you design a thread pool?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain the dining philosophers problem and its solutions.' }
      ],

      CN: [
        // Easy
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is the difference between TCP and UDP?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain the OSI model and its layers.' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is an IP address and what are its types?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is DNS and how does it work?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain the difference between HTTP and HTTPS.' },
        
        // Medium
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'How does the three-way handshake in TCP work?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What is the difference between routing and switching?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'Explain how DHCP works to assign IP addresses.' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What are the different types of network topologies?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'How does ARP (Address Resolution Protocol) work?' },
        
        // Hard
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain how BGP routing works in the internet.' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'How would you design a content delivery network (CDN)?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'What are the different congestion control algorithms in TCP?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain how SSL/TLS works for secure communication.' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'How do you implement load balancing in a distributed system?' }
      ],

      OOPS: [
        // Easy
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What are the four main principles of OOP?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is the difference between a class and an object?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'Explain encapsulation with an example.' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is inheritance and why is it useful?' },
        { difficulty: 'easy', questionType: 'conceptual', questionText: 'What is polymorphism in object-oriented programming?' },
        
        // Medium
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What is the difference between abstract class and interface?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'Explain method overloading vs method overriding.' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What are access modifiers and their purposes?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'What is composition vs inheritance?' },
        { difficulty: 'medium', questionType: 'conceptual', questionText: 'Explain the concept of constructor chaining.' },
        
        // Hard
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain SOLID principles with examples.' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'What are design patterns and explain Factory pattern?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'How do you implement the Singleton pattern safely?' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'Explain dependency injection and its benefits.' },
        { difficulty: 'hard', questionType: 'conceptual', questionText: 'What is the difference between deep copy and shallow copy?' }
      ],

      SQL: [
        // Easy
        { difficulty: 'easy', questionType: 'coding', questionText: 'Write a query to select all records from a table called "users".' },
        { difficulty: 'easy', questionType: 'coding', questionText: 'How do you filter records using the WHERE clause?' },
        { difficulty: 'easy', questionType: 'coding', questionText: 'Write a query to count the number of rows in a table.' },
        { difficulty: 'easy', questionType: 'coding', questionText: 'How do you sort results using ORDER BY?' },
        { difficulty: 'easy', questionType: 'coding', questionText: 'Write a query to find unique values using DISTINCT.' },
        
        // Medium
        { difficulty: 'medium', questionType: 'coding', questionText: 'Write a query to join two tables and retrieve related data.' },
        { difficulty: 'medium', questionType: 'coding', questionText: 'How do you group records and calculate aggregates?' },
        { difficulty: 'medium', questionType: 'coding', questionText: 'Write a query to find the second highest salary from an employees table.' },
        { difficulty: 'medium', questionType: 'coding', questionText: 'How do you use subqueries to filter data?' },
        { difficulty: 'medium', questionType: 'coding', questionText: 'Write a query to update multiple records based on a condition.' },
        
        // Hard
        { difficulty: 'hard', questionType: 'coding', questionText: 'Write a query to find employees earning more than their managers.' },
        { difficulty: 'hard', questionType: 'coding', questionText: 'How do you write a recursive CTE to traverse hierarchical data?' },
        { difficulty: 'hard', questionType: 'coding', questionText: 'Write a query to calculate running totals using window functions.' },
        { difficulty: 'hard', questionType: 'coding', questionText: 'How do you find duplicate records and keep only one?' },
        { difficulty: 'hard', questionType: 'coding', questionText: 'Write a query to pivot rows into columns dynamically.' }
      ]
    };
  }
}

export default new FreeQuestionService();
