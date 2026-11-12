"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/actions";

export function SubmitButton({
  label,
  pendingLabel,
  className = "btn btn-primary",
  confirm,
}: {
  label: string;
  pendingLabel?: string;
  className?: string;
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      aria-busy={pending}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}
    >
      {pending ? (pendingLabel ?? label) : label}
    </button>
  );
}

/** Formulaire relié à une action serveur qui peut renvoyer une clé d'erreur traduite. */
export function ActionForm({
  action,
  errors,
  children,
  className,
}: {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  errors: Record<string, string>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {state?.error && (
        <p className="alert alert-error" role="alert">
          {errors[state.error] ?? errors.generic}
        </p>
      )}
      {children}
    </form>
  );
}
