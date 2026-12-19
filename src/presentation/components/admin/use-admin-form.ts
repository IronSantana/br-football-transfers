"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { INITIAL_ACTION_STATE, type ActionState, type FormAction } from "../../admin/action-state";

/**
 * Runs admin form actions without React's automatic form reset, so a
 * rejected submission keeps what the admin typed; the form is cleared only
 * after a successful one. With several actions, the submitting button picks
 * one through name="_action" value="<action name>" (default: the first).
 */
export function useAdminForm(actions: Record<string, FormAction>) {
  const fallback = Object.keys(actions)[0];
  const formRef = useRef<HTMLFormElement>(null);
  const [submitted, setSubmitted] = useState(fallback);
  const [state, run, pending] = useActionState((previous: ActionState, form: FormData) => {
    const action = actions[String(form.get("_action"))] ?? actions[fallback];
    return action(previous, form);
  }, INITIAL_ACTION_STATE);

  useEffect(() => {
    if (state !== INITIAL_ACTION_STATE && state.error === null) formRef.current?.reset();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    setSubmitted(String(form.get("_action") ?? fallback));
    startTransition(() => run(form));
  }

  return { formRef, onSubmit, state, pending, pendingAction: pending ? submitted : null };
}
