type SubmitButtonProps = {
  pending: boolean;
  children: string;
  pendingLabel: string;
};

// The main sage button. Text is dark ink (not white) because white on this
// sage is below the WCAG AA contrast minimum. While the form is sending it is
// disabled so it can't be submitted twice.
export function SubmitButton({ pending, children, pendingLabel }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-input bg-sage px-5 py-3 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
