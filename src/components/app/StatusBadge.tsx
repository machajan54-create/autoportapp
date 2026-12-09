import { cn } from "@/lib/utils";

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

const tones: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground before:bg-muted-foreground",
  info: "bg-primary/10 text-primary before:bg-primary",
  success: "bg-success/15 text-success before:bg-success",
  warning: "bg-warning/15 text-warning-foreground before:bg-warning",
  danger: "bg-destructive/10 text-destructive before:bg-destructive",
};

export function StatusBadge({ tone = "neutral", children, className }: { tone?: StatusTone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium before:h-1.5 before:w-1.5 before:rounded-full before:content-['']",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
