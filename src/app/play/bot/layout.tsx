import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Play vs Bot – Chess",
  description: "Play chess against a Stockfish-powered bot with an adjustable rating.",
};

export default function BotLayout({ children }: { children: React.ReactNode }) {
  return children;
}
