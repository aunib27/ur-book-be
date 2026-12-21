"use client";

import { useEffect, useRef } from "react";
import type { FormState } from "@/lib/auth/form-state";

// Our forms are validated on the server (noValidate), so after a failed submit
// nothing moves the keyboard or screen-reader cursor to the problem. Put this
// anywhere inside a <form>: when the server returns field errors, focus goes to
// the first field marked aria-invalid, and its error text is read out through
// aria-describedby. Form-level messages are already announced by <Alert>.
export function FocusFirstError({ state }: { state: FormState }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (state.status !== "error" || !state.fieldErrors || Object.keys(state.fieldErrors).length === 0) return;
    marker.current?.closest("form")?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [state]);

  return <span ref={marker} hidden />;
}
