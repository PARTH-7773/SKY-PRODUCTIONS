"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { format } from "date-fns";
import { initialDemoData } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import type {
  BudgetLine,
  DemoData,
  Enquiry,
  Equipment,
  ExecutionTask,
  ExtraService,
  FollowUp,
  Invoice,
  Payment,
  Quotation,
  Requirement,
  TeamMember,
  Tournament,
  Vendor,
} from "@/types";

const STORAGE_KEY = "sky-productions-demo-v1";

export interface NewTournamentInput {
  name: string;
  sport: Tournament["sport"];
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
  status?: Tournament["status"];
}

interface DemoStoreValue {
  data: DemoData;
  hydrated: boolean;
  resetDemoData: () => void;
  addEnquiry: (input: Omit<Enquiry, "id" | "createdAt">) => Enquiry;
  updateEnquiry: (id: string, patch: Partial<Enquiry>) => void;
  convertEnquiry: (id: string) => void;
  addTournament: (input: NewTournamentInput) => Tournament;
  updateTournament: (id: string, patch: Partial<Tournament>) => void;
  addRequirement: (input: Requirement) => void;
  updateRequirement: (id: string, patch: Partial<Requirement>) => void;
  deleteRequirement: (id: string) => void;
  addEquipment: (input: Omit<Equipment, "id" | "code">) => void;
  updateEquipment: (id: string, patch: Partial<Equipment>) => void;
  allocateEquipment: (id: string, allocation: { tournament: string; qty: number; from: string; to: string }) => void;
  addVendor: (input: Omit<Vendor, "id">) => void;
  updateVendor: (id: string, patch: Partial<Vendor>) => void;
  addTeamMember: (input: Omit<TeamMember, "id">) => void;
  updateTeamMember: (id: string, patch: Partial<TeamMember>) => void;
  addBudgetLine: (tournamentId: string, line: Omit<BudgetLine, "id">) => void;
  updateBudgetLine: (tournamentId: string, lineId: string, patch: Partial<BudgetLine>) => void;
  deleteBudgetLine: (tournamentId: string, lineId: string) => void;
  addQuotation: (input: Omit<Quotation, "id" | "number" | "version" | "revisions">) => Quotation;
  updateQuotation: (id: string, patch: Partial<Quotation>) => void;
  reviseQuotation: (id: string, patch: Partial<Quotation>, summary: string) => void;
  addInvoice: (input: Omit<Invoice, "id" | "number" | "paid" | "status" | "followUps" | "lineItems"> & { description: string }) => Invoice;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  recordPayment: (input: Omit<Payment, "id" | "code" | "payer" | "tournamentId" | "tournamentName" | "invoiceNumber">) => Payment;
  addFollowUp: (invoiceId: string, note: string, by?: string) => void;
  toggleExecutionTask: (taskId: string) => void;
  addExtraService: (input: Omit<ExtraService, "id" | "status">) => void;
  setExtraServiceStatus: (id: string, status: ExtraService["status"]) => void;
}

const DemoStoreContext = createContext<DemoStoreValue | null>(null);

function cloneData(data: DemoData): DemoData {
  return JSON.parse(JSON.stringify(data)) as DemoData;
}

function today() {
  return format(new Date(), "yyyy-MM-dd");
}

function nextSequence(existing: string[], prefix: string, fallback: number) {
  const numbers = existing
    .map((value) => {
      const match = value.match(new RegExp(`${prefix}-(\\d+)$`));
      return match ? Number(match[1]) : 0;
    })
    .filter((value) => Number.isFinite(value));
  const next = Math.max(fallback - 1, ...numbers) + 1;
  return String(next).padStart(3, "0");
}

