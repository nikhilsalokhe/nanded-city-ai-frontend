"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

/** Accessible combobox: type to filter, arrow keys to move, Enter to pick. Options come from the server. */
export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  loading,
  placeholder,
  searchPlaceholder,
  emptyText,
  loadingText,
}: {
  label: string;
  value: string | null;
  options: string[];
  onChange: (v: string) => void;
  disabled?: boolean;
  loading?: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  loadingText: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(Math.max(0, value ? options.indexOf(value) : 0));
      requestAnimationFrame(() => input.current?.focus());
    }
  }, [open, options, value]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) pick(filtered[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={root} className="relative">
      <label htmlFor={`${id}-button`} className="mb-1.5 block text-[12px] font-medium text-ink/80">
        {label}
      </label>
      <button
        id={`${id}-button`}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-line bg-white px-3.5 text-left text-[14px] shadow-xs outline-none transition",
          "hover:border-brand/25 focus-visible:border-brand/40 focus-visible:ring-4 focus-visible:ring-brand/[0.07] disabled:cursor-not-allowed disabled:bg-page disabled:opacity-60",
          open && "border-brand/40 ring-4 ring-brand/[0.07]",
        )}
      >
        <span className={cn("truncate", !value && "text-subtle")}>{loading ? loadingText : (value ?? placeholder)}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-subtle transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-line bg-white shadow-[0_16px_40px_-16px_rgb(28_41_64/0.35)]">
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search className="size-4 text-subtle" />
            <input
              ref={input}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder={searchPlaceholder}
              role="combobox"
              aria-controls={`${id}-list`}
              aria-expanded
              aria-activedescendant={filtered[active] ? `${id}-opt-${active}` : undefined}
              aria-label={label}
              className="h-10 w-full bg-transparent text-[13.5px] outline-none placeholder:text-subtle"
            />
          </div>
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="scrollbar-thin max-h-60 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2.5 text-[13px] text-subtle">{emptyText}</li>
            ) : (
              filtered.map((o, i) => (
                <li
                  key={o}
                  id={`${id}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={o === value}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(o)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13.5px]",
                    i === active ? "bg-brand/[0.06] text-brand-ink" : "text-ink",
                  )}
                >
                  <span className="truncate">{o}</span>
                  {o === value && <Check className="size-4 shrink-0 text-brand-ink" />}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
