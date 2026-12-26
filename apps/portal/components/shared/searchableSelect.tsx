"use client";

import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { useId, useMemo, useState } from "react";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
}

export function SearchableSelect({
  id,
  value,
  options,
  placeholder = "Choose an option…",
  searchPlaceholder = "Search…",
  emptyMessage = "No matching option.",
  onSelect,
}: {
  id?: string;
  value?: string;
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  onSelect: (value: string) => void;
}) {
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const current = useMemo(
    () => options.find((item) => item.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return options;
    return options.filter(
      (item) =>
        item.label.toLowerCase().includes(text) ||
        item.value.toLowerCase().includes(text) ||
        (item.sublabel?.toLowerCase().includes(text) ?? false),
    );
  }, [options, query]);

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-controls={listboxId}
          aria-expanded={open}
          className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-background/70 px-3 py-1.5 text-start text-sm transition-colors duration-150 outline-none hover:border-primary/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span
            className={`truncate ${
              current ? "font-medium text-foreground" : "text-muted-foreground"
            }`}
          >
            {current
              ? `${current.label}${current.sublabel ? ` (${current.sublabel})` : ""}`
              : placeholder}
          </span>
          <ChevronsUpDown
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          className="z-[120] w-[var(--radix-popover-trigger-width)] min-w-[260px] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_24px_60px_rgba(0,0,0,0.52)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>

          <div
            id={listboxId}
            role="listbox"
            className="max-h-64 overflow-y-auto overscroll-contain p-1.5"
          >
            {filtered.length === 0 ? (
              <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
                {emptyMessage}
              </p>
            ) : (
              filtered.map((item) => {
                const selected = item.value === value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onSelect(item.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors duration-100 ${
                      selected
                        ? "bg-primary/12 font-semibold text-primary"
                        : "text-foreground hover:bg-accent"
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      <span>{item.label}</span>
                      {item.sublabel ? (
                        <span className="ms-1.5 text-muted-foreground">
                          ({item.sublabel})
                        </span>
                      ) : null}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {item.badge ? (
                        <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                          {item.badge}
                        </span>
                      ) : null}
                      {selected ? (
                        <Check
                          className="size-3.5 text-primary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
