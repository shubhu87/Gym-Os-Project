import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function StatCard({
  label,
  value,
  delta,
  hint,
  accent,
}: {
  label: string;
  value: string;
  delta?: number;
  hint?: string;
  accent?: boolean;
}) {
  const positive = (delta ?? 0) >= 0;
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-5 flex flex-col gap-3 transition-all hover:shadow-sm",
        accent && "bg-primary text-primary-foreground border-transparent",
      )}
    >
      <div
        className={cn(
          "text-[11px] uppercase tracking-[0.18em]",
          accent ? "text-primary-foreground/70" : "text-muted-foreground",
        )}
      >
        {label}
      </div>
      <div className="font-display text-3xl md:text-[34px] leading-none">{value}</div>
      <div className="flex items-center gap-2 text-xs">
        {delta !== undefined && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium",
              accent
                ? "bg-primary-foreground/15 text-primary-foreground"
                : positive
                  ? "bg-success/10 text-success"
                  : "bg-destructive/10 text-destructive",
            )}
          >
            {positive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {Math.abs(delta)}%
          </span>
        )}
        {hint && (
          <span className={cn(accent ? "text-primary-foreground/70" : "text-muted-foreground")}>
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}
