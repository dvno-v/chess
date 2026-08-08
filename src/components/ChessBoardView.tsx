"use client";

import { useState } from "react";
import { Chessboard } from "react-chessboard";
import type { Move } from "chess.js";

interface LastMove {
  from: string;
  to: string;
}

interface ChessBoardViewProps {
  fen: string;
  orientation: "white" | "black";
  interactive: boolean;
  legalMovesFrom: (square: string) => Move[];
  onUserMove: (move: { from: string; to: string; promotion?: string }) => boolean;
  lastMove: LastMove | null;
  checkedKingSquare: string | null;
}

const PROMOTION_PIECES = [
  { code: "q", label: "Queen" },
  { code: "r", label: "Rook" },
  { code: "b", label: "Bishop" },
  { code: "n", label: "Knight" },
] as const;

export function ChessBoardView({
  fen,
  orientation,
  interactive,
  legalMovesFrom,
  onUserMove,
  lastMove,
  checkedKingSquare,
}: ChessBoardViewProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string } | null>(null);

  const legalTargets = selected ? legalMovesFrom(selected) : [];

  function attemptMove(from: string, to: string): boolean {
    const candidates = legalMovesFrom(from);
    const match = candidates.find((m) => m.to === to);
    if (!match) return false;

    if (match.promotion) {
      setPendingPromotion({ from, to });
      setSelected(null);
      return true;
    }

    const applied = onUserMove({ from, to });
    setSelected(null);
    return applied;
  }

  function handlePieceDrop({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }) {
    if (!interactive || !targetSquare || pendingPromotion) return false;
    return attemptMove(sourceSquare, targetSquare);
  }

  function handleSquareClick({ square }: { square: string }) {
    if (!interactive || pendingPromotion) return;

    if (selected) {
      if (selected === square) {
        setSelected(null);
        return;
      }
      if (attemptMove(selected, square)) return;
    }

    const moves = legalMovesFrom(square);
    setSelected(moves.length > 0 ? square : null);
  }

  function choosePromotion(piece: string) {
    if (!pendingPromotion) return;
    onUserMove({ from: pendingPromotion.from, to: pendingPromotion.to, promotion: piece });
    setPendingPromotion(null);
  }

  const squareStyles: Record<string, React.CSSProperties> = {};

  if (lastMove) {
    squareStyles[lastMove.from] = { background: "rgba(250, 204, 21, 0.35)" };
    squareStyles[lastMove.to] = { background: "rgba(250, 204, 21, 0.35)" };
  }
  if (checkedKingSquare) {
    squareStyles[checkedKingSquare] = { background: "rgba(239, 68, 68, 0.55)" };
  }
  if (selected) {
    squareStyles[selected] = { boxShadow: "inset 0 0 0 3px #4f8ff0" };
    for (const m of legalTargets) {
      squareStyles[m.to] = {
        ...squareStyles[m.to],
        backgroundImage: "radial-gradient(circle, rgba(0,0,0,0.28) 22%, transparent 24%)",
      };
    }
  }

  return (
    <div className="relative w-full max-w-[560px] mx-auto">
      <Chessboard
        options={{
          id: "bot-mode-board",
          position: fen,
          onPieceDrop: handlePieceDrop,
          onSquareClick: handleSquareClick,
          boardOrientation: orientation,
          squareStyles,
          allowDragging: interactive,
        }}
      />
      {pendingPromotion && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg z-10">
          <div className="bg-white dark:bg-neutral-900 rounded-lg p-4 flex gap-2 shadow-xl">
            {PROMOTION_PIECES.map((p) => (
              <button
                key={p.code}
                onClick={() => choosePromotion(p.code)}
                className="px-3 py-2 rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-sm font-medium cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
