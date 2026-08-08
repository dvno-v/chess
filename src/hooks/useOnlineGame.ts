"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import { getPlayerId } from "@/lib/multiplayer/playerId";
import type { GameRow } from "@/lib/multiplayer/types";
import { useChessGame, type MoveInput } from "@/hooks/useChessGame";

export type MyColor = "white" | "black" | "spectator" | null;

export function useOnlineGame(code: string) {
  const game = useChessGame();
  const movesRef = useRef<string[]>([]);
  const versionRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myColor, setMyColor] = useState<MyColor>(null);
  const [whiteId, setWhiteId] = useState<string | null>(null);
  const [blackId, setBlackId] = useState<string | null>(null);

  function applyRow(row: GameRow, force = false) {
    // Presence can change without the position advancing (a player claiming a
    // colour doesn't bump version), so always track it.
    setWhiteId(row.white_id);
    setBlackId(row.black_id);

    // Only rebuild the board when the position actually moved forward. Without
    // this, a poll landing between our optimistic local move and its write
    // committing would replay the older move list and visibly revert the board.
    if (!force && row.version <= versionRef.current) return;

    movesRef.current = row.moves;
    versionRef.current = row.version;
    game.loadFromMoves(row.moves);
  }

  async function refetchAndApply() {
    const { data } = await supabase.from("games").select("*").eq("id", code).maybeSingle();
    if (data) applyRow(data as GameRow);
  }

  async function claimSlot(column: "white_id" | "black_id", myId: string): Promise<GameRow | null> {
    const { data } = await supabase
      .from("games")
      .update({ [column]: myId })
      .eq("id", code)
      .is(column, null)
      .select()
      .maybeSingle();
    return (data as GameRow) ?? null;
  }

  useEffect(() => {
    let cancelled = false;
    let channel: RealtimeChannel | null = null;
    let poll: ReturnType<typeof setInterval> | null = null;

    (async () => {
      const myId = getPlayerId();
      const { data, error: fetchError } = await supabase
        .from("games")
        .select("*")
        .eq("id", code)
        .maybeSingle();

      if (cancelled) return;
      if (fetchError || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      let row = data as GameRow;

      if (row.white_id === myId) {
        setMyColor("white");
      } else if (row.black_id === myId) {
        setMyColor("black");
      } else if (row.white_id === null) {
        const claimed = await claimSlot("white_id", myId);
        if (cancelled) return;
        if (claimed) {
          row = claimed;
          setMyColor("white");
        } else {
          // Someone else claimed it between our read and write — refresh and try black.
          const { data: fresh } = await supabase.from("games").select("*").eq("id", code).maybeSingle();
          if (fresh) row = fresh as GameRow;
          if (row.black_id === null) {
            const claimedBlack = await claimSlot("black_id", myId);
            if (cancelled) return;
            if (claimedBlack) {
              row = claimedBlack;
              setMyColor("black");
            } else {
              setMyColor("spectator");
            }
          } else {
            setMyColor("spectator");
          }
        }
      } else if (row.black_id === null) {
        const claimed = await claimSlot("black_id", myId);
        if (cancelled) return;
        if (claimed) {
          row = claimed;
          setMyColor("black");
        } else {
          setMyColor("spectator");
        }
      } else {
        setMyColor("spectator");
      }

      if (cancelled) return;
      applyRow(row, true);
      setLoading(false);

      channel = supabase
        .channel(`game-${code}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "games", filter: `id=eq.${code}` },
          (payload) => applyRow(payload.new as GameRow),
        )
        .subscribe();

      // Safety net behind realtime: covers a dropped websocket, a background
      // tab that missed events, and projects where realtime isn't enabled at
      // all. Version-guarded, so redundant polls are no-ops.
      poll = setInterval(() => {
        if (!cancelled) void refetchAndApply();
      }, 2000);
    })();

    return () => {
      cancelled = true;
      if (poll) clearInterval(poll);
      if (channel) supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  function makeMove(moveInput: MoveInput): boolean {
    if (!myColor || myColor === "spectator") return false;
    if (!whiteId || !blackId) return false;
    if (game.status !== "playing") return false;

    const myTurn = myColor === "white" ? "w" : "b";
    if (game.turn !== myTurn) return false;

    const result = game.move(moveInput);
    if (!result) return false;

    const uci = result.from + result.to + (result.promotion ?? "");
    const newMoves = [...movesRef.current, uci];
    const expectedVersion = versionRef.current;

    supabase
      .from("games")
      .update({ moves: newMoves, version: expectedVersion + 1 })
      .eq("id", code)
      .eq("version", expectedVersion)
      .select()
      .maybeSingle()
      .then(({ data, error: updateError }) => {
        if (updateError || !data) {
          // Either the write failed or someone else's move won the race.
          // Re-sync to whatever the server considers authoritative.
          setError("Move didn't sync — reconnecting…");
          void refetchAndApply();
          return;
        }
        // Adopt the committed version so the next move's compare-and-swap
        // targets the right one instead of losing to our own write.
        setError(null);
        applyRow(data as GameRow);
      });

    return true;
  }

  return {
    game,
    loading,
    notFound,
    error,
    myColor,
    whitePresent: !!whiteId,
    blackPresent: !!blackId,
    bothPresent: !!whiteId && !!blackId,
    makeMove,
  };
}
