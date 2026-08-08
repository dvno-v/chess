import { ratingToStrength, type StrengthConfig } from "./rating";

const ENGINE_URL = "/stockfish/stockfish-18-lite-single.js";

export type EngineState = "loading" | "ready" | "thinking" | "error";

/** Thin UCI client around the Stockfish WASM worker. */
export class StockfishBot {
  private worker: Worker;
  private uciReady = false;
  private readyWaiters: Array<() => void> = [];
  private pendingBestMove: ((move: string | null) => void) | null = null;
  private searching = false;
  private drainWaiters: Array<() => void> = [];
  private strength: StrengthConfig = ratingToStrength(1320);
  private destroyed = false;

  onStateChange: ((state: EngineState) => void) | null = null;
  onError: ((message: string) => void) | null = null;

  constructor() {
    this.worker = new Worker(ENGINE_URL);
    this.worker.onmessage = (event) => this.handleLine(String(event.data));
    this.worker.onerror = (event) => {
      this.onError?.(event.message || "Stockfish worker failed to load");
      this.onStateChange?.("error");
    };
    this.worker.postMessage("uci");
    this.onStateChange?.("loading");
  }

  private handleLine(line: string) {
    if (line === "uciok") {
      this.uciReady = true;
      this.worker.postMessage("setoption name Ponder value false");
      this.applyStrength();
      this.onStateChange?.("ready");
      this.readyWaiters.forEach((resolve) => resolve());
      this.readyWaiters = [];
      return;
    }
    if (line.startsWith("bestmove")) {
      this.searching = false;
      const move = line.split(" ")[1] ?? null;
      this.pendingBestMove?.(move === "(none)" ? null : move);
      this.pendingBestMove = null;
      this.drainWaiters.forEach((resolve) => resolve());
      this.drainWaiters = [];
      this.onStateChange?.("ready");
    }
  }

  private ready(): Promise<void> {
    if (this.uciReady) return Promise.resolve();
    return new Promise((resolve) => this.readyWaiters.push(resolve));
  }

  /**
   * UCI's "bestmove" carries no request id, so two overlapping searches
   * can't be told apart once both are in flight — the second call's promise
   * could get resolved with the first search's (stale) move. To avoid that,
   * always fully stop and drain any in-progress search before starting a new one.
   */
  private ensureIdle(): Promise<void> {
    if (!this.searching) return Promise.resolve();
    this.worker.postMessage("stop");
    return new Promise((resolve) => this.drainWaiters.push(resolve));
  }

  private applyStrength() {
    if (!this.uciReady) return;
    if (this.strength.useElo) {
      this.worker.postMessage("setoption name UCI_LimitStrength value true");
      this.worker.postMessage(`setoption name UCI_Elo value ${this.strength.rating}`);
    } else {
      this.worker.postMessage("setoption name UCI_LimitStrength value false");
      this.worker.postMessage(`setoption name Skill Level value ${this.strength.skillLevel}`);
    }
  }

  /** Set the bot's approximate playing strength by (Elo-ish) rating. */
  setRating(rating: number) {
    this.strength = ratingToStrength(rating);
    this.applyStrength();
  }

  get currentRating() {
    return this.strength.rating;
  }

  /** Ask the engine for the best move in a position, in UCI form (e.g. "e2e4"). */
  async getBestMove(fen: string): Promise<string | null> {
    await this.ready();
    if (this.destroyed) return null;

    await this.ensureIdle();
    if (this.destroyed) return null;

    this.worker.postMessage(`position fen ${fen}`);
    this.searching = true;
    this.onStateChange?.("thinking");

    return new Promise((resolve) => {
      this.pendingBestMove = resolve;
      const { depth, moveTimeMs } = this.strength;
      this.worker.postMessage(`go depth ${depth} movetime ${moveTimeMs}`);
    });
  }

  destroy() {
    this.destroyed = true;
    this.pendingBestMove = null;
    this.drainWaiters.forEach((resolve) => resolve());
    this.drainWaiters = [];
    try {
      this.worker.postMessage("quit");
    } catch {
      // ignore
    }
    this.worker.terminate();
  }
}
