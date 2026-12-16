"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  MonitorPlay,
  Radio,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";

const features = [
  { icon: Trophy, label: "Tournament pipeline", detail: "Enquiry to settlement in one workspace" },
  { icon: MonitorPlay, label: "Production planning", detail: "Requirements, crew, equipment and budgets" },
  { icon: BarChart3, label: "Commercial control", detail: "Quotations, invoices and receivables" },
];

export function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const fillDemo = () => {
    setEmail("admin@skyproductions.in");
    setPassword("sky2026");
    setErrors({});
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address";
    if (password.length < 6) nextErrors.password = "Password must be at least 6 characters";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitting(true);
    router.push("/dashboard");
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between bg-primary p-10 text-white lg:flex xl:p-14">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded bg-accent text-white">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-headline text-headline-sm font-semibold tracking-tight">SKY PRODUCTIONs</p>
              <p className="font-label text-label-md uppercase tracking-[0.16em] text-white/60">Management System</p>
            </div>
          </div>

          <div className="mt-16 max-w-md">
            <p className="font-label text-label-md uppercase tracking-[0.16em] text-white/50">
              Sports broadcasting ERP
            </p>
            <h1 className="mt-2 font-headline text-[34px] font-semibold leading-tight">
              Run every broadcast production with one operational source of truth.
            </h1>
            <p className="mt-3 text-body-md leading-6 text-white/70">
              Plan tournaments, cost the production, schedule crew and equipment, quote, invoice and collect — without
              spreadsheets scattered across the team.
            </p>
          </div>

          <ul className="mt-12 space-y-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded bg-white/10 text-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-title text-title-sm text-white">{feature.label}</p>
                    <p className="text-body-sm text-white/60">{feature.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-white/10 pt-6">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="font-headline text-headline-md tabular-nums">15</p>
              <p className="text-body-sm text-white/60">Operational screens</p>
            </div>
            <div>
              <p className="font-headline text-headline-md tabular-nums">8</p>
              <p className="text-body-sm text-white/60">Active tournaments</p>
            </div>
            <div>
              <p className="font-headline text-headline-md tabular-nums">₹42.8L</p>
              <p className="text-body-sm text-white/60">Revenue tracked</p>
            </div>
          </div>
          <p className="mt-6 text-body-sm text-white/40">
            Demo workspace • Rajesh Patel, Owner • Ahmedabad, Gujarat
          </p>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col bg-background">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4 lg:hidden">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-primary text-white">
              <Radio className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-headline text-headline-sm font-semibold text-on-surface">SKY PRODUCTIONs</span>
          </div>
          <span className="font-label text-label-md uppercase tracking-wider text-on-surface-subtle">Management</span>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-surface px-2.5 py-1 font-label text-label-md text-on-accent-surface">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Secure workspace access
              </span>
              <h2 className="mt-3 font-headline text-headline-lg font-semibold text-on-surface">Sign in to your workspace</h2>
              <p className="mt-1 text-body-md text-on-surface-muted">
                Use your SKY PRODUCTIONs account to manage live productions and finances.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface p-5 shadow-sm sm:p-6">
              <form className="space-y-4" onSubmit={submit} noValidate>
                <FormField label="Work Email" htmlFor="login-email" error={errors.email} required>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@skyproductions.in"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    invalid={!!errors.email}
                  />
                </FormField>

                <FormField label="Password" htmlFor="login-password" error={errors.password} required>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      invalid={!!errors.password}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-on-surface-subtle hover:bg-surface-muted hover:text-on-surface"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </FormField>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-body-sm text-on-surface-muted">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      className="h-4 w-4 accent-accent"
                    />
                    Keep me signed in
                  </label>
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="font-label text-label-md text-accent hover:text-accent-hover hover:underline"
                  >
                    Use demo credentials
                  </button>
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Signing in…" : "Sign In"}
                  {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
                </Button>
              </form>

              <div className="mt-5 rounded border border-border bg-surface-subtle p-3">
                <p className="flex items-center gap-1.5 font-label text-label-md text-on-surface">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" /> Demo account
                </p>
                <p className="mt-1 font-mono text-mono-sm text-on-surface-muted">admin@skyproductions.in</p>
                <p className="font-mono text-mono-sm text-on-surface-muted">sky2026</p>
                <p className="mt-1 text-body-sm text-on-surface-subtle">
                  Authentication is simulated — any valid email and a 6+ character password opens the demo.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 text-body-sm text-on-surface-subtle">
              <span>© 2026 SKY PRODUCTIONs</span>
              <Link href="/dashboard" className="inline-flex items-center gap-1 text-accent hover:text-accent-hover hover:underline">
                Continue without signing in <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
