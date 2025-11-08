import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Question from '../models/Question.model.js';

dotenv.config();

const sampleQuestions = [
  // Operating Systems - Easy
  {
    subject: 'OS',
    difficulty: 'easy',
    questionText: 'What is an operating system? Explain its primary functions.',
    questionType: 'conceptual',
    tags: ['basics', 'fundamentals', 'introduction'],
    expectedAnswerPoints: [
      'Interface between hardware and user',
      'Resource management',
      'Process management',
      'Memory management',
      'File system management'
    ],
    hints: ['Think about the role OS plays between hardware and applications']
  },
  {
    subject: 'OS',
    difficulty: 'easy',
    questionText: 'Differentiate between process and thread.',
    questionType: 'conceptual',
    tags: ['process', 'thread', 'concurrency'],
    expectedAnswerPoints: [
      'Process is independent execution unit',
      'Thread is lightweight sub-unit of process',
      'Processes have separate memory space',
      'Threads share memory within process'
    ]
  },
  {
    subject: 'OS',
    difficulty: 'easy',
    questionText: 'What is a deadlock? Give a real-world example.',
    questionType: 'conceptual',
    tags: ['deadlock', 'synchronization'],
    expectedAnswerPoints: [
      'Circular wait condition',
      'Resources held and waited',
      'No preemption',
      'Mutual exclusion'
    ]
  },
  {
    subject: 'OS',
    difficulty: 'easy',
    questionText: 'Explain the difference between paging and segmentation.',
    questionType: 'conceptual',
    tags: ['memory', 'paging', 'segmentation']
  },
  {
    subject: 'OS',
    difficulty: 'easy',
    questionText: 'What is virtual memory and why is it needed?',
    questionType: 'conceptual',
    tags: ['memory', 'virtual-memory']
  },

  // Operating Systems - Medium
  {
    subject: 'OS',
    difficulty: 'medium',
    questionText: 'Explain the different CPU scheduling algorithms and their use cases.',
    questionType: 'conceptual',
    tags: ['scheduling', 'cpu', 'algorithms'],
    expectedAnswerPoints: [
      'FCFS - First Come First Serve',
      'SJF - Shortest Job First',
      'Round Robin with time quantum',
      'Priority scheduling',
      'Multilevel queue scheduling'
    ]
  },
  {
    subject: 'OS',
    difficulty: 'medium',
    questionText: 'How does a page replacement algorithm work? Compare LRU and FIFO.',
    questionType: 'conceptual',
    tags: ['paging', 'lru', 'fifo', 'memory']
  },
  {
    subject: 'OS',
    difficulty: 'medium',
    questionText: 'Explain the Producer-Consumer problem and how semaphores solve it.',
    questionType: 'scenario-based',
    tags: ['synchronization', 'semaphore', 'producer-consumer']
  },
  {
    subject: 'OS',
    difficulty: 'medium',
    questionText: 'What is thrashing in operating systems? How can it be prevented?',
    questionType: 'conceptual',
    tags: ['thrashing', 'memory', 'performance']
  },
  {
    subject: 'OS',
    difficulty: 'medium',
    questionText: 'Describe the different states of a process lifecycle.',
    questionType: 'conceptual',
    tags: ['process', 'lifecycle', 'states']
  },

  // Operating Systems - Hard
  {
    subject: 'OS',
    difficulty: 'hard',
    questionText: 'Design a custom memory allocator with fragmentation management.',
    questionType: 'practical',
    tags: ['memory', 'allocator', 'fragmentation', 'design']
  },
  {
    subject: 'OS',
    difficulty: 'hard',
    questionText: 'Implement a solution for the Dining Philosophers problem that avoids deadlock.',
    questionType: 'practical',
    tags: ['deadlock', 'synchronization', 'philosophers']
  },
  {
    subject: 'OS',
    difficulty: 'hard',
    questionText: 'Explain how modern OS implements copy-on-write (COW) and its benefits.',
    questionType: 'conceptual',
    tags: ['memory', 'cow', 'optimization']
  },
  {
    subject: 'OS',
    difficulty: 'hard',
    questionText: 'How would you detect and recover from deadlock in a distributed system?',
    questionType: 'scenario-based',
    tags: ['deadlock', 'distributed', 'recovery']
  },
  {
    subject: 'OS',
    difficulty: 'hard',
    questionText: 'Design a multi-level feedback queue scheduler with aging mechanism.',
    questionType: 'practical',
    tags: ['scheduling', 'design', 'aging']
  },

  // Computer Networks - Easy
  {
    subject: 'CN',
    difficulty: 'easy',
    questionText: 'What is the OSI model? Name and briefly describe each layer.',
    questionType: 'conceptual',
    tags: ['osi', 'fundamentals', 'layers']
  },
  {
    subject: 'CN',
    difficulty: 'easy',
    questionText: 'Differentiate between TCP and UDP protocols.',
    questionType: 'conceptual',
    tags: ['tcp', 'udp', 'protocols']
  },
  {
    subject: 'CN',
    difficulty: 'easy',
    questionText: 'What is an IP address? Explain IPv4 and IPv6.',
    questionType: 'conceptual',
    tags: ['ip', 'addressing', 'ipv4', 'ipv6']
  },
  {
    subject: 'CN',
    difficulty: 'easy',
    questionText: 'Explain what DNS is and how it works.',
    questionType: 'conceptual',
    tags: ['dns', 'protocols']
  },
  {
    subject: 'CN',
    difficulty: 'easy',
    questionText: 'What is a subnet mask and how is it used?',
    questionType: 'conceptual',
    tags: ['subnet', 'networking', 'addressing']
  },

  // Computer Networks - Medium
  {
    subject: 'CN',
    difficulty: 'medium',
    questionText: 'Explain the three-way handshake in TCP connection establishment.',
    questionType: 'conceptual',
    tags: ['tcp', 'handshake', 'connection']
  },
  {
    subject: 'CN',
    difficulty: 'medium',
    questionText: 'How does HTTP/2 improve upon HTTP/1.1? Discuss multiplexing and server push.',
    questionType: 'conceptual',
    tags: ['http', 'http2', 'protocols']
  },
  {
    subject: 'CN',
    difficulty: 'medium',
    questionText: 'What are the differences between hub, switch, and router?',
    questionType: 'conceptual',
    tags: ['devices', 'networking', 'hardware']
  },
  {
    subject: 'CN',
    difficulty: 'medium',
    questionText: 'Explain how NAT (Network Address Translation) works.',
    questionType: 'conceptual',
    tags: ['nat', 'addressing', 'security']
  },
  {
    subject: 'CN',
    difficulty: 'medium',
    questionText: 'Describe the sliding window protocol in data link layer.',
    questionType: 'conceptual',
    tags: ['sliding-window', 'data-link', 'flow-control']
  },

  // Computer Networks - Hard
  {
    subject: 'CN',
    difficulty: 'hard',
    questionText: 'Design a congestion control algorithm for a high-speed network.',
    questionType: 'practical',
    tags: ['congestion', 'design', 'algorithms']
  },
  {
    subject: 'CN',
    difficulty: 'hard',
    questionText: 'Explain BGP routing protocol and how it prevents routing loops.',
    questionType: 'conceptual',
    tags: ['bgp', 'routing', 'protocols']
  },
  {
    subject: 'CN',
    difficulty: 'hard',
    questionText: 'How does QUIC protocol improve upon TCP? Discuss 0-RTT connection establishment.',
    questionType: 'conceptual',
    tags: ['quic', 'protocols', 'optimization']
  },
  {
    subject: 'CN',
    difficulty: 'hard',
    questionText: 'Design a distributed content delivery network (CDN) architecture.',
    questionType: 'practical',
    tags: ['cdn', 'design', 'distributed']
  },
  {
    subject: 'CN',
    difficulty: 'hard',
    questionText: 'Explain how TLS/SSL handshake works and the role of certificates.',
    questionType: 'conceptual',
    tags: ['tls', 'ssl', 'security', 'encryption']
  },

  // OOPS - Easy
  {
    subject: 'OOPS',
    difficulty: 'easy',
    questionText: 'What are the four pillars of Object-Oriented Programming?',
    questionType: 'conceptual',
    tags: ['fundamentals', 'pillars', 'basics']
  },
  {
    subject: 'OOPS',
    difficulty: 'easy',
    questionText: 'Explain encapsulation with a real-world example.',
    questionType: 'conceptual',
    tags: ['encapsulation', 'principles']
  },
  {
    subject: 'OOPS',
    difficulty: 'easy',
    questionText: 'What is the difference between class and object?',
    questionType: 'conceptual',
    tags: ['class', 'object', 'basics']
  },
  {
    subject: 'OOPS',
    difficulty: 'easy',
    questionText: 'Differentiate between method overloading and method overriding.',
    questionType: 'conceptual',
    tags: ['polymorphism', 'overloading', 'overriding']
  },
  {
    subject: 'OOPS',
    difficulty: 'easy',
    questionText: 'What is inheritance? Explain with an example.',
    questionType: 'conceptual',
    tags: ['inheritance', 'principles']
  },

  // OOPS - Medium
  {
    subject: 'OOPS',
    difficulty: 'medium',
    questionText: 'Explain the difference between abstract class and interface.',
    questionType: 'conceptual',
    tags: ['abstract', 'interface', 'design']
  },
  {
    subject: 'OOPS',
    difficulty: 'medium',
    questionText: 'What is composition vs inheritance? When would you use each?',
    questionType: 'conceptual',
    tags: ['composition', 'inheritance', 'design-patterns']
  },
  {
    subject: 'OOPS',
    difficulty: 'medium',
    questionText: 'Explain the SOLID principles with examples.',
    questionType: 'conceptual',
    tags: ['solid', 'principles', 'design']
  },
  {
    subject: 'OOPS',
    difficulty: 'medium',
    questionText: 'What is the diamond problem in multiple inheritance? How is it resolved?',
    questionType: 'conceptual',
    tags: ['inheritance', 'diamond-problem']
  },
  {
    subject: 'OOPS',
    difficulty: 'medium',
    questionText: 'Explain the difference between shallow copy and deep copy.',
    questionType: 'conceptual',
    tags: ['copy', 'memory', 'objects']
  },

  // OOPS - Hard
  {
    subject: 'OOPS',
    difficulty: 'hard',
    questionText: 'Design a parking lot system using OOP principles.',
    questionType: 'practical',
    tags: ['design', 'system-design', 'practical']
  },
  {
    subject: 'OOPS',
    difficulty: 'hard',
    questionText: 'Implement the Observer design pattern for a real-time notification system.',
    questionType: 'practical',
    tags: ['design-patterns', 'observer', 'implementation']
  },
  {
    subject: 'OOPS',
    difficulty: 'hard',
    questionText: 'Explain how virtual functions work internally in C++.',
    questionType: 'conceptual',
    tags: ['virtual', 'vtable', 'polymorphism']
  },
  {
    subject: 'OOPS',
    difficulty: 'hard',
    questionText: 'Design a generic cache system with LRU eviction policy using OOP.',
    questionType: 'practical',
    tags: ['cache', 'lru', 'design', 'generics']
  },
  {
    subject: 'OOPS',
    difficulty: 'hard',
    questionText: 'Implement a thread-safe Singleton pattern with lazy initialization.',
    questionType: 'practical',
    tags: ['singleton', 'thread-safe', 'design-patterns']
  },

  // DBMS - Easy
  {
    subject: 'DBMS',
    difficulty: 'easy',
    questionText: 'What is a database? Differentiate between DBMS and RDBMS.',
    questionType: 'conceptual',
    tags: ['fundamentals', 'basics', 'rdbms']
  },
  {
    subject: 'DBMS',
    difficulty: 'easy',
    questionText: 'Explain the ACID properties of transactions.',
    questionType: 'conceptual',
    tags: ['acid', 'transactions', 'properties']
  },
  {
    subject: 'DBMS',
    difficulty: 'easy',
    questionText: 'What is a primary key and foreign key?',
    questionType: 'conceptual',
    tags: ['keys', 'constraints', 'relationships']
  },
  {
    subject: 'DBMS',
    difficulty: 'easy',
    questionText: 'Differentiate between DELETE, TRUNCATE, and DROP commands.',
    questionType: 'conceptual',
    tags: ['sql', 'commands', 'ddl-dml']
  },
  {
    subject: 'DBMS',
    difficulty: 'easy',
    questionText: 'What is normalization? Explain 1NF, 2NF, 3NF.',
    questionType: 'conceptual',
    tags: ['normalization', 'database-design']
  },

  // DBMS - Medium
  {
    subject: 'DBMS',
    difficulty: 'medium',
    questionText: 'Explain different types of joins with examples.',
    questionType: 'conceptual',
    tags: ['joins', 'sql', 'queries']
  },
  {
    subject: 'DBMS',
    difficulty: 'medium',
    questionText: 'What is indexing? Explain B-tree and hash indexing.',
    questionType: 'conceptual',
    tags: ['indexing', 'btree', 'performance']
  },
  {
    subject: 'DBMS',
    difficulty: 'medium',
    questionText: 'Explain the CAP theorem and its implications.',
    questionType: 'conceptual',
    tags: ['cap', 'distributed', 'theory']
  },
  {
    subject: 'DBMS',
    difficulty: 'medium',
    questionText: 'What are database transactions? Explain isolation levels.',
    questionType: 'conceptual',
    tags: ['transactions', 'isolation', 'concurrency']
  },
  {
    subject: 'DBMS',
    difficulty: 'medium',
    questionText: 'Differentiate between clustered and non-clustered indexes.',
    questionType: 'conceptual',
    tags: ['indexing', 'performance', 'optimization']
  },

  // DBMS - Hard
  {
    subject: 'DBMS',
    difficulty: 'hard',
    questionText: 'Design a database schema for a social media platform like Twitter.',
    questionType: 'practical',
    tags: ['design', 'schema', 'social-media']
  },
  {
    subject: 'DBMS',
    difficulty: 'hard',
    questionText: 'Explain MVCC (Multi-Version Concurrency Control) in PostgreSQL.',
    questionType: 'conceptual',
    tags: ['mvcc', 'concurrency', 'postgresql']
  },
  {
    subject: 'DBMS',
    difficulty: 'hard',
    questionText: 'How would you optimize a slow query? Discuss query execution plans.',
    questionType: 'practical',
    tags: ['optimization', 'performance', 'query-tuning']
  },
  {
    subject: 'DBMS',
    difficulty: 'hard',
    questionText: 'Design a sharding strategy for a high-traffic e-commerce database.',
    questionType: 'practical',
    tags: ['sharding', 'scalability', 'distributed']
  },
  {
    subject: 'DBMS',
    difficulty: 'hard',
    questionText: 'Explain how two-phase commit protocol works in distributed databases.',
    questionType: 'conceptual',
    tags: ['2pc', 'distributed', 'transactions']
  },

  // SQL - Easy
  {
    subject: 'SQL',
    difficulty: 'easy',
    questionText: 'Write a query to select all employees with salary greater than 50000.',
    questionType: 'coding',
    tags: ['select', 'where', 'basics']
  },
  {
    subject: 'SQL',
    difficulty: 'easy',
    questionText: 'How do you create a table with primary key and auto-increment ID?',
    questionType: 'coding',
    tags: ['ddl', 'create', 'primary-key']
  },
  {
    subject: 'SQL',
    difficulty: 'easy',
    questionText: 'Write a query to count the number of employees in each department.',
    questionType: 'coding',
    tags: ['aggregate', 'group-by', 'count']
  },
  {
    subject: 'SQL',
    difficulty: 'easy',
    questionText: 'Explain the difference between WHERE and HAVING clauses.',
    questionType: 'conceptual',
    tags: ['where', 'having', 'filtering']
  },
  {
    subject: 'SQL',
    difficulty: 'easy',
    questionText: 'Write a query to update employee salary by 10% for department IT.',
    questionType: 'coding',
    tags: ['update', 'dml']
  },

  // SQL - Medium
  {
    subject: 'SQL',
    difficulty: 'medium',
    questionText: 'Write a query to find the second highest salary from employees table.',
    questionType: 'coding',
    tags: ['subquery', 'aggregate', 'ranking']
  },
  {
    subject: 'SQL',
    difficulty: 'medium',
    questionText: 'Write a self-join query to find employees and their managers.',
    questionType: 'coding',
    tags: ['self-join', 'joins']
  },
  {
    subject: 'SQL',
    difficulty: 'medium',
    questionText: 'Create a view to show department-wise average salaries.',
    questionType: 'coding',
    tags: ['view', 'aggregate', 'group-by']
  },
  {
    subject: 'SQL',
    difficulty: 'medium',
    questionText: 'Write a query using window functions to calculate running total of sales.',
    questionType: 'coding',
    tags: ['window-functions', 'analytics']
  },
  {
    subject: 'SQL',
    difficulty: 'medium',
    questionText: 'Find employees who earn more than the average salary of their department.',
    questionType: 'coding',
    tags: ['subquery', 'correlated', 'aggregate']
  },

  // SQL - Hard
  {
    subject: 'SQL',
    difficulty: 'hard',
    questionText: 'Write a recursive CTE to traverse an organizational hierarchy.',
    questionType: 'coding',
    tags: ['cte', 'recursive', 'hierarchy']
  },
  {
    subject: 'SQL',
    difficulty: 'hard',
    questionText: 'Find the top 3 products sold in each category by revenue.',
    questionType: 'coding',
    tags: ['window-functions', 'ranking', 'partition']
  },
  {
    subject: 'SQL',
    difficulty: 'hard',
    questionText: 'Write a query to detect gaps in a sequence (missing IDs).',
    questionType: 'coding',
    tags: ['sequence', 'gaps', 'analytics']
  },
  {
    subject: 'SQL',
    difficulty: 'hard',
    questionText: 'Create a pivot query to transform rows to columns for monthly sales.',
    questionType: 'coding',
    tags: ['pivot', 'transformation', 'reporting']
  },
  {
    subject: 'SQL',
    difficulty: 'hard',
    questionText: 'Optimize a query with multiple joins and aggregations for better performance.',
    questionType: 'practical',
    tags: ['optimization', 'performance', 'query-tuning']
  },

  // DSA - Easy
  {
    subject: 'DSA',
    difficulty: 'easy',
    questionText: 'Implement a function to reverse a string.',
    questionType: 'coding',
    tags: ['strings', 'basics', 'arrays']
  },
  {
    subject: 'DSA',
    difficulty: 'easy',
    questionText: 'Find the maximum element in an array.',
    questionType: 'coding',
    tags: ['arrays', 'basics', 'iteration']
  },
  {
    subject: 'DSA',
    difficulty: 'easy',
    questionText: 'Check if a number is prime.',
    questionType: 'coding',
    tags: ['math', 'algorithms', 'basics']
  },
  {
    subject: 'DSA',
    difficulty: 'easy',
    questionText: 'Implement binary search on a sorted array.',
    questionType: 'coding',
    tags: ['binary-search', 'searching', 'arrays']
  },
  {
    subject: 'DSA',
    difficulty: 'easy',
    questionText: 'Find the factorial of a number using recursion.',
    questionType: 'coding',
    tags: ['recursion', 'math', 'basics']
  },

  // DSA - Medium
  {
    subject: 'DSA',
    difficulty: 'medium',
    questionText: 'Detect if a linked list has a cycle.',
    questionType: 'coding',
    tags: ['linked-list', 'two-pointers', 'cycle-detection']
  },
  {
    subject: 'DSA',
    difficulty: 'medium',
    questionText: 'Implement a stack using two queues.',
    questionType: 'coding',
    tags: ['stack', 'queue', 'data-structures']
  },
  {
    subject: 'DSA',
    difficulty: 'medium',
    questionText: 'Find the longest substring without repeating characters.',
    questionType: 'coding',
    tags: ['strings', 'sliding-window', 'hashmap']
  },
  {
    subject: 'DSA',
    difficulty: 'medium',
    questionText: 'Perform level-order traversal of a binary tree.',
    questionType: 'coding',
    tags: ['trees', 'bfs', 'traversal']
  },
  {
    subject: 'DSA',
    difficulty: 'medium',
    questionText: 'Find the kth largest element in an array.',
    questionType: 'coding',
    tags: ['arrays', 'heap', 'selection']
  },

  // DSA - Hard
  {
    subject: 'DSA',
    difficulty: 'hard',
    questionText: 'Implement an LRU cache with O(1) operations.',
    questionType: 'coding',
    tags: ['lru', 'cache', 'design', 'hashmap']
  },
  {
    subject: 'DSA',
    difficulty: 'hard',
    questionText: 'Find the median of two sorted arrays in O(log n) time.',
    questionType: 'coding',
    tags: ['arrays', 'binary-search', 'median']
  },
  {
    subject: 'DSA',
    difficulty: 'hard',
    questionText: 'Serialize and deserialize a binary tree.',
    questionType: 'coding',
    tags: ['trees', 'serialization', 'design']
  },
  {
    subject: 'DSA',
    difficulty: 'hard',
    questionText: 'Find the minimum window substring containing all characters of a pattern.',
    questionType: 'coding',
    tags: ['strings', 'sliding-window', 'optimization']
  },
  {
    subject: 'DSA',
    difficulty: 'hard',
    questionText: 'Implement Dijkstra\'s algorithm for shortest path in a weighted graph.',
    questionType: 'coding',
    tags: ['graphs', 'dijkstra', 'shortest-path']
  }
];

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seed...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB connected');

    // Clear existing questions
    await Question.deleteMany({});
    console.log('🗑️  Cleared existing questions');

    // Insert sample questions
    const insertedQuestions = await Question.insertMany(sampleQuestions);
    console.log(`✅ Inserted ${insertedQuestions.length} questions`);

    // Show breakdown
    const stats = await Question.aggregate([
      {
        $group: {
          _id: { subject: '$subject', difficulty: '$difficulty' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.subject': 1, '_id.difficulty': 1 } }
    ]);

    console.log('\n📊 Question Distribution:');
    stats.forEach(stat => {
      console.log(`  ${stat._id.subject} (${stat._id.difficulty}): ${stat.count}`);
    });

    console.log('\n✅ Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
