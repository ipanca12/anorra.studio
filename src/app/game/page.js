"use client";

import dynamic from "next/dynamic";
import LoadingScreen from "@/components/game/LoadingScreen";

// Phaser butuh window/canvas, jadi hanya dimuat di browser
const GameClient = dynamic(() => import("@/components/game/GameClient"), {
  ssr: false,
  loading: () => <div className="relative h-[100dvh]"><LoadingScreen pct={8} /></div>,
});

export default function GamePage() {
  return <GameClient />;
}
