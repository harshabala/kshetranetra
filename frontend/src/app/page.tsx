"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import CommandPrompt from "@/components/CommandPrompt";
import Globe from "@/components/Globe";
import { createScenario } from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (prompt: string) => {
    setIsLoading(true);
    try {
      const scenario = await createScenario(prompt);
      router.push(`/scenario/${scenario.id}`);
    } catch (error) {
      console.error("Failed to create scenario:", error);
      setIsLoading(false);
    }
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      {/* Globe */}
      <div className="absolute inset-0">
        <Globe />
      </div>

      {/* Title */}
      <div className="absolute top-8 left-1/2 -translate-x-1/2 text-center z-10">
        <h1 className="text-kn-friendly font-mono text-xs tracking-[6px] drop-shadow-[0_0_20px_rgba(0,255,136,0.3)]">
          KSHETRANETRA
        </h1>
        <p className="text-gray-600 font-mono text-[10px] tracking-[3px] mt-1">
          GEOPOLITICAL WAR SIMULATION
        </p>
      </div>

      {/* Status */}
      <div className="absolute top-6 right-8 text-right z-10">
        <p className="text-kn-friendly font-mono text-[10px]">● SYSTEM ONLINE</p>
        <p className="text-gray-600 font-mono text-[9px] mt-0.5">
          WORLD STATE: {new Date().toISOString().split("T")[0]}
        </p>
      </div>

      {/* Command Prompt */}
      <div className="absolute bottom-0 left-0 right-0 px-10 pb-8 z-10 bg-gradient-to-t from-kn-bg via-kn-bg/80 to-transparent pt-20">
        <CommandPrompt onSubmit={handleSubmit} isLoading={isLoading} />
        {isLoading && (
          <p className="text-center text-kn-highlight font-mono text-xs mt-3 animate-pulse">
            INITIALIZING SCENARIO...
          </p>
        )}
      </div>
    </main>
  );
}
