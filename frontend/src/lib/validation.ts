import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Resolver } from "react-hook-form";

/**
 * Zod schemas with `.default()` produce a wider input type than their output type.
 * React Hook Form expects both sides to match, so this adapter pins the resolver to
 * the validated output shape used by each form.
 */
export function formResolver<T extends z.ZodTypeAny>(schema: T): Resolver<z.infer<T>, unknown, z.infer<T>> {
  return zodResolver(schema) as unknown as Resolver<z.infer<T>, unknown, z.infer<T>>;
}


const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;

export const enquirySchema = z.object({
  tournamentName: z.string().trim().min(3, "Tournament name must be at least 3 characters"),
  organizer: z.string().trim().min(2, "Organizer is required"),
  contactPerson: z.string().trim().min(2, "Contact person is required"),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid Indian phone number"),
  email: z.string().trim().email("Enter a valid email address"),
  sport: z.enum(["Cricket", "Box Cricket", "Pickleball", "Other Sports"]),
  eventDate: z.string().min(1, "Event date is required"),
  city: z.string().trim().min(2, "City is required"),
  estimatedBudget: z.coerce.number().min(1000, "Budget must be at least ₹1,000"),
  services: z.string().trim().min(2, "List at least one expected service"),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional().default(""),
});

export const tournamentSchema = z
  .object({
    name: z.string().trim().min(3, "Tournament name is required"),
    sport: z.enum(["Cricket", "Box Cricket", "Pickleball", "Other Sports"]),
    organizer: z.string().trim().min(2, "Organizer is required"),
    organizerContact: z.string().trim().min(2, "Contact person is required"),
    phone: z.string().trim().regex(phoneRegex, "Enter a valid Indian phone number"),
    email: z.string().trim().email("Enter a valid email address"),
    billingAddress: z.string().trim().min(5, "Billing address is required"),
    venue: z.string().trim().min(3, "Venue is required"),
    city: z.string().trim().min(2, "City is required"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    matches: z.coerce.number().int().min(1, "At least 1 match"),
    expectedAudience: z.coerce.number().int().min(0, "Cannot be negative"),
    grounds: z.coerce.number().int().min(1, "At least 1 ground or court"),
    format: z.string().trim().min(3, "Tournament format is required"),
    schedule: z.string().trim().min(3, "Schedule is required"),
    specialInstructions: z.string().max(1000, "Instructions cannot exceed 1000 characters").optional().default(""),
    expectedBudget: z.coerce.number().min(0, "Budget cannot be negative"),
    negotiatedPrice: z.coerce.number().min(0, "Price cannot be negative"),
    paymentTerms: z.string().min(1, "Select payment terms"),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: "End date cannot be before start date",
    path: ["endDate"],
  })
  .refine((data) => data.negotiatedPrice >= 0, {
    message: "Negotiated price cannot be negative",
    path: ["negotiatedPrice"],
  });

export const requirementSchema = z.object({
  category: z.enum([
    "A. Cameras",
    "B. LED Screens",
    "C. Audio",
    "D. Live Streaming",
    "E. Live Scoring",
    "F. Umpires",
    "G. Manpower",
    "H. Logistics",
  ]),
  item: z.string().trim().min(3, "Item name is required"),
  specifications: z.string().trim().min(3, "Add specifications or coverage details"),
  qty: z.coerce.number().min(1, "Quantity must be at least 1"),
  unit: z.string().trim().min(1, "Unit is required"),
  unitCost: z.coerce.number().min(0, "Cost cannot be negative"),
  source: z.enum(["Owned", "Rented", "External"]),
  approval: z.enum(["Approved", "Pending", "Rejected"]).optional().default("Pending"),
  notes: z.string().max(300, "Notes cannot exceed 300 characters").optional().default(""),
});

export const equipmentSchema = z.object({
  name: z.string().trim().min(3, "Equipment name is required"),
  category: z.string().trim().min(2, "Category is required"),
  ownership: z.enum(["Company Owned", "Rented"]),
  total: z.coerce.number().int().min(1, "At least 1 unit"),
  assigned: z.coerce.number().int().min(0).default(0),
  ratePerDay: z.coerce.number().min(0, "Rate cannot be negative"),
  vendor: z.string().optional().default(""),
  condition: z.enum(["Good", "Fair", "Maintenance", "Damaged"]),
  maintenanceNote: z.string().optional().default(""),
  notes: z.string().max(300).optional().default(""),
});

export const vendorSchema = z.object({
  name: z.string().trim().min(2, "Vendor name is required"),
  contactPerson: z.string().trim().min(2, "Contact person is required"),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid Indian phone number"),
  email: z.string().trim().email("Enter a valid email address"),
  category: z.string().trim().min(2, "Category is required"),
  rateDescription: z.string().trim().min(2, "Rate description is required"),
  outstandingPayable: z.coerce.number().min(0).default(0),
  gstin: z.string().optional().default(""),
  address: z.string().optional().default(""),
});

export const teamMemberSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid Indian phone number"),
  email: z.string().trim().email("Enter a valid email address"),
  role: z.string().trim().min(2, "Role is required"),
  skill: z.string().trim().min(2, "Skill is required"),
  dailyRate: z.coerce.number().min(0, "Rate cannot be negative"),
  availability: z.enum(["Available", "On Site", "Assigned", "Leave"]),
  assignedTournament: z.string().optional().default(""),
});

