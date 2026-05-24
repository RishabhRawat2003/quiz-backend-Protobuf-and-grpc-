import {
  ServerUnaryCall,
  ServerWritableStream,
  sendUnaryData,
  status,
} from '@grpc/grpc-js';
import { v4 as uuidv4 } from 'uuid';
import { Room, Question } from '../models/index';
import { roomStateManager } from './roomStateManager';

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function buildLeaderboard(room: any, gameOver = false) {
  const sorted = [...room.players].sort((a: any, b: any) => b.score - a.score);
  const scores = sorted.map((p: any, i: number) => ({
    player_id: p.playerId,
    player_name: p.playerName,
    score: p.score,
    correct_answers: p.correctAnswers,
    rank: i + 1,
  }));
  return {
    scores,
    game_over: gameOver,
    winner_name: gameOver && scores.length > 0 ? scores[0].player_name : '',
  };
}

// ─── CreateRoom ──────────────────────────────────────────────────────────────

export async function createRoom(
  call: ServerUnaryCall<any, any>,
  callback: sendUnaryData<any>
) {
  try {
    const { host_name, room_name } = call.request;
    const roomId = uuidv4();
    const hostId = uuidv4();
    let roomCode = generateRoomCode();

    // Ensure unique room code
    while (await Room.findOne({ roomCode })) {
      roomCode = generateRoomCode();
    }

    const room = new Room({
      roomId,
      roomCode,
      roomName: room_name || `${host_name}'s Room`,
      hostId,
      players: [{
        playerId: hostId,
        playerName: host_name,
        score: 0,
        correctAnswers: 0,
        answeredQuestions: [],
        joinedAt: new Date(),
      }],
      questions: [],
      currentQuestionIndex: 0,
    });

    await room.save();
    callback(null, { success: true, room_id: roomId, room_code: roomCode, host_id: hostId, message: 'Room created!' });
  } catch (err) {
    callback({ code: status.INTERNAL, message: 'Failed to create room' });
  }
}

// ─── JoinRoom ────────────────────────────────────────────────────────────────

export async function joinRoom(
  call: ServerUnaryCall<any, any>,
  callback: sendUnaryData<any>
) {
  try {
    const { player_name, room_code } = call.request;
    const room = await Room.findOne({ roomCode: room_code.toUpperCase() });

    if (!room) return callback({ code: status.NOT_FOUND, message: 'Room not found' });
    if (room.status !== 'waiting') return callback({ code: status.FAILED_PRECONDITION, message: 'Game already started' });

    const playerId = uuidv4();
    room.players.push({
      playerId,
      playerName: player_name,
      score: 0,
      correctAnswers: 0,
      answeredQuestions: [],
      joinedAt: new Date(),
    });
    await room.save();

    // Broadcast join event
    roomStateManager.broadcastRoomEvent(room.roomId, {
      event_type: 'PLAYER_JOINED',
      player_name,
      player_count: room.players.length,
      message: `${player_name} joined the room!`,
    });

    // Broadcast updated leaderboard
    roomStateManager.broadcastLeaderboard(room.roomId, buildLeaderboard(room));

    callback(null, { success: true, player_id: playerId, room_id: room.roomId, message: `Welcome, ${player_name}!` });
  } catch (err) {
    callback({ code: status.INTERNAL, message: 'Failed to join room' });
  }
}

// ─── StartGame ───────────────────────────────────────────────────────────────

export async function startGame(
  call: ServerUnaryCall<any, any>,
  callback: sendUnaryData<any>
) {
  try {
    const { room_id, host_id } = call.request;
    const room = await Room.findOne({ roomId: room_id });

    if (!room) return callback({ code: status.NOT_FOUND, message: 'Room not found' });
    if (room.hostId !== host_id) return callback({ code: status.PERMISSION_DENIED, message: 'Only host can start game' });
    if (room.status !== 'waiting') return callback({ code: status.FAILED_PRECONDITION, message: 'Game already started' });

    // Pick 10 random questions
    const questions = await Question.aggregate([{ $sample: { size: 10 } }]);
    if (questions.length < 5) return callback({ code: status.FAILED_PRECONDITION, message: 'Not enough questions in database' });

    room.questions = questions.map((q: any) => q._id.toString());
    room.status = 'in_progress';
    room.startedAt = new Date();
    room.currentQuestionIndex = 0;
    await room.save();

    // Broadcast game started event
    roomStateManager.broadcastRoomEvent(room_id, {
      event_type: 'GAME_STARTED',
      player_name: '',
      player_count: room.players.length,
      message: 'Game has started! Get ready...',
    });

    // Start sending questions after short delay
    setTimeout(() => sendNextQuestion(room_id, questions, 0), 3000);

    callback(null, { success: true, message: 'Game started!' });
  } catch (err) {
    callback({ code: status.INTERNAL, message: 'Failed to start game' });
  }
}

// ─── SendNextQuestion (internal) ─────────────────────────────────────────────