function isValidData(value: unknown): value is DemoData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DemoData>;
  return Array.isArray(candidate.tournaments) && Array.isArray(candidate.invoices) && Array.isArray(candidate.payments);
}

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DemoData>(() => cloneData(initialDemoData));
  const [hydrated, setHydrated] = useState(false);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (isValidData(parsed)) {
          setData((current) => ({ ...cloneData(parsed), followUps: { ...current.followUps, ...parsed.followUps } }));
        }
      }
    } catch {
      // A corrupt demo payload should never block the app.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage can be unavailable in private mode; demo state still lives in memory.
    }
  }, [data, hydrated]);

  const resetDemoData = useCallback(() => {
    setData(cloneData(initialDemoData));
  }, []);

  const addEnquiry = useCallback((input: Omit<Enquiry, "id" | "createdAt">) => {
    const id = `ENQ-2026-${nextSequence(dataRef.current.enquiries.map((item) => item.id), "ENQ-2026", 90)}`;
    const enquiry: Enquiry = { ...input, id, createdAt: today() };
    setData((current) => ({ ...current, enquiries: [enquiry, ...current.enquiries] }));
    return enquiry;
  }, []);

  const updateEnquiry = useCallback((id: string, patch: Partial<Enquiry>) => {
    setData((current) => ({
      ...current,
      enquiries: current.enquiries.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const convertEnquiry = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      enquiries: current.enquiries.map((item) => (item.id === id ? { ...item, status: "Converted" } : item)),
    }));
  }, []);

  const addTournament = useCallback((input: NewTournamentInput) => {
    const id = `TRN-2026-${nextSequence(dataRef.current.tournaments.map((item) => item.id), "TRN-2026", 21)}`;
    const tournament: Tournament = {
      ...input,
      id,
      code: id,
      actualExpenses: 0,
      received: 0,
      paymentStatus: "Unbilled",
      status: input.status ?? "Planning",
      progress: 0,
      createdAt: today(),
      timeline: [
        {
          id: `${id}-tl-1`,
          title: "Tournament Created",
          date: today(),
          description: "Project workspace created from the SKY PRODUCTIONs pipeline",
          state: "complete",
        },
        {
          id: `${id}-tl-2`,
          title: "Technical Requirements",
          date: today(),
          description: "Capture equipment, manpower and logistics requirements",
          state: "active",
        },
      ],
      tasks: [],
      documents: [],
    };
    setData((current) => ({ ...current, tournaments: [tournament, ...current.tournaments] }));
    return tournament;
  }, []);

  const updateTournament = useCallback((id: string, patch: Partial<Tournament>) => {
    setData((current) => ({
      ...current,
      tournaments: current.tournaments.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const addRequirement = useCallback((input: Requirement) => {
    const id = `REQ-${input.tournamentId.replace("TRN-2026-", "")}-${Date.now().toString().slice(-5)}`;
    setData((current) => ({ ...current, requirements: [{ ...input, id }, ...current.requirements] }));
  }, []);

  const updateRequirement = useCallback((id: string, patch: Partial<Requirement>) => {
    setData((current) => ({
      ...current,
      requirements: current.requirements.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const deleteRequirement = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      requirements: current.requirements.filter((item) => item.id !== id),
    }));
  }, []);

  const addEquipment = useCallback((input: Omit<Equipment, "id" | "code">) => {
    const sequence = String(dataRef.current.equipment.length + 1).padStart(2, "0");
    const categoryCode = input.category.slice(0, 3).toUpperCase();
    const id = `EQP-${categoryCode}-${sequence}`;
    setData((current) => ({
      ...current,
      equipment: [{ ...input, id, code: id }, ...current.equipment],
    }));
  }, []);

  const updateEquipment = useCallback((id: string, patch: Partial<Equipment>) => {
    setData((current) => ({
      ...current,
      equipment: current.equipment.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        next.code = next.id;
        if (patch.total !== undefined || patch.assigned !== undefined) {
          next.assigned = Math.min(next.assigned, next.total);
          next.available = Math.max(0, next.total - next.assigned);
        }
        return next;
      }),
    }));
  }, []);

  const allocateEquipment = useCallback(
    (id: string, allocation: { tournament: string; qty: number; from: string; to: string }) => {
      setData((current) => ({
        ...current,
        equipment: current.equipment.map((item) => {
          if (item.id !== id) return item;
          const qty = Math.max(0, Math.min(allocation.qty, item.available));
          return {
            ...item,
            assigned: item.assigned + qty,
            available: item.available - qty,
            allocations: [
              { id: `AL-${Date.now()}`, ...allocation, qty },
              ...item.allocations,
            ],
          };
        }),
      }));
    },
    [],
  );

  const addVendor = useCallback((input: Omit<Vendor, "id">) => {
    const id = `VEN-${String(dataRef.current.vendors.length + 1).padStart(3, "0")}`;
    setData((current) => ({ ...current, vendors: [...current.vendors, { ...input, id }] }));
  }, []);

  const updateVendor = useCallback((id: string, patch: Partial<Vendor>) => {
    setData((current) => ({
      ...current,
      vendors: current.vendors.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const addTeamMember = useCallback((input: Omit<TeamMember, "id">) => {
    const id = `EMP-${String(dataRef.current.team.length + 1).padStart(3, "0")}`;
    setData((current) => ({ ...current, team: [...current.team, { ...input, id }] }));
  }, []);

  const updateTeamMember = useCallback((id: string, patch: Partial<TeamMember>) => {
    setData((current) => ({
      ...current,
      team: current.team.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const addBudgetLine = useCallback((tournamentId: string, line: Omit<BudgetLine, "id">) => {
    const id = `BL-${Date.now()}`;
    setData((current) => ({
      ...current,
      budgets: {
        ...current.budgets,
        [tournamentId]: [...(current.budgets[tournamentId] ?? []), { ...line, id }],
      },
    }));
  }, []);

  const updateBudgetLine = useCallback((tournamentId: string, lineId: string, patch: Partial<BudgetLine>) => {
    setData((current) => ({
      ...current,
      budgets: {
        ...current.budgets,
        [tournamentId]: (current.budgets[tournamentId] ?? []).map((line) =>
          line.id === lineId ? { ...line, ...patch } : line,
        ),
      },
    }));
  }, []);

  const deleteBudgetLine = useCallback((tournamentId: string, lineId: string) => {
    setData((current) => ({
      ...current,
      budgets: {
        ...current.budgets,
        [tournamentId]: (current.budgets[tournamentId] ?? []).filter((line) => line.id !== lineId),
      },
    }));
  }, []);

  const addQuotation = useCallback((input: Omit<Quotation, "id" | "number" | "version" | "revisions">) => {
    const sequence = nextSequence(dataRef.current.quotations.map((item) => item.number), "QT-2026", 37);
    const number = `QT-2026-${sequence}`;
    const quotation: Quotation = {
      ...input,
      id: `QUO-${Date.now()}`,
      number,
      version: 1,
      revisions: [
        {
          version: 1,
          date: today(),
          total: input.lineItems.reduce((total, line) => total + line.qty * line.rate, 0) - input.discount,
          summary: "Initial quotation created.",
        },
      ],
    };
    setData((current) => ({ ...current, quotations: [quotation, ...current.quotations] }));
    return quotation;
  }, []);

  const updateQuotation = useCallback((id: string, patch: Partial<Quotation>) => {
    setData((current) => ({
      ...current,
      quotations: current.quotations.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const reviseQuotation = useCallback((id: string, patch: Partial<Quotation>, summary: string) => {
    setData((current) => ({
      ...current,
      quotations: current.quotations.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        const version = item.version + 1;
        const total = next.lineItems.reduce((sum, line) => sum + line.qty * line.rate, 0) - next.discount;
        return {
          ...next,
          version,
          revisions: [
            { version, date: today(), total, summary },
            ...item.revisions,
          ],
        };
      }),
    }));
  }, []);

  const addInvoice = useCallback(
    (
      input: Omit<Invoice, "id" | "number" | "paid" | "status" | "followUps" | "lineItems"> & {
        description: string;
      },
    ) => {
      const sequence = nextSequence(dataRef.current.invoices.map((item) => item.number), "INV-2026", 45);
      const number = `INV-2026-${sequence}`;
      const invoice: Invoice = {
        id: `INV-${Date.now()}`,
        number,
        tournamentId: input.tournamentId,
        tournamentName: input.tournamentName,
        billedParty: input.billedParty,
        partyType: input.partyType,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        amount: input.amount,
        paid: 0,
        status: "Issued",
        lineItems: [
          {
            id: `IL-${Date.now()}`,
            description: input.description,
            qty: 1,
            rate: input.amount,
          },
        ],
        notes: input.notes,
        followUps: [],
      };
      setData((current) => ({
        ...current,
        invoices: [invoice, ...current.invoices],
        tournaments: current.tournaments.map((tournament) =>
          tournament.id === input.tournamentId
            ? { ...tournament, paymentStatus: "Invoiced" as const }
            : tournament,
        ),
      }));
      return invoice;
    },
    [],
  );

  const updateInvoice = useCallback((id: string, patch: Partial<Invoice>) => {
    setData((current) => ({
      ...current,
      invoices: current.invoices.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const recordPayment = useCallback(
    (
      input: Omit<Payment, "id" | "code" | "payer" | "tournamentId" | "tournamentName" | "invoiceNumber">,
    ) => {
      const invoice = dataRef.current.invoices.find((item) => item.id === input.invoiceId);
      const payer = invoice?.billedParty ?? "Client";
      const tournamentId = invoice?.tournamentId ?? "";
      const tournamentName = invoice?.tournamentName ?? "";
      const invoiceNumber = invoice?.number ?? "";
      const code = `PAY-2026-${nextSequence(dataRef.current.payments.map((item) => item.code), "PAY-2026", 111)}`;
      const payment: Payment = {
        ...input,
        id: `PAY-${Date.now()}`,
        code,
        payer,
        tournamentId,
        tournamentName,
        invoiceNumber,
      };

      setData((current) => {
        const invoices = current.invoices.map((item) => {
          if (item.id !== input.invoiceId) return item;
          const paid = Math.min(item.amount, item.paid + input.amount);
          const status: Invoice["status"] = paid >= item.amount ? "Paid" : "Partially Paid";
          return { ...item, paid, status };
        });
        const updatedInvoice = invoices.find((item) => item.id === input.invoiceId);
        const outstanding = updatedInvoice ? Math.max(0, updatedInvoice.amount - updatedInvoice.paid) : 0;
        const tournaments = current.tournaments.map((tournament) => {
          if (tournament.id !== tournamentId) return tournament;
          return {
            ...tournament,
            received: tournament.received + Math.min(input.amount, outstanding + input.amount),
            paymentStatus:
              outstanding === 0 ? ("Paid" as const) : tournament.paymentStatus === "Unbilled" ? ("Invoiced" as const) : ("Partially Paid" as const),
          };
        });
        return { ...current, payments: [payment, ...current.payments], invoices, tournaments };
      });

      return payment;
    },
    [],
  );

  const addFollowUp = useCallback((invoiceId: string, note: string, by = "Rajesh Patel") => {
    const followUp: FollowUp = { id: `FU-${Date.now()}`, date: today(), note, by };
    setData((current) => ({
      ...current,
      invoices: current.invoices.map((invoice) =>
        invoice.id === invoiceId ? { ...invoice, followUps: [followUp, ...invoice.followUps] } : invoice,
      ),
    }));
  }, []);

  const toggleExecutionTask = useCallback((taskId: string) => {
    setData((current) => ({
      ...current,
      executions: current.executions.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    }));
  }, []);

  const addExtraService = useCallback((input: Omit<ExtraService, "id" | "status">) => {
    const extra: ExtraService = { ...input, id: `EXTRA-${Date.now()}`, status: "Ready to invoice" };
    setData((current) => ({ ...current, extras: [extra, ...current.extras] }));
  }, []);

  const setExtraServiceStatus = useCallback((id: string, status: ExtraService["status"]) => {
    setData((current) => ({
      ...current,
      extras: current.extras.map((extra) => (extra.id === id ? { ...extra, status } : extra)),
    }));
  }, []);

  const value = useMemo<DemoStoreValue>(
    () => ({
      data,
      hydrated,
      resetDemoData,
      addEnquiry,
      updateEnquiry,
      convertEnquiry,
      addTournament,
      updateTournament,
      addRequirement,
      updateRequirement,
      deleteRequirement,
      addEquipment,
      updateEquipment,
      allocateEquipment,
      addVendor,
      updateVendor,
      addTeamMember,
      updateTeamMember,
      addBudgetLine,
      updateBudgetLine,
      deleteBudgetLine,
      addQuotation,
      updateQuotation,
      reviseQuotation,
      addInvoice,
      updateInvoice,
      recordPayment,
      addFollowUp,
      toggleExecutionTask,
      addExtraService,
      setExtraServiceStatus,
    }),
    [
      data,
      hydrated,
      resetDemoData,
      addEnquiry,
      updateEnquiry,
      convertEnquiry,
      addTournament,
      updateTournament,
      addRequirement,
      updateRequirement,
      deleteRequirement,
      addEquipment,
      updateEquipment,
      allocateEquipment,
      addVendor,
      updateVendor,
      addTeamMember,
      updateTeamMember,
      addBudgetLine,
      updateBudgetLine,
      deleteBudgetLine,
      addQuotation,
      updateQuotation,
      reviseQuotation,
      addInvoice,
      updateInvoice,
      recordPayment,
      addFollowUp,
      toggleExecutionTask,
      addExtraService,
      setExtraServiceStatus,
    ],
  );

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>;
}

export function useDemoStore() {
  const context = useContext(DemoStoreContext);
  if (!context) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return context;
}

export function DemoHydrationBoundary({ children, className }: { children: ReactNode; className?: string }) {
  const { hydrated } = useDemoStore();
  return <div className={cn(!hydrated && "opacity-0", "transition-opacity duration-state-change", className)}>{children}</div>;
}

export type { ExecutionTask };
