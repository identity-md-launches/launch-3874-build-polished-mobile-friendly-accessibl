import { useEffect, useRef, useState, type ReactNode } from "react";
import { OutIcon } from "./Icons.tsx";

/** External link: opens a new tab and says so to screen readers. */
export function Out({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}<OutIcon /><span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** A full, never shortened address with a copy button. */
export function CopyAddress({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 4000);
  };
  return (
    <span className="copy">
      <code>{value}</code>
      <button type="button" className="btn btn-small" onClick={copy} aria-label={`Copy ${label}`}>Copy</button>
      <span role="status" className="copy-status">{state === "copied" ? "Copied" : state === "failed" ? "Select the address to copy it" : ""}</span>
    </span>
  );
}

interface FieldProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
  optional?: boolean;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => ReactNode;
}

/** Label, hint, control and inline error, wired together by id. */
export function Field({ id, label, hint, error, optional, children }: FieldProps) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span className="optional"> (optional)</span>}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

/**
 * Focuses an element and brings it on screen. The browser's own focus scrolling is skipped because
 * WebKit works it out before the new layout and leaves the element out of view.
 */
export function focusInView(element: HTMLElement | null | undefined) {
  if (!element) return;
  element.focus({ preventScroll: true });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const { top, bottom } = element.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) element.scrollIntoView({ block: "center", behavior: "instant" });
  }));
}

/** Moves focus to the first control marked invalid inside a form, after React has rendered it. */
export function useFocusFirstError(errors: object) {
  const form = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    focusInView(form.current?.querySelector<HTMLElement>('[aria-invalid="true"]'));
  }, [errors]);
  return { form, requestFocus: () => { pending.current = true; } };
}
