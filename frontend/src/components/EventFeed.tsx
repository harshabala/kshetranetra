import type { EventDetail } from "@/lib/types";

const typeColors: Record<string, string> = {
  combat: "text-kn-hostile",
  movement: "text-kn-highlight",
  diplomatic: "text-kn-neutral",
  supply: "text-kn-warning",
  naval: "text-kn-info",
  cyber: "text-kn-friendly",
};

export default function EventFeed({ events, simTime }: { events: EventDetail[]; simTime: string }) {
  return (
    <div className="space-y-1 overflow-y-auto max-h-32 p-2">
      {events.map((event, i) => (
        <div key={i} className="flex items-start gap-2 text-xs">
          <span className="text-gray-600 font-mono w-12 shrink-0">{simTime}</span>
          <span className={`w-1.5 h-1.5 rounded-full mt-1 shrink-0 ${typeColors[event.event_type]?.replace("text-", "bg-") || "bg-gray-500"}`} />
          <span className="text-gray-400 font-mono">{event.description}</span>
        </div>
      ))}
    </div>
  );
}
