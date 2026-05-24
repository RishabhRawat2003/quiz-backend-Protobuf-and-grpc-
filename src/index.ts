import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import mongoose from 'mongoose';
import path from 'path';
import dotenv from 'dotenv';
import {
  createRoom,
  joinRoom,
  startGame,
  submitAnswer,
  getGameState,
  streamQuestions,
  watchLeaderboard,
  watchRoomEvents,
} from './services/quizService';

dotenv.config();

const PROTO_PATH = path.join(__dirname, 'proto', 'quiz.proto');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/quizbattle';
const GRPC_PORT = process.env.GRPC_PORT || '50051';

// Load proto
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const proto = grpc.loadPackageDefinition(packageDef) as any;

// Create gRPC server
const server = new grpc.Server();

server.addService(proto.quiz.QuizService.service, {
  CreateRoom: createRoom,
  JoinRoom: joinRoom,
  StartGame: startGame,
  SubmitAnswer: submitAnswer,
  GetGameState: getGameState,
  StreamQuestions: streamQuestions,
  WatchLeaderboard: watchLeaderboard,
  WatchRoomEvents: watchRoomEvents,
});

async function main() {
  // Connect to MongoDB
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err);
    process.exit(1);
  }

  // Start gRPC server
  server.bindAsync(
    `0.0.0.0:${GRPC_PORT}`,
    grpc.ServerCredentials.createInsecure(),
    (err, port) => {
      if (err) {
        console.error('❌ gRPC server failed to start:', err);
        process.exit(1);
      }
      console.log(`🚀 gRPC Quiz Server running on port ${port}`);
      console.log(`📡 Waiting for connections...`);
    }
  );
}

main();
