"use client";

import ParticleText from "@/components/ParticleText";
import { Button } from "@/components/ui/button";

export default function Home() {
  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <main className="relative w-screen h-screen bg-black overflow-hidden">
      <ParticleText />

      <Button
        onClick={handleRefresh}
        className="absolute bottom-8 right-8 z-10"
        variant="secondary"
      >
        Replay
      </Button>
    </main>
  );
}
