"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { generateInviteCode } from "@/lib/multiplayer/inviteCode";
import { getPlayerId } from "@/lib/multiplayer/playerId";
import { supabase } from "@/lib/supabase/client";

type ColorChoice = "white" | "black" | "random";

export default function OnlineLobbyPage() {
  const router = useRouter();
  const [colorChoice, setColorChoice] = useState<ColorChoice>("white");
  const [creating, setCreating] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  async function createGame() {
    setCreating(true);
    setCreateError(null);
    const myId = getPlayerId();
    const resolved: "white" | "black" =
      colorChoice === "random" ? (Math.random() < 0.5 ? "white" : "black") : colorChoice;

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateInviteCode();
      const { error } = await supabase.from("games").insert({
        id: code,
        white_id: resolved === "white" ? myId : null,
        black_id: resolved === "black" ? myId : null,
      });
      if (!error) {
        router.push(`/play/online/${code}`);
        return;
      }
      // 23505 = unique_violation (invite code collision) — vanishingly rare, just retry.
      if (error.code !== "23505") {
        setCreateError(`Couldn't create the game: ${error.message}`);
        setCreating(false);
        return;
      }
    }
    setCreateError("Couldn't generate a free invite code — try again.");
    setCreating(false);
  }

  function joinGame(e: FormEvent) {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    router.push(`/play/online/${code}`);
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 px-6">
      <div className="max-w-sm w-full">
        <Link href="/" className="text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100">
          &larr; Home
        </Link>
        <h1 className="text-2xl font-semibold mt-4 mb-8">Play a friend</h1>

        <section className="mb-8">
          <p className="text-sm font-medium mb-2">Create a game</p>
          <div className="flex gap-1.5 mb-3">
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
          <button
            onClick={createGame}
            disabled={creating}
            className="w-full rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {creating ? "Creating…" : "Create game & get invite link"}
          </button>
          {createError && <p className="text-xs text-red-500 mt-2">{createError}</p>}
        </section>

        <div className="flex items-center gap-3 mb-8">
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
          <span className="text-xs text-neutral-400">or</span>
          <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
        </div>

        <form onSubmit={joinGame}>
          <p className="text-sm font-medium mb-2">Join with a code</p>
          <div className="flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={8}
              className="flex-1 text-sm px-3 py-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent font-mono tracking-widest uppercase"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-md border border-neutral-300 dark:border-neutral-700 text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Join
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
