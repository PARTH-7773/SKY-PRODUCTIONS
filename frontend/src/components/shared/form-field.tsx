"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
  optional?: boolean;
}

export function FormField({ label, htmlFor, error, hint, required, children, className, optional }: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-danger">*</span> : null}
        {optional ? <span className="ml-1 font-normal text-on-surface-subtle">(optional)</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-label-md text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-label-md text-on-surface-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}

export function FormSection({ title, description, children, className, actions }: FormSectionProps) {
  return (
    <section className={cn("space-y-4 rounded-md border border-border bg-surface p-5 shadow-sm sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
          {description ? <p className="mt-0.5 text-body-sm text-on-surface-subtle">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
