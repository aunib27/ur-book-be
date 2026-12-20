import type { ReactNode } from "react";

type AlertProps = {
  variant: "error" | "success" | "info";
  children: ReactNode;
};

const styles = {
  error: "border-danger/30 bg-danger-soft text-danger",
  success: "border-sage/40 bg-sage-soft text-ink",
  info: "border-line bg-cream text-ink",
} as const;

// A short message banner. Errors use role="alert" so screen readers announce
// them immediately; the others use the politer role="status".
export function Alert({ variant, children }: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-input border px-4 py-3 text-sm leading-6 ${styles[variant]}`}
    >
      {children}
    </div>
  );
}
