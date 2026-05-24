import mongoose, { Schema, Document } from 'mongoose';

// ─── Question Model ───────────────────────────────────────

export interface IQuestion extends Document {
  text: string;
  options: string[];
  correctAnswer: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

const QuestionSchema = new Schema<IQuestion>({
  text: { type: String, required: true },
  options: [{ type: String, required: true }],
  correctAnswer: { type: String, required: true },
  category: { type: String, default: 'general' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
});

export const Question = mongoose.model<IQuestion>('Question', QuestionSchema);

// ─── Player Model ─────────────────────────────────────────

export interface IPlayer {
  playerId: string;
  playerName: string;
  score: number;
  correctAnswers: number;
  answeredQuestions: string[];
  joinedAt: Date;
}

const PlayerSchema = new Schema<IPlayer>({
  playerId: { type: String, required: true },
  playerName: { type: String, required: true },
  score: { type: Number, default: 0 },
  correctAnswers: { type: Number, default: 0 },
  answeredQuestions: [{ type: String }],
  joinedAt: { type: Date, default: Date.now },
});

// ─── Room Model ───────────────────────────────────────────

export interface IRoom extends Document {
  roomId: string;
  roomCode: string;
  roomName: string;
  hostId: string;
  status: 'waiting' | 'in_progress' | 'finished';
  players: IPlayer[];
  questions: string[];
  currentQuestionIndex: number;
  createdAt: Date;
  startedAt?: Date;
  finishedAt?: Date;
}

const RoomSchema = new Schema<IRoom>({
  roomId: { type: String, required: true, unique: true },
  roomCode: { type: String, required: true, unique: true },
  roomName: { type: String, required: true },
  hostId: { type: String, required: true },
  status: { type: String, enum: ['waiting', 'in_progress', 'finished'], default: 'waiting' },
  players: [PlayerSchema],
  questions: [{ type: String }],
  currentQuestionIndex: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  startedAt: { type: Date },
  finishedAt: { type: Date },
});

export const Room = mongoose.model<IRoom>('Room', RoomSchema);
