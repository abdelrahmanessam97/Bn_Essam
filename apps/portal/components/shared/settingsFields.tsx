"use client";

import { FieldMessage } from "@/components/shared/fieldMessage";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export interface SettingSpec {
  key: string;
  label: string;
  type: "select" | "number" | "switch";
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
}

export type SettingValues = Record<string, string | number | boolean>;

export function validateSettings(specs: SettingSpec[], values: SettingValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const spec of specs) {
    if (spec.type !== "number") continue;
    const value = Number(values[spec.key]);
    if (Number.isNaN(value)) errors[spec.key] = `${spec.label} must be a number.`;
    else if (spec.min !== undefined && value < spec.min)
      errors[spec.key] = `${spec.label} must be at least ${spec.min}.`;
    else if (spec.max !== undefined && value > spec.max)
      errors[spec.key] = `${spec.label} must be at most ${spec.max}.`;
  }
  return errors;
}

export function coerceSettings(specs: SettingSpec[], values: SettingValues): SettingValues {
  const result: SettingValues = {};
  for (const spec of specs) {
    const value = values[spec.key];
    result[spec.key] = spec.type === "number" ? Number(value) : (value as string | boolean);
  }
  return result;
}

export function SettingsGrid({
  specs,
  values,
  errors,
  onChange,
}: {
  specs: SettingSpec[];
  values: SettingValues;
  errors: Record<string, string>;
  onChange: (key: string, value: string | number | boolean) => void;
}) {
  const switches = specs.filter((spec) => spec.type === "switch");
  const fields = specs.filter((spec) => spec.type !== "switch");

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((spec) => {
          const id = `setting-${spec.key}`;
          if (spec.type === "select") {
            const current = String(values[spec.key] ?? "");
            const options = spec.options ?? [];
            const list = options.includes(current) || !current ? options : [current, ...options];
            return (
              <div key={spec.key} className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={id}>{spec.label}</Label>
                <Select
                  value={current}
                  onValueChange={(nextValue) => onChange(spec.key, nextValue)}
                >
                  <SelectTrigger id={id}>
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                    {list.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          }
          return (
            <div key={spec.key} className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={id}>{spec.label}</Label>
              <Input
                id={id}
                type="number"
                step={spec.step ?? 1}
                min={spec.min}
                max={spec.max}
                aria-invalid={Boolean(errors[spec.key])}
                value={String(values[spec.key] ?? "")}
                onChange={(event) => onChange(spec.key, event.target.value)}
              />
              <FieldMessage message={errors[spec.key]} />
            </div>
          );
        })}
      </div>
      {switches.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {switches.map((spec) => (
            <label
              key={spec.key}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3 py-2.5 text-sm"
            >
              <span>{spec.label}</span>
              <Switch
                checked={Boolean(values[spec.key])}
                onCheckedChange={(checked) => onChange(spec.key, checked)}
              />
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
