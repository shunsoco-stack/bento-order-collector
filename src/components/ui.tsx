"use client";

import { useEffect, useRef, type ReactNode } from "react";

const currency = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" });

export function yen(value: number) {
  return currency.format(value);
}

type PageHeaderProps = {
  title: string;
  description?: string;
  children?: ReactNode;
};

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {children && <div className="actions page-actions">{children}</div>}
    </header>
  );
}

type SectionProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
};

export function Section({ title, description, actions, children, id, className }: SectionProps) {
  return (
    <section id={id} className={className ? `panel ${className}` : "panel"}>
      <header className="section-header">
        <div>
          <h2>{title}</h2>
          {description && <p className="muted">{description}</p>}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </header>
      {children}
    </section>
  );
}

export function Status({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "good" | "warning" | "accent";
}) {
  return <span className={`status status-${tone}`}>{children}</span>;
}

export function InlineMessage({ children, error }: { children: ReactNode; error?: boolean }) {
  return (
    <p className={`message${error ? " message-error" : ""}`} role={error ? "alert" : "status"}>
      {children}
    </p>
  );
}

type ConfirmProps = {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    cancel.current?.focus();
    return () => element?.close();
  }, []);

  return (
    <dialog
      className="confirm-dialog"
      ref={dialog}
      aria-labelledby="confirm-heading"
      aria-describedby="confirm-description"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id="confirm-heading">{title}</h2>
      <p id="confirm-description">{description}</p>
      <div className="actions">
        <button className="button secondary" type="button" ref={cancel} onClick={onCancel}>
          キャンセル
        </button>
        <button className="button danger" type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
