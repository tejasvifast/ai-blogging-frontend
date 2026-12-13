/** Shared recharts styling for the admin analytics views. */
export const tooltipStyle = {
  background: "var(--color-card)",
  border: "1px solid var(--color-border)",
  borderRadius: "0.5rem",
  color: "var(--color-foreground)",
  fontSize: "0.8rem",
} as const;

export function EmptyChart({ label = "No data yet." }: { label?: string }) {
  return (
    <div className="flex h-64 items-center justify-center text-sm text-[var(--color-muted-foreground)]">
      {label}
    </div>
  );
}
