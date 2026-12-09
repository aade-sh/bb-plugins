// Standard Schema v1 (what bb's RPC boundary accepts), written by hand so the
// plugin keeps building without node_modules. Pure; the RPC contracts use it.

interface Issue {
  message: string;
  path?: PropertyKey[];
}

export interface Schema<T> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: "bbespoke";
    readonly validate: (value: unknown) => { value: T } | { issues: Issue[] };
    readonly types?: { readonly input: T; readonly output: T };
  };
}

/** A schema whose check returns a problem, or null when the value is good. */
export function schema<T>(check: (value: unknown) => string | null): Schema<T> {
  return {
    "~standard": {
      version: 1,
      vendor: "bbespoke",
      validate: (value) => {
        const problem = check(value);
        return problem === null ? { value: value as T } : { issues: [{ message: problem }] };
      },
    },
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const anything = schema<unknown>(() => null);
export const nothing = schema<null>((value) => (value === null || value === undefined ? null : "expected no input"));
