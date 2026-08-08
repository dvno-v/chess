"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapturedPieces } from "@/components/CapturedPieces";
import { ChessBoardView } from "@/components/ChessBoardView";
import { useChessGame } from "@/hooks/useChessGame";
import { useStockfishBot } from "@/hooks/useStockfishBot";
import { MAX_RATING, MIN_RATING, RATING_PRESETS } from "@/lib/chess/rating";

type ColorChoice = "white" | "black" | "random";
type Color = "white" | "black";

export default function BotGamePage() {
  const [rating, setRating] = useState(1200);
  const [colorChoice, setColorChoice] = useState<ColorChoice>("white");
  const [playerColor, setPlayerColor] = useState<Color>("white");

  const game = useChessGame();
  const { state: engineState, error: engineError, requestMove } = useStockfishBot(rating);

  // Tracks the FEN we've already asked the bot to move in, so that the engine's
  // own ready<->thinking state changes (which happen mid-request) don't cause
  // this effect to re-fire and abandon an in-flight request.
  const requestedFenRef = useRef<string | null>(null);

  const botColor: Color = playerColor === "white" ? "black" : "white";
  const botTurn = (playerColor === "white" ? "b" : "w") as "w" | "b";

  useEffect(() => {
    if (game.status !== "playing") return;
    if (game.turn !== botTurn) return;
    if (engineState === "loading" || engineState === "error") return;
    if (requestedFenRef.current === game.fen) return;

    const fenAtRequest = game.fen;
    requestedFenRef.current = fenAtRequest;

    requestMove(fenAtRequest).then((uciMove) => {
      // Bail if the position moved on (e.g. "New game" reset mid-think).
      if (requestedFenRef.current !== fenAtRequest) return;
      if (uciMove) game.moveUci(uciMove);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.fen, game.turn, game.status, botTurn, engineState]);

  function newGame() {
    const resolved: Color =
      colorChoice === "random" ? (Math.random() < 0.5 ? "white" : "black") : colorChoice;
    setPlayerColor(resolved);
    requestedFenRef.current = null;
    game.reset();
  }

  /** Rewind one full move so it's the human's turn again — undoes the bot's
   * reply too if it already answered, or just cancels its think if not. */
  function takeBack() {
    if (game.history.length === 0) return;
    requestedFenRef.current = null;
    if (game.turn === botTurn) {
      game.undo();
    } else {
      game.undo();
      game.undo();
    }
  }

  const topColor: Color = playerColor === "white" ? "black" : "white";
  const bottomColor: Color = playerColor;
  const trayFor = (color: Color) =>
    color === "white"
      ? {
          pieces: game.material.capturedByWhite,
          color: "black" as const,
          advantage: game.material.advantage > 0 ? game.material.advantage : undefined,
        }
      : {
          pieces: game.material.capturedByBlack,
          color: "white" as const,
          advantage: game.material.advantage < 0 ? -game.material.advantage : undefined,
        };

  const lastMoveEntry = game.history[game.history.length - 1] ?? null;
  const lastMove = lastMoveEntry ? { from: lastMoveEntry.from, to: lastMoveEntry.to } : null;
  const checkedKingSquare = game.isCheck ? game.kingSquare(game.turn) : null;

  const statusMessage = getStatusMessage();

  function getStatusMessage(): string {
    if (engineState === "error") return `Engine failed to load: ${engineError ?? "unknown error"}`;
    if (engineState === "loading") return "Loading engine…";

    if (game.status === "checkmate") {
      const winner = game.turn === "w" ? "Black" : "White";
      const playerWon = (winner === "White" && playerColor === "white") || (winner === "Black" && playerColor === "black");
      return playerWon ? "Checkmate — you win!" : "Checkmate — the bot wins.";
    }
    if (game.status === "stalemate") return "Draw by stalemate.";
    if (game.status === "insufficient-material") return "Draw — insufficient material.";
    if (game.status === "threefold-repetition") return "Draw by repetition.";
    if (game.status === "draw") return "Draw.";

    if (game.turn === botTurn) return "Bot is thinking…";
    return "Your move";
  }

  const movePairs: Array<{ number: number; white?: string; black?: string }> = [];
  game.history.forEach((m, i) => {
    if (i % 2 === 0) {
      movePairs.push({ number: i / 2 + 1, white: m.san });
    } else {
      movePairs[movePairs.length - 1].black = m.san;
    }
  });

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <Link href="/" className="text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100">
            &larr; Home
          </Link>
          <h1 className="text-lg font-semibold">Play vs Bot</h1>
          <div className="w-16" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
          <div>
            <div className="max-w-[560px] mx-auto">
              <CapturedPieces {...trayFor(topColor)} />
            </div>
            <ChessBoardView
              fen={game.fen}
              orientation={playerColor}
              interactive={game.status === "playing" && game.turn !== botTurn && engineState !== "loading"}
              legalMovesFrom={game.legalMovesFrom}
              onUserMove={(m) => !!game.move(m)}
              lastMove={lastMove}
              checkedKingSquare={checkedKingSquare}
            />
            <div className="max-w-[560px] mx-auto">
              <CapturedPieces {...trayFor(bottomColor)} />
            </div>
            <p className="text-center mt-2 text-sm font-medium">{statusMessage}</p>
          </div>

          <div className="flex flex-col gap-6">
            <section>
              <div className="flex items-baseline justify-between mb-1">
                <label htmlFor="rating" className="text-sm font-medium">
                  Bot rating
                </label>
                <span className="text-sm tabular-nums text-neutral-500">{rating}</span>
              </div>
              <input
                id="rating"
                type="range"
                min={MIN_RATING}
                max={MAX_RATING}
                step={25}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {RATING_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => setRating(p.rating)}
                    className="text-xs px-2 py-1 rounded-full border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {rating < 1320 && (
                <p className="text-xs text-neutral-500 mt-2">
                  Below ~1320 the bot&apos;s rating is an approximation (Stockfish only supports Elo limiting down to
                  1320 natively).
                </p>
              )}
            </section>

            <section>
              <p className="text-sm font-medium mb-1">Play as</p>
              <div className="flex gap-1.5">
                {(["white", "black", "random"] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setColorChoice(c)}
                    className={`text-xs px-2.5 py-1.5 rounded-md border capitalize ${
                      colorChoice === c
                        ? "border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                        : "border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </section>

            <div className="flex gap-2">
              <button
                onClick={newGame}
                className="flex-1 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 py-2 text-sm font-medium hover:opacity-90"
              >
                New game
              </button>
              <button
                onClick={takeBack}
                disabled={game.history.length === 0}
                className="flex-1 rounded-md border border-neutral-300 dark:border-neutral-700 py-2 text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Take back
              </button>
            </div>

            <section>
              <p className="text-sm font-medium mb-2">Moves</p>
              <div className="text-sm max-h-64 overflow-y-auto rounded-md border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800">
                {movePairs.length === 0 && <p className="p-2 text-neutral-400">No moves yet.</p>}
                {movePairs.map((row) => (
                  <div key={row.number} className="grid grid-cols-[2rem_1fr_1fr] gap-2 px-2 py-1">
                    <span className="text-neutral-400">{row.number}.</span>
                    <span>{row.white}</span>
                    <span>{row.black ?? ""}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
