import * as React from "react";
import { cn } from "@/lib/utils";

// --- CYBER BUTTON ---
export interface CyberButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}

export const CyberButton = React.forwardRef<HTMLButtonElement, CyberButtonProps>(
  ({ className, variant = "primary", ...props }, ref) => {
    const variants = {
      primary: "border-primary text-primary hover:bg-primary hover:text-primary-foreground hover:shadow-[0_0_15px_rgba(0,255,255,0.6)]",
      secondary: "border-secondary text-secondary hover:bg-secondary hover:text-secondary-foreground hover:shadow-[0_0_15px_rgba(255,0,255,0.6)]",
      danger: "border-[var(--color-error)] text-[var(--color-error)] hover:bg-[var(--color-error)] hover:text-white hover:shadow-[0_0_15px_rgba(255,0,0,0.6)]",
      ghost: "border-transparent text-muted-foreground hover:text-primary hover:bg-primary/10",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "relative inline-flex items-center justify-center px-6 py-2 text-sm font-bold tracking-widest uppercase transition-all duration-300 border-2",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:shadow-none",
          variants[variant],
          className
        )}
        {...props}
      />
    );
  }
);
CyberButton.displayName = "CyberButton";

// --- CYBER CARD ---
export function CyberCard({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={cn(
        "bg-card border border-card-border relative overflow-hidden p-6",
        "before:absolute before:top-0 before:left-0 before:w-full before:h-[2px] before:bg-gradient-to-r before:from-transparent before:via-primary before:to-transparent",
        "shadow-[0_0_10px_rgba(0,255,255,0.05)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// --- CYBER INPUT ---
export const CyberInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-10 w-full bg-input border border-border px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary focus:shadow-[0_0_10px_rgba(0,255,255,0.2)] transition-all font-mono",
          className
        )}
        {...props}
      />
    );
  }
);
CyberInput.displayName = "CyberInput";

// --- CYBER LABEL ---
export const CyberLabel = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        "text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-1 block",
        className
      )}
      {...props}
    />
  )
);
CyberLabel.displayName = "CyberLabel";

// --- CYBER SWITCH ---
export function CyberSwitch({ checked, onChange, disabled }: { checked: boolean; onChange: (c: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-10 flex-shrink-0 cursor-pointer items-center justify-center rounded-none border-2 transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed",
        checked ? "border-primary bg-primary/20 shadow-[0_0_10px_rgba(0,255,255,0.3)]" : "border-border bg-input"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block h-3 w-3 transform bg-white shadow ring-0 transition duration-200 ease-in-out",
          checked ? "translate-x-2.5 bg-primary" : "-translate-x-2.5 bg-muted-foreground"
        )}
      />
    </button>
  );
}

// --- CYBER TEXTAREA ---
export const CyberTextarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[80px] w-full bg-input border border-border px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary focus:shadow-[0_0_10px_rgba(0,255,255,0.2)] transition-all font-mono resize-y",
          className
        )}
        {...props}
      />
    );
  }
);
CyberTextarea.displayName = "CyberTextarea";

// --- CYBER SELECT (NATIVE) ---
export const CyberSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "flex h-10 w-full bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary focus:shadow-[0_0_10px_rgba(0,255,255,0.2)] transition-all font-mono uppercase tracking-wider text-foreground",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
CyberSelect.displayName = "CyberSelect";
