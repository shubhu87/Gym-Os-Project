import * as React from "react";
import { Link } from "@tanstack/react-router";

type Props = {
  eyebrow: string;
  title: React.ReactNode;
  subtitle: string;
  side: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export function AuthShell({ eyebrow, title, subtitle, side, children, footer }: Props) {
  return (
    <div
      className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-background text-foreground grain"
      style={{ backgroundImage: "var(--gradient-hero)" }}
    >
      {/* Left — form */}
      <div className="flex flex-col px-6 sm:px-10 lg:px-16 py-8">
        <Link to="/" className="flex items-center gap-2.5 w-fit">
          <div className="h-9 w-9 rounded-md bg-primary text-primary-foreground grid place-items-center font-display text-xl leading-none">
            G
          </div>
          <span className="font-display text-xl">GYM OS</span>
        </Link>

        <div className="flex-1 flex items-center">
          <div className="w-full max-w-md mx-auto py-12">
            <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground mb-4">
              {eyebrow}
            </div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.02] mb-3">{title}</h1>
            <p className="text-muted-foreground mb-8 leading-relaxed">{subtitle}</p>
            {children}
            {footer ? <div className="mt-8 text-sm text-muted-foreground">{footer}</div> : null}
          </div>
        </div>

        <div className="text-xs text-muted-foreground">© GYM OS {new Date().getFullYear()}</div>
      </div>

      {/* Right — editorial side */}
      <div className="hidden lg:block relative overflow-hidden border-l border-border bg-secondary">
        <div
          className="absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(800px 500px at 30% 20%, oklch(0.62 0.09 155 / 0.22), transparent 60%), radial-gradient(700px 500px at 80% 90%, oklch(0.78 0.14 75 / 0.18), transparent 60%)",
          }}
        />
        <div className="relative h-full flex items-center justify-center p-12">
          <div className="max-w-sm">{side}</div>
        </div>
      </div>
    </div>
  );
}
