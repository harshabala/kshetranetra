const statusColors: Record<string, string> = {
  enriching: "border-kn-highlight text-kn-highlight bg-kn-highlight/10",
  simulating: "border-kn-friendly text-kn-friendly bg-kn-friendly/10",
  complete: "border-kn-info text-kn-info bg-kn-info/10",
  error: "border-kn-hostile text-kn-hostile bg-kn-hostile/10",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`font-mono text-[10px] tracking-widest px-3 py-1 rounded-full border ${statusColors[status] || "border-gray-700 text-gray-500"}`}>
      ● {status.toUpperCase()}
    </span>
  );
}
