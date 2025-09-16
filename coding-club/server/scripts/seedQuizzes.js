const mongoose = require('mongoose');
const Quiz = require('../models/Quiz');
require('dotenv').config();

const sampleQuizzes = [
  {
    question: "What is the time complexity of binary search?",
    options: ["O(n)", "O(log n)", "O(n²)", "O(1)"],
    correctAnswer: 1,
    difficulty: "medium",
    category: "algorithms",
    points: 15,
    explanation: "Binary search divides the search space in half with each comparison, resulting in O(log n) time complexity."
  },
  {
    question: "Which JavaScript method is used to add elements to the end of an array?",
    options: ["push()", "pop()", "shift()", "unshift()"],
    correctAnswer: 0,
    difficulty: "easy",
    category: "javascript",
    points: 10,
    explanation: "The push() method adds one or more elements to the end of an array and returns the new length."
  },
  {
    question: "What does CSS stand for?",
    options: ["Computer Style Sheets", "Creative Style Sheets", "Cascading Style Sheets", "Colorful Style Sheets"],
    correctAnswer: 2,
    difficulty: "easy",
    category: "web-development",
    points: 10,
    explanation: "CSS stands for Cascading Style Sheets, used for styling HTML documents."
  },
  {
    question: "In Python, which data structure is ordered and changeable?",
    options: ["Tuple", "Set", "List", "Dictionary"],
    correctAnswer: 2,
    difficulty: "easy",
    category: "python",
    points: 10,
    explanation: "Lists in Python are ordered and changeable (mutable), allowing modification after creation."
  },
  {
    question: "What is the worst-case time complexity of QuickSort?",
    options: ["O(n log n)", "O(n²)", "O(n)", "O(log n)"],
    correctAnswer: 1,
    difficulty: "hard",
    category: "algorithms",
    points: 20,
    explanation: "QuickSort has O(n²) worst-case complexity when the pivot is always the smallest or largest element."
  },
  {
    question: "Which HTTP status code indicates 'Not Found'?",
    options: ["200", "404", "500", "302"],
    correctAnswer: 1,
    difficulty: "easy",
    category: "web-development",
    points: 10,
    explanation: "HTTP status code 404 indicates that the requested resource was not found on the server."
  },
  {
    question: "What is a stack data structure?",
    options: ["FIFO (First In, First Out)", "LIFO (Last In, First Out)", "Random access", "Sorted order"],
    correctAnswer: 1,
    difficulty: "medium",
    category: "data-structures",
    points: 15,
    explanation: "A stack follows LIFO principle where the last element added is the first one to be removed."
  },
  {
    question: "In Java, which keyword is used to inherit from a class?",
    options: ["implements", "extends", "inherits", "super"],
    correctAnswer: 1,
    difficulty: "medium",
    category: "java",
    points: 15,
    explanation: "The 'extends' keyword is used in Java to inherit properties and methods from a parent class."
  },
  {
    question: "What is the space complexity of merge sort?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
    correctAnswer: 2,
    difficulty: "hard",
    category: "algorithms",
    points: 20,
    explanation: "Merge sort requires O(n) additional space for the temporary arrays used during the merge process."
  },
  {
    question: "Which of the following is NOT a JavaScript primitive data type?",
    options: ["string", "number", "object", "boolean"],
    correctAnswer: 2,
    difficulty: "medium",
    category: "javascript",
    points: 15,
    explanation: "Object is not a primitive data type in JavaScript. Primitives include string, number, boolean, undefined, null, symbol, and bigint."
  }
];

const seedQuizzes = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing quizzes
    await Quiz.deleteMany({});
    console.log('Cleared existing quizzes');

    // Insert sample quizzes
    const insertedQuizzes = await Quiz.insertMany(sampleQuizzes);
    console.log(`Inserted ${insertedQuizzes.length} sample quizzes`);

    // Assign a random quiz as today's quiz
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const randomIndex = Math.floor(Math.random() * insertedQuizzes.length);
    const todayQuiz = insertedQuizzes[randomIndex];
    
    await Quiz.findByIdAndUpdate(todayQuiz._id, { dateAssigned: today });
    console.log(`Assigned quiz "${todayQuiz.question}" as today's quiz`);

    console.log('Quiz seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding quizzes:', error);
    process.exit(1);
  }
};

// Run the seed function
seedQuizzes();
