import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Play a Friend – Chess",
  description: "Create an invite link or join a friend's game for live 1v1 chess.",
};

export default function OnlineLayout({ children }: { children: React.ReactNode }) {
  return children;
}
