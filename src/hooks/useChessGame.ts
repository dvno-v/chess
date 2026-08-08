"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Chess, type Square, type Move } from "chess.js";
import { summarizeMaterial } from "@/lib/chess/material";

export type GameStatus =
  | "playing"
  | "checkmate"
  | "stalemate"
  | "draw"
  | "insufficient-material"
  | "threefold-repetition";

export interface MoveInput {
  from: string;
  to: string;
  promotion?: string;
}

export function useChessGame() {
  const gameRef = useRef(new Chess());
  const [fen, setFen] = useState(gameRef.current.fen());
  const [history, setHistory] = useState<Move[]>([]);

  const sync = useCallback(() => {
    setFen(gameRef.current.fen());
    setHistory(gameRef.current.history({ verbose: true }));
  }, []);

  const reset = useCallback(
    (startFen?: string) => {
      gameRef.current = startFen ? new Chess(startFen) : new Chess();
      sync();
    },
    [sync],
  );

  const move = useCallback(
    (moveInput: MoveInput): Move | null => {
      try {
        const result = gameRef.current.move(moveInput);
        sync();
        return result;
      } catch {
        return null;
      }
    },
    [sync],
  );

  /** Apply a move given in raw UCI form, e.g. "e2e4" or "e7e8q". */
  const moveUci = useCallback(
    (uci: string) => {
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const promotion = uci.length > 4 ? uci.slice(4) : undefined;
      return move({ from, to, promotion });
    },
    [move],
  );

  /**
   * Replace the game with the result of replaying a list of UCI moves from the
   * start position. Used to apply remote state (e.g. from a synced multiplayer
   * game) while still getting a proper SAN move history out of chess.js.
   */
  const loadFromMoves = useCallback(
    (uciMoves: string[]) => {
      const replayed = new Chess();
      for (const uci of uciMoves) {
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promotion = uci.length > 4 ? uci.slice(4) : undefined;
        replayed.move({ from, to, promotion });
      }
      gameRef.current = replayed;
      sync();
    },
    [sync],
  );

  /** Undo the last half-move (ply). Returns the undone move, or null if there was none. */
  const undo = useCallback((): Move | null => {
    const undone = gameRef.current.undo();
    if (undone) sync();
    return undone;
  }, [sync]);

  const legalMovesFrom = useCallback((square: string): Move[] => {
    return gameRef.current.moves({ square: square as Square, verbose: true });
  }, []);

  const kingSquare = useCallback((color: "w" | "b"): string | null => {
    const board = gameRef.current.board();
    for (const row of board) {
      for (const piece of row) {
        if (piece && piece.type === "k" && piece.color === color) {
          return piece.square;
        }
      }
    }
    return null;
  }, []);

  const material = useMemo(() => summarizeMaterial(history), [history]);

  const status: GameStatus = useMemo(() => {
    const game = gameRef.current;
    if (game.isCheckmate()) return "checkmate";
    if (game.isStalemate()) return "stalemate";
    if (game.isThreefoldRepetition()) return "threefold-repetition";
    if (game.isInsufficientMaterial()) return "insufficient-material";
    if (game.isDraw()) return "draw";
    return "playing";
    // fen changing means the underlying game state changed; re-derive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);

  return {
    fen,
    history,
    turn: gameRef.current.turn(),
    isGameOver: gameRef.current.isGameOver(),
    isCheck: gameRef.current.isCheck(),
    status,
    material,
    move,
    moveUci,
    undo,
    loadFromMoves,
    legalMovesFrom,
    kingSquare,
    reset,
  };
}