export const invoiceSchema = z.object({
  tournamentId: z.string().min(1, "Select a tournament"),
  billedParty: z.string().trim().min(2, "Billed party is required"),
  partyType: z.enum(["Organizer", "Sponsor"]),
  invoiceDate: z.string().min(1, "Invoice date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  amount: z.coerce.number().min(1, "Amount must be greater than zero"),
  description: z.string().trim().min(3, "Add an invoice line description"),
  notes: z.string().max(500).optional().default(""),
});

export const paymentSchema = z.object({
  invoiceId: z.string().min(1, "Select an invoice to allocate this payment"),
  amount: z.coerce.number().min(1, "Amount must be greater than zero"),
  date: z.string().min(1, "Payment date is required"),
  method: z.enum(["Bank Transfer", "UPI", "Cash", "Cheque"]),
  reference: z.string().trim().min(3, "Reference number is required"),
  note: z.string().max(300).optional().default(""),
});

export const quoteLineSchema = z.object({
  id: z.string(),
  description: z.string().trim().min(3, "Description is required"),
  qty: z.coerce.number().min(1, "Qty must be at least 1"),
  rate: z.coerce.number().min(0, "Rate cannot be negative"),
});

export const quotationSchema = z.object({
  tournamentId: z.string().min(1, "Select a tournament"),
  client: z.string().trim().min(2, "Client name is required"),
  validUntil: z.string().min(1, "Validity date is required"),
  lineItems: z.array(quoteLineSchema).min(1, "Add at least one line item"),
  discount: z.coerce.number().min(0).default(0),
  taxPercent: z.coerce.number().min(0).max(28).default(0),
  terms: z.string().trim().min(10, "Terms and conditions are required"),
  notes: z.string().optional().default(""),
});

export const followUpSchema = z.object({
  note: z.string().trim().min(5, "Note must be at least 5 characters"),
});

export const budgetLineSchema = z.object({
  category: z.enum([
    "Equipment",
    "Equipment Rental",
    "Manpower",
    "Transportation",
    "Accommodation",
    "Accommodation & Food",
    "Food",
    "Technical Setup",
    "Other",
    "Contingency",
  ]),
  description: z.string().trim().min(3, "Description is required"),
  qty: z.coerce.number().min(0.01, "Quantity must be greater than zero"),
  unitCost: z.coerce.number().min(0, "Unit cost cannot be negative"),
  vendor: z.string().optional().default(""),
});

export const extraServiceSchema = z.object({
  description: z.string().trim().min(3, "Description is required"),
  amount: z.coerce.number().min(1, "Amount must be greater than zero"),
  requestedBy: z.string().trim().min(2, "Requested by is required"),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;
export type TournamentFormValues = z.infer<typeof tournamentSchema>;
export type RequirementFormValues = z.infer<typeof requirementSchema>;
export type EquipmentFormValues = z.infer<typeof equipmentSchema>;
export type VendorFormValues = z.infer<typeof vendorSchema>;
export type TeamMemberFormValues = z.infer<typeof teamMemberSchema>;
export type InvoiceFormValues = z.infer<typeof invoiceSchema>;
export type PaymentFormValues = z.infer<typeof paymentSchema>;
export type QuotationFormValues = z.infer<typeof quotationSchema>;
export type BudgetLineFormValues = z.infer<typeof budgetLineSchema>;
export type ExtraServiceFormValues = z.infer<typeof extraServiceSchema>;
