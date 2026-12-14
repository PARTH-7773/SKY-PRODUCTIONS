"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  Building2,
  DatabaseZap,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { PageHeader } from "@/components/shared/page-header";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const SETTINGS_KEY = "sky-productions-settings-v1";

interface WorkspaceSettings {
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  gstin: string;
  address: string;
  currency: string;
  dateFormat: string;
  autoReminders: string;
  notifyOverdue: boolean;
  notifyNewEnquiries: boolean;
  notifyPaymentPosted: boolean;
}

const defaultSettings: WorkspaceSettings = {
  companyName: "SKY PRODUCTIONs",
  contactPerson: "Rajesh Patel",
  email: "accounts@skyproductions.in",
  phone: "+91 98250 44120",
  gstin: "24AABCS1429P1ZK",
  address: "402, Shivalik Business Hub, SG Highway, Ahmedabad, Gujarat 380054",
  currency: "INR",
  dateFormat: "DD MMM YYYY",
  autoReminders: "3 days before due date",
  notifyOverdue: true,
  notifyNewEnquiries: true,
  notifyPaymentPosted: true,
};

function SettingToggle({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-0 last:pb-0">
      <div>
        <label htmlFor={id} className="font-title text-title-sm text-on-surface">
          {label}
        </label>
        <p className="mt-0.5 text-body-sm text-on-surface-subtle">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-surface-muted"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow-sm transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { data, resetDemoData } = useDemoStore();
  const [settings, setSettings] = useState<WorkspaceSettings>(defaultSettings);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SETTINGS_KEY);
      if (stored) setSettings({ ...defaultSettings, ...(JSON.parse(stored) as Partial<WorkspaceSettings>) });
    } catch {
      setSettings(defaultSettings);
    }
  }, []);

  const save = () => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      toast.success("Workspace settings saved", {
        description: "Company details and notification preferences updated for this browser.",
      });
    } catch {
      toast.error("Could not save settings", { description: "Browser storage is unavailable." });
    }
  };

  return (
    <>
      <PageHeader
        title="Workspace Settings"
        description="Company profile, billing defaults, notification preferences and demo data controls."
        actions={
          <Button onClick={save}>
            <Save className="h-4 w-4" aria-hidden="true" /> Save Settings
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Company Profile</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">
                  Appears on quotations, invoices and exported reports.
                </p>
              </div>
              <Badge variant="accent">Demo workspace</Badge>
            </CardHeader>
            <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
              <FormField label="Company Name" htmlFor="settings-company" required>
                <Input
                  id="settings-company"
                  value={settings.companyName}
                  onChange={(event) => setSettings({ ...settings, companyName: event.target.value })}
                />
              </FormField>
              <FormField label="Primary Contact" htmlFor="settings-contact" required>
                <Input
                  id="settings-contact"
                  value={settings.contactPerson}
                  onChange={(event) => setSettings({ ...settings, contactPerson: event.target.value })}
                />
              </FormField>
              <FormField label="Accounts Email" htmlFor="settings-email" required>
                <Input
                  id="settings-email"
                  type="email"
                  value={settings.email}
                  onChange={(event) => setSettings({ ...settings, email: event.target.value })}
                />
              </FormField>
              <FormField label="Phone" htmlFor="settings-phone" required>
                <Input
                  id="settings-phone"
                  type="tel"
                  value={settings.phone}
                  onChange={(event) => setSettings({ ...settings, phone: event.target.value })}
                />
              </FormField>
              <FormField label="GSTIN" htmlFor="settings-gstin">
                <Input
                  id="settings-gstin"
                  value={settings.gstin}
                  onChange={(event) => setSettings({ ...settings, gstin: event.target.value })}
                  className="font-mono"
                />
              </FormField>
              <FormField label="Billing Address" htmlFor="settings-address" className="sm:col-span-2">
                <Input
                  id="settings-address"
                  value={settings.address}
                  onChange={(event) => setSettings({ ...settings, address: event.target.value })}
                />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-3 border-t border-border px-5 py-4 text-body-sm text-on-surface-muted sm:grid-cols-3">
              <span className="inline-flex items-center gap-2">
                <Building2 className="h-4 w-4 text-on-surface-subtle" aria-hidden="true" /> {settings.companyName}
              </span>
              <span className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4 text-on-surface-subtle" aria-hidden="true" /> {settings.email}
              </span>
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4 text-on-surface-subtle" aria-hidden="true" /> {settings.phone}
              </span>
              <span className="inline-flex items-center gap-2 sm:col-span-3">
                <MapPin className="h-4 w-4 shrink-0 text-on-surface-subtle" aria-hidden="true" /> {settings.address}
              </span>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Billing & Display Defaults</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">
                  Formatting rules applied across the workspace.
                </p>
              </div>
              <SlidersHorizontal className="h-4 w-4 text-on-surface-subtle" aria-hidden="true" />
            </CardHeader>
            <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-3">
              <FormField label="Currency" htmlFor="settings-currency" hint="Indian rupee with lakh grouping">
                <Select
                  id="settings-currency"
                  value={settings.currency}
                  onChange={(event) => setSettings({ ...settings, currency: event.target.value })}
                >
                  <option value="INR">INR — Indian Rupee (₹)</option>
                </Select>
              </FormField>
              <FormField label="Date Format" htmlFor="settings-date" hint="Used in tables, PDFs and exports">
                <Select
                  id="settings-date"
                  value={settings.dateFormat}
                  onChange={(event) => setSettings({ ...settings, dateFormat: event.target.value })}
                >
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                </Select>
              </FormField>
              <FormField label="Auto Payment Reminder" htmlFor="settings-reminder" hint="Applies to open invoices">
                <Select
                  id="settings-reminder"
                  value={settings.autoReminders}
                  onChange={(event) => setSettings({ ...settings, autoReminders: event.target.value })}
                >
                  <option>On due date</option>
                  <option>3 days before due date</option>
                  <option>7 days before due date</option>
                  <option>Disabled</option>
                </Select>
              </FormField>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Notification Preferences</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">
                  Demo toggles stored in this browser only.
                </p>
              </div>
              <BellRing className="h-4 w-4 text-on-surface-subtle" aria-hidden="true" />
            </CardHeader>
            <div className="px-5 pb-5">
              <SettingToggle
                id="notify-overdue"
                label="Overdue invoice alerts"
                description="Show a daily summary of invoices past their due date."
                checked={settings.notifyOverdue}
                onChange={(checked) => setSettings({ ...settings, notifyOverdue: checked })}
              />
              <SettingToggle
                id="notify-enquiries"
                label="New enquiry alerts"
                description="Notify when a new tournament enquiry is captured."
                checked={settings.notifyNewEnquiries}
                onChange={(checked) => setSettings({ ...settings, notifyNewEnquiries: checked })}
              />
              <SettingToggle
                id="notify-payments"
                label="Payment posting alerts"
                description="Notify the finance owner whenever a payment is allocated."
                checked={settings.notifyPaymentPosted}
                onChange={(checked) => setSettings({ ...settings, notifyPaymentPosted: checked })}
              />
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <UserRound className="h-4 w-4 text-on-surface-subtle" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-on-surface">Signed-in Account</h2>
            </div>
            <dl className="mt-3 space-y-2 text-body-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Name</dt>
                <dd className="text-on-surface">{settings.contactPerson}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Role</dt>
                <dd>
                  <Badge variant="accent">Owner / Admin</Badge>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Email</dt>
                <dd className="truncate text-on-surface">{settings.email}</dd>
              </div>
            </dl>
            <p className="mt-3 rounded border border-border bg-surface-subtle p-3 text-body-sm text-on-surface-muted">
              Authentication is out of scope for this demo build. Use the login screen to re-enter the workspace.
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <ShieldCheck className="h-4 w-4 text-on-surface-subtle" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-on-surface">Workspace Snapshot</h2>
            </div>
            <dl className="mt-3 space-y-2 text-body-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Tournaments</dt>
                <dd className="tabular-nums text-on-surface">{data.tournaments.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Enquiries</dt>
                <dd className="tabular-nums text-on-surface">{data.enquiries.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Invoices</dt>
                <dd className="tabular-nums text-on-surface">{data.invoices.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Payments</dt>
                <dd className="tabular-nums text-on-surface">{data.payments.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Storage</dt>
                <dd className="text-on-surface">localStorage</dd>
              </div>
            </dl>
          </Card>

          <Card className="border-danger/30 p-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <DatabaseZap className="h-4 w-4 text-danger" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-on-surface">Demo Data</h2>
            </div>
            <p className="mt-3 text-body-sm text-on-surface-muted">
              Reset every tournament, invoice, payment and inventory change back to the original demo dataset. This
              cannot be undone.
            </p>
            <Button variant="danger-outline" className="mt-4 w-full" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset Demo Data
            </Button>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset all demo data?"
        description="All local changes — including new tournaments, budget edits, invoices, payments and follow-ups — will be discarded and the original demo dataset restored."
        confirmLabel="Reset demo data"
        destructive
        onConfirm={() => {
          resetDemoData();
          toast.success("Demo data reset", { description: "Original tournaments, invoices and inventory restored." });
        }}
      />
    </>
  );
}
