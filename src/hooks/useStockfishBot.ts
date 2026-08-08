"use client";

import { useEffect, useRef, useState } from "react";
import { StockfishBot, type EngineState } from "@/lib/chess/engine";

export function useStockfishBot(rating: number) {
  const botRef = useRef<StockfishBot | null>(null);
  const [state, setState] = useState<EngineState>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const bot = new StockfishBot();
    botRef.current = bot;
    bot.onStateChange = setState;
    bot.onError = setError;
    return () => {
      bot.destroy();
      botRef.current = null;
    };
  }, []);

  useEffect(() => {
    botRef.current?.setRating(rating);
  }, [rating]);

  async function requestMove(fen: string): Promise<string | null> {
    if (!botRef.current) return null;
    return botRef.current.getBestMove(fen);
  }

  return { state, error, requestMove };
}
