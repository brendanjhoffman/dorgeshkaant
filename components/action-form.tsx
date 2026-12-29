"use client";

import { startTransition, useActionState } from "react";

export type ActionState = { error?: string };
export type FormAction = (
  state: ActionState,
  form: FormData
) => Promise<ActionState>;

/** A form for a server action that shows what went wrong under it. */
export function ActionForm({
  action,
  confirm: question,
  className,
  children,
}: {
  action: FormAction;
  confirm?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form
      // Not the action prop: React would then clear the fields even when the
      // action fails.
      onSubmit={(event) => {
        event.preventDefault();
        if (question && !window.confirm(question)) return;
        const form = new FormData(event.currentTarget);
        startTransition(() => submit(form));
      }}
    >
      <fieldset disabled={pending} className={className}>
        {children}
      </fieldset>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}
