import mongoose from 'mongoose';
import { Question } from '../models/index';
import dotenv from 'dotenv';
dotenv.config();

const questions = [
  { text: 'What is the capital of France?', options: ['London', 'Berlin', 'Paris', 'Madrid'], correctAnswer: 'Paris', category: 'geography' },
  { text: 'Which planet is closest to the Sun?', options: ['Venus', 'Mercury', 'Earth', 'Mars'], correctAnswer: 'Mercury', category: 'science' },
  { text: 'What is 15 × 8?', options: ['100', '110', '120', '130'], correctAnswer: '120', category: 'math' },
  { text: 'Who painted the Mona Lisa?', options: ['Van Gogh', 'Picasso', 'Da Vinci', 'Rembrandt'], correctAnswer: 'Da Vinci', category: 'art' },
  { text: 'What year did World War II end?', options: ['1943', '1944', '1945', '1946'], correctAnswer: '1945', category: 'history' },
  { text: 'What is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], correctAnswer: 'Pacific', category: 'geography' },
  { text: 'Which element has the chemical symbol "O"?', options: ['Gold', 'Oxygen', 'Osmium', 'Oganesson'], correctAnswer: 'Oxygen', category: 'science' },
  { text: 'How many sides does a hexagon have?', options: ['5', '6', '7', '8'], correctAnswer: '6', category: 'math' },
  { text: 'What is the fastest land animal?', options: ['Lion', 'Cheetah', 'Leopard', 'Horse'], correctAnswer: 'Cheetah', category: 'science' },
  { text: 'In which country was the first Olympic Games held?', options: ['Italy', 'Greece', 'Egypt', 'Turkey'], correctAnswer: 'Greece', category: 'history' },
  { text: 'What is the smallest country in the world?', options: ['Monaco', 'San Marino', 'Vatican City', 'Liechtenstein'], correctAnswer: 'Vatican City', category: 'geography' },
  { text: 'What does CPU stand for?', options: ['Central Processing Unit', 'Computer Power Unit', 'Core Processing Unit', 'Central Power Unit'], correctAnswer: 'Central Processing Unit', category: 'technology' },
  { text: 'Which language is most spoken natively worldwide?', options: ['English', 'Spanish', 'Hindi', 'Mandarin Chinese'], correctAnswer: 'Mandarin Chinese', category: 'language' },
  { text: 'What is the chemical formula for water?', options: ['H2O2', 'HO2', 'H2O', 'H3O'], correctAnswer: 'H2O', category: 'science' },
  { text: 'How many bones are in the adult human body?', options: ['196', '206', '216', '226'], correctAnswer: '206', category: 'science' },
  { text: 'What is the currency of Japan?', options: ['Yuan', 'Won', 'Yen', 'Ringgit'], correctAnswer: 'Yen', category: 'geography' },
  { text: 'Who wrote "Romeo and Juliet"?', options: ['Charles Dickens', 'William Shakespeare', 'Jane Austen', 'Mark Twain'], correctAnswer: 'William Shakespeare', category: 'literature' },
  { text: 'What is the square root of 144?', options: ['11', '12', '13', '14'], correctAnswer: '12', category: 'math' },
  { text: 'Which country invented the internet?', options: ['UK', 'Japan', 'USA', 'Germany'], correctAnswer: 'USA', category: 'technology' },
  { text: 'What is the tallest mountain in the world?', options: ['K2', 'Mount Everest', 'Kangchenjunga', 'Lhotse'], correctAnswer: 'Mount Everest', category: 'geography' },
];

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/quizbattle';
  await mongoose.connect(uri);
  await Question.deleteMany({});
  await Question.insertMany(questions);
  console.log(`✅ Seeded ${questions.length} questions`);
  await mongoose.disconnect();
}

seed().catch(console.error);
