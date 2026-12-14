export type SportType = "Cricket" | "Box Cricket" | "Pickleball" | "Other Sports";

export type TournamentStatus =
  | "Planning"
  | "Quotation"
  | "Confirmed"
  | "In Progress"
  | "Completed"
  | "Postponed"
  | "Cancelled";

export type PaymentStatus = "Unbilled" | "Invoiced" | "Partially Paid" | "Paid" | "Overdue";

export type EnquiryStatus =
  | "New"
  | "Contacted"
  | "Requirements Discussion"
  | "Budget Preparation"
  | "Quotation Sent"
  | "Converted"
  | "Lost";

export type ApprovalStatus = "Approved" | "Pending" | "Rejected";

export type RequirementSource = "Owned" | "Rented" | "External";

export type EquipmentOwnership = "Company Owned" | "Rented";

export type EquipmentCondition = "Good" | "Fair" | "Maintenance" | "Damaged";

export type TeamAvailability = "Available" | "On Site" | "Assigned" | "Leave";

export type QuotationStatus = "Draft" | "Sent" | "Negotiation" | "Accepted" | "Rejected" | "Expired";

export type InvoiceStatus = "Draft" | "Issued" | "Partially Paid" | "Paid" | "Overdue" | "Cancelled";

export type ClientType = "Organizer" | "Sponsor";

export type PaymentMethod = "Bank Transfer" | "UPI" | "Cash" | "Cheque";

export type TimelineState = "complete" | "active" | "pending";

export interface TimelineEvent {
  id: string;
  title: string;
  date: string;
  description: string;
  state: TimelineState;
}

export interface TournamentTask {
  id: string;
  title: string;
  description: string;
  tone: "danger" | "accent" | "warning";
}

export interface TournamentDocument {
  id: string;
  name: string;
  date: string;
  size: string;
}

export interface Tournament {
  id: string;
  code: string;
  name: string;
  sport: SportType;
  organizer: string;
  organizerContact: string;
  phone: string;
  email: string;
  billingAddress: string;
  venue: string;
  city: string;
  startDate: string;
  endDate: string;
  matches: number;
  grounds: number;
  expectedAudience: number;
  format: string;
  schedule: string;
  specialInstructions: string;
  paymentTerms: string;
  projectValue: number;
  estimatedCost: number;
  actualExpenses: number;
  received: number;
  status: TournamentStatus;
  paymentStatus: PaymentStatus;
  progress: number;
  createdAt: string;
  timeline: TimelineEvent[];
  tasks: TournamentTask[];
  documents: TournamentDocument[];
}

export interface Enquiry {
  id: string;
  tournamentName: string;
  organizer: string;
  contactPerson: string;
  phone: string;
  email: string;
  sport: SportType;
  eventDate: string;
  city: string;
  services: string[];
  estimatedBudget: number;
  status: EnquiryStatus;
  notes: string;
  createdAt: string;
}

export type RequirementCategory =
  | "A. Cameras"
  | "B. LED Screens"
  | "C. Audio"
  | "D. Live Streaming"
  | "E. Live Scoring"
  | "F. Umpires"
  | "G. Manpower"
  | "H. Logistics";

export interface Requirement {
  id: string;
  tournamentId: string;
  category: RequirementCategory;
  item: string;
  specifications: string;
  qty: number;
  unit: string;
  unitCost: number;
  source: RequirementSource;
  approval: ApprovalStatus;
  notes: string;
}

export interface EquipmentAllocation {
  id: string;
  tournament: string;
  qty: number;
  from: string;
  to: string;
}

export interface Equipment {
  id: string;
  code: string;
  name: string;
  category: string;
  ownership: EquipmentOwnership;
  total: number;
  available: number;
  assigned: number;
  condition: EquipmentCondition;
  maintenanceNote: string;
  ratePerDay: number;
  vendor: string;
  purchasedOn: string;
  notes: string;
  allocations: EquipmentAllocation[];
}

export interface Vendor {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  rateDescription: string;
  outstandingPayable: number;
  gstin: string;
  address: string;
}

export interface TeamMember {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  skill: string;
  dailyRate: number;
  availability: TeamAvailability;
  assignedTournament: string | null;
}

export type BudgetCategory =
  | "Equipment"
  | "Equipment Rental"
  | "Manpower"
  | "Transportation"
  | "Accommodation"
  | "Accommodation & Food"
  | "Food"
  | "Technical Setup"
  | "Other"
  | "Contingency";

export interface BudgetLine {
  id: string;
  category: BudgetCategory;
  description: string;
  qty: number;
  unitCost: number;
  vendor: string;
}

export interface QuoteLineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export interface QuoteRevision {
  version: number;
  date: string;
  total: number;
  summary: string;
}

export interface Quotation {
  id: string;
  number: string;
  version: number;
  tournamentId: string;
  tournamentName: string;
  client: string;
  date: string;
  validUntil: string;
  status: QuotationStatus;
  lineItems: QuoteLineItem[];
  discount: number;
  taxPercent: number;
  terms: string;
  notes: string;
  revisions: QuoteRevision[];
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export interface FollowUp {
  id: string;
  date: string;
  note: string;
  by: string;
}

export interface Invoice {
  id: string;
  number: string;
  tournamentId: string;
  tournamentName: string;
  billedParty: string;
  partyType: ClientType;
  invoiceDate: string;
  dueDate: string;
  amount: number;
  paid: number;
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  notes: string;
  followUps: FollowUp[];
}

export interface Payment {
  id: string;
  code: string;
  date: string;
  payer: string;
  tournamentId: string;
  tournamentName: string;
  invoiceId: string;
  invoiceNumber: string;
  method: PaymentMethod;
  reference: string;
  amount: number;
  note: string;
}

export interface ExecutionTask {
  id: string;
  tournamentId: string;
  phase: string;
  label: string;
  completed: boolean;
}

export interface ExtraService {
  id: string;
  tournamentId: string;
  description: string;
  amount: number;
  requestedBy: string;
  status: "Ready to invoice" | "Invoiced";
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  date: string;
  tone: "success" | "accent" | "warning" | "danger" | "neutral";
}

export interface DemoData {
  tournaments: Tournament[];
  enquiries: Enquiry[];
  requirements: Requirement[];
  equipment: Equipment[];
  vendors: Vendor[];
  team: TeamMember[];
  budgets: Record<string, BudgetLine[]>;
  quotations: Quotation[];
  invoices: Invoice[];
  payments: Payment[];
  executions: ExecutionTask[];
  extras: ExtraService[];
  followUps: Record<string, FollowUp[]>;
}
