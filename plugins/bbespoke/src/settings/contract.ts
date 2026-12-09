// The RPC contract for the settings page: save one setting, or several at
// once. bb checks each value against the setting's type and options when it
// stores it.
import { isRecord, schema } from "../rpc-schema.ts";
import { isSettingKey, type SettingKey, type SettingValue } from "./all-settings.ts";

export interface SetInput {
  key: SettingKey;
  value: SettingValue;
}

const VALUE_TYPES = new Set(["string", "number", "boolean"]);

export function setInputProblem(value: unknown): string | null {
  if (!isRecord(value)) return "input must be an object";
  if (!isSettingKey(value.key)) return "key must be one of this plugin's settings";
  return VALUE_TYPES.has(typeof value.value) ? null : "value must be a string, number, or boolean";
}

export interface SetManyInput {
  values: Partial<Record<SettingKey, SettingValue>>;
}

export function setManyInputProblem(value: unknown): string | null {
  if (!isRecord(value) || !isRecord(value.values)) return "input must be an object with values";
  for (const [key, item] of Object.entries(value.values)) {
    const problem = setInputProblem({ key, value: item });
    if (problem !== null) return problem;
  }
  return null;
}

const savedValues = schema<{ values: Record<string, SettingValue> }>(() => null);

export const settingsContract = {
  "settings.set": {
    input: schema<SetInput>(setInputProblem),
    output: savedValues,
  },
  "settings.setMany": {
    input: schema<SetManyInput>(setManyInputProblem),
    output: savedValues,
  },
};