async function sendNextQuestion(roomId: string, questions: any[], index: number) {
  if (index >= questions.length) {
    await endGame(roomId);
    return;
  }

  const q = questions[index];
  const questionPayload = {
    question_id: q._id.toString(),
    text: q.text,
    options: q.options,
    question_number: index + 1,
    total_questions: questions.length,
    time_limit_seconds: 20,
  };

  roomStateManager.broadcastQuestion(roomId, questionPayload);

  // Auto advance after 22 seconds
  const timer = setTimeout(() => {
    sendNextQuestion(roomId, questions, index + 1);
  }, 22000);

  roomStateManager.setQuestionTimer(roomId, timer);
}

// ─── EndGame (internal) ──────────────────────────────────────────────────────

async function endGame(roomId: string) {
  const room = await Room.findOne({ roomId });
  if (!room) return;

  room.status = 'finished';
  room.finishedAt = new Date();
  await room.save();

  const leaderboard = buildLeaderboard(room, true);
  roomStateManager.broadcastLeaderboard(roomId, leaderboard);
  roomStateManager.broadcastRoomEvent(roomId, {
    event_type: 'GAME_OVER',
    player_name: leaderboard.winner_name,
    player_count: room.players.length,
    message: `Game over! Winner: ${leaderboard.winner_name}`,
  });

  setTimeout(() => {
    roomStateManager.endQuestionStreams(roomId);
    roomStateManager.endLeaderboardStreams(roomId);
    roomStateManager.endRoomEventStreams(roomId);
  }, 5000);
}

// ─── SubmitAnswer ────────────────────────────────────────────────────────────

export async function submitAnswer(
  call: ServerUnaryCall<any, any>,
  callback: sendUnaryData<any>
) {
  try {
    const { room_id, player_id, question_id, answer } = call.request;
    const room = await Room.findOne({ roomId: room_id });
    if (!room) return callback({ code: status.NOT_FOUND, message: 'Room not found' });

    const question = await Question.findById(question_id);
    if (!question) return callback({ code: status.NOT_FOUND, message: 'Question not found' });

    const player = room.players.find((p: any) => p.playerId === player_id);
    if (!player) return callback({ code: status.NOT_FOUND, message: 'Player not found' });

    // Prevent double answering
    if (player.answeredQuestions.includes(question_id)) {
      return callback(null, {
        correct: false,
        correct_answer: question.correctAnswer,
        points_earned: 0,
        total_score: player.score,
      });
    }

    const correct = answer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
    const points = correct ? 100 : 0;

    player.answeredQuestions.push(question_id);
    if (correct) {
      player.score += points;
      player.correctAnswers += 1;
    }

    await room.save();

    // Broadcast updated leaderboard
    roomStateManager.broadcastLeaderboard(room_id, buildLeaderboard(room));

    callback(null, {
      correct,
      correct_answer: question.correctAnswer,
      points_earned: points,
      total_score: player.score,
    });
  } catch (err) {
    callback({ code: status.INTERNAL, message: 'Failed to submit answer' });
  }
}

// ─── GetGameState ────────────────────────────────────────────────────────────

export async function getGameState(
  call: ServerUnaryCall<any, any>,
  callback: sendUnaryData<any>
) {
  try {
    const { room_id } = call.request;
    const room = await Room.findOne({ roomId: room_id });
    if (!room) return callback({ code: status.NOT_FOUND, message: 'Room not found' });

    const players = [...room.players]
      .sort((a: any, b: any) => b.score - a.score)
      .map((p: any, i: number) => ({
        player_id: p.playerId,
        player_name: p.playerName,
        score: p.score,
        correct_answers: p.correctAnswers,
        rank: i + 1,
      }));

    callback(null, {
      status: room.status.toUpperCase(),
      players,
      room_code: room.roomCode,
      room_name: room.roomName,
      player_count: room.players.length,
    });
  } catch (err) {
    callback({ code: status.INTERNAL, message: 'Failed to get game state' });
  }
}

// ─── StreamQuestions ─────────────────────────────────────────────────────────

export async function streamQuestions(call: ServerWritableStream<any, any>) {
  const { room_id, player_id } = call.request;
  roomStateManager.addQuestionStream(room_id, player_id, call);
  call.on('cancelled', () => roomStateManager.removeQuestionStream(room_id, player_id));
}

// ─── WatchLeaderboard ────────────────────────────────────────────────────────

export async function watchLeaderboard(call: ServerWritableStream<any, any>) {
  const { room_id, player_id } = call.request;

  // Send current leaderboard immediately
  const room = await Room.findOne({ roomId: room_id });
  if (room) {
    call.write(buildLeaderboard(room, room.status === 'finished'));
  }

  roomStateManager.addLeaderboardStream(room_id, player_id, call);
  call.on('cancelled', () => roomStateManager.removeLeaderboardStream(room_id, player_id));
}

// ─── WatchRoomEvents ─────────────────────────────────────────────────────────

export async function watchRoomEvents(call: ServerWritableStream<any, any>) {
  const { room_id, player_id } = call.request;
  roomStateManager.addRoomEventStream(room_id, player_id, call);
  call.on('cancelled', () => roomStateManager.removeRoomEventStream(room_id, player_id));
}
