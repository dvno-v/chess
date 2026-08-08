"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { CapturedPieces } from "@/components/CapturedPieces";
import { ChessBoardView } from "@/components/ChessBoardView";
import { useOnlineGame } from "@/hooks/useOnlineGame";

type Color = "white" | "black";

export default function OnlineGameRoomPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toString().toUpperCase();

  const { game, loading, notFound, error, myColor, whitePresent, blackPresent, bothPresent, makeMove } =
    useOnlineGame(code);

  const [copied, setCopied] = useState(false);
  const inviteUrl = typeof window !== "undefined" ? `${window.location.origin}/play/online/${code}` : "";

  function copyLink() {
    navigator.clipboard.writeText(inviteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
        <p className="text-sm text-neutral-500">Loading game…</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
        <p className="text-sm text-neutral-500">Game &quot;{code}&quot; not found.</p>
        <Link href="/play/online" className="text-sm underline">
          Back to lobby
        </Link>
      </div>
    );
  }

  const orientation: Color = myColor === "black" ? "black" : "white";
  const lastMoveEntry = game.history[game.history.length - 1] ?? null;
  const lastMove = lastMoveEntry ? { from: lastMoveEntry.from, to: lastMoveEntry.to } : null;
  const checkedKingSquare = game.isCheck ? game.kingSquare(game.turn) : null;

  const myTurn = myColor === "white" ? "w" : myColor === "black" ? "b" : null;
  const interactive = bothPresent && game.status === "playing" && myTurn !== null && game.turn === myTurn;

  const topColor: Color = orientation === "white" ? "black" : "white";
  const bottomColor: Color = orientation;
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

  function statusMessage(): string {
    if (!bothPresent) return "Waiting for opponent to join…";

    if (game.status === "checkmate") {
      const winner = game.turn === "w" ? "Black" : "White";
      if (myColor === "spectator" || myColor === null) return `Checkmate — ${winner} wins.`;
      const iWon = (winner === "White" && myColor === "white") || (winner === "Black" && myColor === "black");
      return iWon ? "Checkmate — you win!" : "Checkmate — you lose.";
    }
    if (game.status === "stalemate") return "Draw by stalemate.";
    if (game.status === "insufficient-material") return "Draw — insufficient material.";
    if (game.status === "threefold-repetition") return "Draw by repetition.";
    if (game.status === "draw") return "Draw.";

    if (myColor === "spectator" || myColor === null) return `${game.turn === "w" ? "White" : "Black"} to move.`;
    return game.turn === myTurn ? "Your move" : "Opponent's move";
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
          <h1 className="text-lg font-semibold">Game {code}</h1>
          <div className="w-16" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
          <div>
            <div className="max-w-[560px] mx-auto">
              <CapturedPieces {...trayFor(topColor)} />
            </div>
            <ChessBoardView
              fen={game.fen}
              orientation={orientation}
              interactive={interactive}
              legalMovesFrom={game.legalMovesFrom}
              onUserMove={(m) => makeMove(m)}
              lastMove={lastMove}
              checkedKingSquare={checkedKingSquare}
            />
            <div className="max-w-[560px] mx-auto">
              <CapturedPieces {...trayFor(bottomColor)} />
            </div>
            <p className="text-center mt-2 text-sm font-medium">{statusMessage()}</p>
            {error && <p className="text-center mt-1 text-xs text-red-500">{error}</p>}
          </div>

          <div className="flex flex-col gap-6">
            {!bothPresent && (
              <section className="rounded-md border border-neutral-200 dark:border-neutral-800 p-4">
                <p className="text-sm font-medium mb-2">Invite a friend</p>
                <p className="text-xs text-neutral-500 mb-3">
                  Share this link or code — the game starts as soon as they join.
                </p>
                <div className="flex gap-2 mb-2">
                  <input
                    readOnly
                    value={inviteUrl}
                    className="flex-1 text-xs px-2 py-1.5 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent"
                  />
                  <button
                    onClick={copyLink}
                    className="text-xs px-3 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 whitespace-nowrap"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="text-2xl font-mono tracking-widest text-center py-2">{code}</p>
              </section>
            )}

            {myColor === "spectator" && (
              <p className="text-xs text-neutral-500">
                This game already has two players — you&apos;re watching as a spectator.
              </p>
            )}

            <section>
              <p className="text-sm font-medium mb-1">Playing as</p>
              <p className="text-sm text-neutral-500 capitalize">{myColor ?? "…"}</p>
              <p className="text-xs text-neutral-400 mt-1">
                {whitePresent ? "White joined" : "Waiting for White"} · {blackPresent ? "Black joined" : "Waiting for Black"}
              </p>
            </section>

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
