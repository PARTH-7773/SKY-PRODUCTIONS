"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { ArrowLeft, CheckCircle2, IndianRupee, Save, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { formResolver, tournamentSchema, type TournamentFormValues } from "@/lib/validation";
import { formatINR, percentOf } from "@/lib/currency";
import { daysBetween, formatDate } from "@/lib/dates";
import type { SportType } from "@/types";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { FormField, FormSection } from "@/components/shared/form-field";

const paymentTerms = [
  "50% Advance, 50% On Completion",
  "40% Advance, 40% Day 1, 20% Post-Event",
  "100% Advance",
  "30% Advance, 40% Mid-Event, 30% Post-Event",
];

const defaults: TournamentFormValues = {
  name: "",
  sport: "Cricket",
  organizer: "",
  organizerContact: "",
  phone: "",
  email: "",
  billingAddress: "",
  venue: "",
  city: "",
  startDate: "2027-01-15",
  endDate: "2027-01-18",
  matches: 24,
  grounds: 1,
  expectedAudience: 1200,
  format: "16 Teams • League + Knockout",
  schedule: "6:00 PM – 11:00 PM IST",
  specialInstructions: "",
  expectedBudget: 150000,
  negotiatedPrice: 220000,
  paymentTerms: paymentTerms[0],
};

