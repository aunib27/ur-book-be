"use client";

import { useActionState, useState } from "react";
import { updateSettings } from "@/app/(app)/settings/actions";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { initialFormState } from "@/lib/auth/form-state";
import { FocusFirstError } from "@/components/ui/focus-first-error";

type SettingsFormProps = { displayName: string; yearlyGoal: string; timezone: string; timezones: string[] };

export function SettingsForm({ displayName, yearlyGoal, timezone, timezones }: SettingsFormProps) {
  const [state, formAction, pending] = useActionState(updateSettings, initialFormState);
  const [zone, setZone] = useState(timezone);

  // Follow the saved value if it changes (e.g. after a refresh from the server).
  const [seen, setSeen] = useState(timezone);
  if (seen !== timezone) {
    setSeen(timezone);
    setZone(timezone);
  }

  const err = state.fieldErrors;
  // Make sure the saved zone is selectable even if this browser's list lacks it.
  const options = timezones.includes(zone) ? timezones : [zone, ...timezones];
  const deviceZone = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";

  return (
    <form action={formAction} noValidate className="space-y-6">
      <FocusFirstError state={state} />
      {state.status === "error" && state.message && <Alert variant="error">{state.message}</Alert>}
      {state.status === "success" && <Alert variant="success">{state.message}</Alert>}

      <TextField
        label="Display name"
        name="displayName"
        autoComplete="nickname"
        defaultValue={state.values?.displayName ?? displayName}
        error={err?.displayName}
        hint="Shown in the greeting and the top bar. Only you can see it."
        maxLength={50}
      />

      <TextField
        label="Yearly reading goal"
        name="yearlyGoal"
        defaultValue={state.values?.yearlyGoal ?? yearlyGoal}
        error={err?.yearlyGoal}
        hint="How many books you want to read this year. Shown on Home and Statistics."
        maxLength={4}
      />

      <div>
        <label htmlFor="field-timezone" className="block text-sm font-medium text-ink">
          Timezone
        </label>
        <select
          id="field-timezone"
          name="timezone"
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          aria-invalid={err?.timezone ? true : undefined}
          aria-describedby="timezone-hint"
          className={`mt-1.5 block w-full rounded-input border bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${
            err?.timezone ? "border-danger" : "border-line hover:border-sage"
          }`}
        >
          {options.map((z) => (
            <option key={z} value={z}>
              {z.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <p id="timezone-hint" className="mt-1.5 text-sm text-muted">
          Decides which day a progress update or a finished book falls on, and which year &ldquo;Books read&rdquo; counts.
        </p>
        {err?.timezone && <p className="mt-1.5 text-sm text-danger">{err.timezone}</p>}
        {deviceZone && deviceZone !== zone && options.includes(deviceZone) && (
          <button
            type="button"
            onClick={() => setZone(deviceZone)}
            className="mt-1 inline-block py-1.5 text-sm font-medium text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
          >
            Use this device&apos;s timezone ({deviceZone.replaceAll("_", " ")})
          </button>
        )}
      </div>

      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save settings
      </SubmitButton>
    </form>
  );
}
