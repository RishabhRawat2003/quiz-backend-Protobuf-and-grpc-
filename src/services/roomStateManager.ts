import { ServerWritableStream } from '@grpc/grpc-js';

interface StreamEntry {
  stream: ServerWritableStream<any, any>;
  playerId: string;
}

class RoomStateManager {
  // roomId -> list of leaderboard streams
  private leaderboardStreams: Map<string, StreamEntry[]> = new Map();
  // roomId -> list of room event streams
  private roomEventStreams: Map<string, StreamEntry[]> = new Map();
  // roomId -> list of question streams
  private questionStreams: Map<string, StreamEntry[]> = new Map();
  // roomId -> question timer
  private questionTimers: Map<string, NodeJS.Timeout> = new Map();

  // ─── Leaderboard Streams ───────────────────────────────

  addLeaderboardStream(roomId: string, playerId: string, stream: ServerWritableStream<any, any>) {
    if (!this.leaderboardStreams.has(roomId)) {
      this.leaderboardStreams.set(roomId, []);
    }
    this.leaderboardStreams.get(roomId)!.push({ stream, playerId });
  }

  removeLeaderboardStream(roomId: string, playerId: string) {
    const streams = this.leaderboardStreams.get(roomId);
    if (streams) {
      this.leaderboardStreams.set(roomId, streams.filter(s => s.playerId !== playerId));
    }
  }

  broadcastLeaderboard(roomId: string, leaderboard: any) {
    const streams = this.leaderboardStreams.get(roomId) || [];
    const dead: string[] = [];
    for (const { stream, playerId } of streams) {
      try {
        stream.write(leaderboard);
      } catch {
        dead.push(playerId);
      }
    }
    dead.forEach(id => this.removeLeaderboardStream(roomId, id));
  }

  endLeaderboardStreams(roomId: string) {
    const streams = this.leaderboardStreams.get(roomId) || [];
    streams.forEach(({ stream }) => {
      try { stream.end(); } catch {}
    });
    this.leaderboardStreams.delete(roomId);
  }

  // ─── Room Event Streams ────────────────────────────────

  addRoomEventStream(roomId: string, playerId: string, stream: ServerWritableStream<any, any>) {
    if (!this.roomEventStreams.has(roomId)) {
      this.roomEventStreams.set(roomId, []);
    }
    this.roomEventStreams.get(roomId)!.push({ stream, playerId });
  }

  removeRoomEventStream(roomId: string, playerId: string) {
    const streams = this.roomEventStreams.get(roomId);
    if (streams) {
      this.roomEventStreams.set(roomId, streams.filter(s => s.playerId !== playerId));
    }
  }

  broadcastRoomEvent(roomId: string, event: any) {
    const streams = this.roomEventStreams.get(roomId) || [];
    const dead: string[] = [];
    for (const { stream, playerId } of streams) {
      try {
        stream.write(event);
      } catch {
        dead.push(playerId);
      }
    }
    dead.forEach(id => this.removeRoomEventStream(roomId, id));
  }

  endRoomEventStreams(roomId: string) {
    const streams = this.roomEventStreams.get(roomId) || [];
    streams.forEach(({ stream }) => {
      try { stream.end(); } catch {}
    });
    this.roomEventStreams.delete(roomId);
  }

  // ─── Question Streams ──────────────────────────────────

  addQuestionStream(roomId: string, playerId: string, stream: ServerWritableStream<any, any>) {
    if (!this.questionStreams.has(roomId)) {
      this.questionStreams.set(roomId, []);
    }
    this.questionStreams.get(roomId)!.push({ stream, playerId });
  }

  broadcastQuestion(roomId: string, question: any) {
    const streams = this.questionStreams.get(roomId) || [];
    const dead: string[] = [];
    for (const { stream, playerId } of streams) {
      try {
        stream.write(question);
      } catch {
        dead.push(playerId);
      }
    }
    dead.forEach(id => this.removeQuestionStream(roomId, id));
  }

  removeQuestionStream(roomId: string, playerId: string) {
    const streams = this.questionStreams.get(roomId);
    if (streams) {
      this.questionStreams.set(roomId, streams.filter(s => s.playerId !== playerId));
    }
  }

  endQuestionStreams(roomId: string) {
    const streams = this.questionStreams.get(roomId) || [];
    streams.forEach(({ stream }) => {
      try { stream.end(); } catch {}
    });
    this.questionStreams.delete(roomId);
  }

  getQuestionStreamCount(roomId: string): number {
    return (this.questionStreams.get(roomId) || []).length;
  }

  // ─── Timers ───────────────────────────────────────────

  setQuestionTimer(roomId: string, timer: NodeJS.Timeout) {
    this.clearQuestionTimer(roomId);
    this.questionTimers.set(roomId, timer);
  }

  clearQuestionTimer(roomId: string) {
    const existing = this.questionTimers.get(roomId);
    if (existing) {
      clearTimeout(existing);
      this.questionTimers.delete(roomId);
    }
  }
}

export const roomStateManager = new RoomStateManager();