export function NewTournamentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, addTournament } = useDemoStore();
  const enquiryId = searchParams.get("enquiry");
  const sourceEnquiry = useMemo(
    () => data.enquiries.find((enquiry) => enquiry.id === enquiryId),
    [data.enquiries, enquiryId],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TournamentFormValues>({
    resolver: formResolver(tournamentSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    if (!sourceEnquiry) return;
    reset({
      name: sourceEnquiry.tournamentName,
      sport: sourceEnquiry.sport,
      organizer: sourceEnquiry.organizer,
      organizerContact: sourceEnquiry.contactPerson,
      phone: sourceEnquiry.phone,
      email: sourceEnquiry.email,
      billingAddress: `${sourceEnquiry.organizer}, ${sourceEnquiry.city}`,
      venue: `${sourceEnquiry.city} Sports Complex`,
      city: sourceEnquiry.city,
      startDate: sourceEnquiry.eventDate,
      endDate: sourceEnquiry.eventDate,
      matches: 24,
      grounds: 1,
      expectedAudience: 1200,
      format: "Tournament format to be confirmed",
      schedule: "Schedule to be confirmed with organizer",
      specialInstructions: sourceEnquiry.notes,
      expectedBudget: Math.round(sourceEnquiry.estimatedBudget * 0.68),
      negotiatedPrice: sourceEnquiry.estimatedBudget,
      paymentTerms: paymentTerms[0],
    });
  }, [reset, sourceEnquiry]);

  const values = watch();
  const duration = Math.max(1, daysBetween(values.startDate, values.endDate) + 1);
  const estimatedProfit = (values.negotiatedPrice || 0) - (values.expectedBudget || 0);
  const margin = percentOf(estimatedProfit, values.negotiatedPrice || 1);

  const submit = (status: "Planning" | "Confirmed") => (formValues: TournamentFormValues) => {
    const tournament = addTournament({
      ...formValues,
      sport: formValues.sport as SportType,
      estimatedCost: formValues.expectedBudget,
      projectValue: formValues.negotiatedPrice,
      status,
    });
    toast.success(status === "Planning" ? "Draft tournament saved" : "Tournament created", {
      description: `${tournament.code} — ${tournament.name}`,
    });
    if (status === "Planning") {
      router.push("/tournaments");
    } else {
      router.push(`/tournaments/${tournament.code}`);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/tournaments" className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-muted hover:text-accent">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to tournaments
          </Link>
          <h1 className="mt-1 font-headline text-headline-lg text-on-surface">Create Tournament</h1>
          <p className="mt-0.5 text-body-md text-on-surface-muted">
            Set up the production workspace. Financial and delivery details can be revised later.
          </p>
        </div>
        {sourceEnquiry ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-accent-surface px-3 py-1.5 font-label text-label-md text-on-accent-surface">
            <Trophy className="h-4 w-4" aria-hidden="true" /> Prefilled from {sourceEnquiry.id}
          </span>
        ) : null}
      </div>

      <form className="mx-auto max-w-4xl space-y-6" onSubmit={handleSubmit(submit("Confirmed"))} noValidate>
        <FormSection title="1. Basic Information" description="Tournament identity, venue and capacity.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Tournament Name" htmlFor="trn-name" error={errors.name?.message} required className="md:col-span-2">
              <Input id="trn-name" placeholder="e.g. Surat Night Box Cricket Fiesta" invalid={!!errors.name} {...register("name")} />
            </FormField>
            <FormField label="Sport Type" htmlFor="trn-sport" error={errors.sport?.message} required>
              <Select id="trn-sport" invalid={!!errors.sport} {...register("sport")}>
                <option>Cricket</option>
                <option>Box Cricket</option>
                <option>Pickleball</option>
                <option>Other Sports</option>
              </Select>
            </FormField>
            <FormField label="Organizer" htmlFor="trn-organizer" error={errors.organizer?.message} required>
              <Input id="trn-organizer" placeholder="Club / company" invalid={!!errors.organizer} {...register("organizer")} />
            </FormField>
            <FormField label="Venue" htmlFor="trn-venue" error={errors.venue?.message} required>
              <Input id="trn-venue" placeholder="Ground or arena name" invalid={!!errors.venue} {...register("venue")} />
            </FormField>
            <FormField label="City" htmlFor="trn-city" error={errors.city?.message} required>
              <Input id="trn-city" placeholder="Ahmedabad" invalid={!!errors.city} {...register("city")} />
            </FormField>
            <FormField label="Start Date" htmlFor="trn-start" error={errors.startDate?.message} required>
              <Input id="trn-start" type="date" invalid={!!errors.startDate} {...register("startDate")} />
            </FormField>
            <FormField
              label="End Date"
              htmlFor="trn-end"
              error={errors.endDate?.message}
              hint={`${duration} event ${duration === 1 ? "day" : "days"} • ${formatDate(values.startDate)} to ${formatDate(values.endDate)}`}
              required
            >
              <Input id="trn-end" type="date" invalid={!!errors.endDate} {...register("endDate")} />
            </FormField>
            <FormField label="Number of Matches" htmlFor="trn-matches" error={errors.matches?.message} required>
              <Input id="trn-matches" type="number" min={1} invalid={!!errors.matches} {...register("matches")} />
            </FormField>
            <FormField label="Expected Audience" htmlFor="trn-audience" error={errors.expectedAudience?.message} required>
              <Input id="trn-audience" type="number" min={0} invalid={!!errors.expectedAudience} {...register("expectedAudience")} />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="2. Organizer Contact Information" description="Used for quotations, invoices and payment follow-ups.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Organizer Contact Person" htmlFor="trn-contact" error={errors.organizerContact?.message} required>
              <Input id="trn-contact" placeholder="Full name" invalid={!!errors.organizerContact} {...register("organizerContact")} />
            </FormField>
            <FormField label="Phone Number" htmlFor="trn-phone" error={errors.phone?.message} required>
              <Input id="trn-phone" type="tel" placeholder="+91 98250 44120" invalid={!!errors.phone} {...register("phone")} />
            </FormField>
            <FormField label="Email Address" htmlFor="trn-email" error={errors.email?.message} required>
              <Input id="trn-email" type="email" placeholder="name@organizer.in" invalid={!!errors.email} {...register("email")} />
            </FormField>
            <FormField label="Billing Address" htmlFor="trn-address" error={errors.billingAddress?.message} required>
              <Input id="trn-address" placeholder="Street, area, city, PIN" invalid={!!errors.billingAddress} {...register("billingAddress")} />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="3. Event Details" description="Production format, schedule and on-ground instructions.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Tournament Format" htmlFor="trn-format" error={errors.format?.message} required>
              <Input id="trn-format" placeholder="16 Teams • League + Knockout" invalid={!!errors.format} {...register("format")} />
            </FormField>
            <FormField label="Number of Grounds / Courts" htmlFor="trn-grounds" error={errors.grounds?.message} required>
              <Input id="trn-grounds" type="number" min={1} invalid={!!errors.grounds} {...register("grounds")} />
            </FormField>
            <FormField label="Match Schedule & Timings" htmlFor="trn-schedule" error={errors.schedule?.message} required className="md:col-span-2">
              <Input id="trn-schedule" placeholder="6:00 PM – 11:30 PM IST daily" invalid={!!errors.schedule} {...register("schedule")} />
            </FormField>
            <FormField label="Special Instructions" htmlFor="trn-instructions" error={errors.specialInstructions?.message} optional className="md:col-span-2">
              <Textarea
                id="trn-instructions"
                placeholder="Sponsor overlays, camera limitations, broadcast-specific requirements…"
                {...register("specialInstructions")}
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection title="4. Financial Information (INR)" description="Budget baseline and the final negotiated project value.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField label="Expected Budget (₹)" htmlFor="trn-budget" error={errors.expectedBudget?.message} required>
              <Input id="trn-budget" type="number" min={0} step={1000} invalid={!!errors.expectedBudget} {...register("expectedBudget")} />
            </FormField>
            <FormField label="Negotiated Project Price (₹)" htmlFor="trn-price" error={errors.negotiatedPrice?.message} required>
              <Input id="trn-price" type="number" min={0} step={1000} invalid={!!errors.negotiatedPrice} {...register("negotiatedPrice")} />
            </FormField>
            <FormField label="Payment Terms" htmlFor="trn-terms" error={errors.paymentTerms?.message} required>
              <Select id="trn-terms" invalid={!!errors.paymentTerms} {...register("paymentTerms")}>
                {paymentTerms.map((term) => (
                  <option key={term} value={term}>
                    {term}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded border border-border bg-surface-subtle p-4 sm:grid-cols-3">
            <div>
              <p className="font-label text-label-md text-on-surface-muted">Expected Cost</p>
              <p className="mt-0.5 font-title text-title-md tabular-nums text-on-surface">{formatINR(values.expectedBudget || 0)}</p>
            </div>
            <div>
              <p className="font-label text-label-md text-on-surface-muted">Negotiated Price</p>
              <p className="mt-0.5 font-title text-title-md tabular-nums text-accent">{formatINR(values.negotiatedPrice || 0)}</p>
            </div>
            <div>
              <p className="font-label text-label-md text-on-surface-muted">Expected Profit</p>
              <p className={`mt-0.5 flex items-center gap-1 font-title text-title-md tabular-nums ${estimatedProfit >= 0 ? "text-success" : "text-danger"}`}>
                <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                {formatINR(estimatedProfit)} <span className="text-body-sm font-normal">({margin.toFixed(1)}%)</span>
              </p>
            </div>
          </div>
        </FormSection>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-body-sm text-on-surface-subtle">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Validation runs before a tournament is saved.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="secondary">
              <Link href="/tournaments">Cancel</Link>
            </Button>
            <Button variant="secondary" onClick={handleSubmit(submit("Planning"))} disabled={isSubmitting}>
              <Save className="h-4 w-4" aria-hidden="true" /> Save Draft
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              <Trophy className="h-4 w-4" aria-hidden="true" /> Create Tournament
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}
