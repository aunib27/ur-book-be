"use client";

import { useState } from "react";
import { TextField } from "./text-field";

type PasswordFieldProps = {
  label: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  hint?: string;
};

// A password input with a Show / Hide button, so typos are easy to catch.
export function PasswordField({ label, name, autoComplete, error, hint }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      label={label}
      name={name}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      error={error}
      hint={hint}
      required
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          className="rounded-input px-2.5 py-1.5 text-sm font-medium text-brown hover:bg-cream focus-visible:outline-2 focus-visible:outline-brown"
        >
          {visible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}
