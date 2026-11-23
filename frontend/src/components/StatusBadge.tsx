const statusColors: Record<string, string> = {
  enriching: "border-kn-highlight/30 text-kn-highlight bg-kn-highlight/10",
  simulating: "border-kn-friendly/30 text-kn-friendly bg-kn-friendly/10",
  complete: "border-kn-info/30 text-kn-info bg-kn-info/10",
  error: "border-kn-hostile/30 text-kn-hostile bg-kn-hostile/10",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full border px-3 py-1 font-mono text-[11px] tracking-caption-mono-sm ${statusColors[status] || "border-hairline text-body-mid bg-transparent"}`}>
      ● {status.toUpperCase()}
    </span>
  );
}
