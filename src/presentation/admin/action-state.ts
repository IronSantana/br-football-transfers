/** What an admin form action reports back to the form. */
export interface ActionState {
  error: string | null;
}

export type FormAction = (previous: ActionState, form: FormData) => Promise<ActionState>;

export const INITIAL_ACTION_STATE: ActionState = { error: null };

/** A tracked club as the admin forms list it. */
export interface ClubOption {
  slug: string;
  shortName: string;
}
