# Quiz Battle - gRPC Backend

Real-time Quiz Battle backend using **Node.js**, **TypeScript**, **gRPC**, **Protobuf**, and **MongoDB**.

## Setup

```bash
npm install
cp .env.example .env
# Edit .env with your MongoDB URI
```

## Seed Questions

```bash
npx ts-node src/utils/seed.ts
```

## Run in Development

```bash
npm run dev
```

## Build & Run in Production

```bash
npm run build
npm start
```

## gRPC Services

| Method | Type | Description |
|---|---|---|
| `CreateRoom` | Unary | Host creates a quiz room |
| `JoinRoom` | Unary | Player joins with room code |
| `StartGame` | Unary | Host starts the game |
| `SubmitAnswer` | Unary | Player submits an answer |
| `GetGameState` | Unary | Get current room state |
| `StreamQuestions` | Server Stream | Receive questions in real-time |
| `WatchLeaderboard` | Server Stream | Live leaderboard updates |
| `WatchRoomEvents` | Server Stream | Room events (join, start, etc.) |

## Project Structure

```
src/
├── proto/          ← Protobuf schema (quiz.proto)
├── models/         ← MongoDB models (Room, Question)
├── services/       ← gRPC service implementations
│   ├── quizService.ts
│   └── roomStateManager.ts
├── utils/
│   └── seed.ts     ← Seed quiz questions
└── index.ts        ← Server entry point
```
