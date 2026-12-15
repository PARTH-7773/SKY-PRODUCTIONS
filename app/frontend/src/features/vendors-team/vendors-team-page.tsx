"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { useDemoStore } from "@/providers/demo-store";
import {
  formResolver,
  teamMemberSchema,
  vendorSchema,
  type TeamMemberFormValues,
  type VendorFormValues,
} from "@/lib/validation";
import { formatINR } from "@/lib/currency";
import type { TeamMember, Vendor } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { FormField } from "@/components/shared/form-field";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const vendorDefaults: VendorFormValues = {
  name: "",
  contactPerson: "",
  phone: "",
  email: "",
  category: "",
  rateDescription: "",
  outstandingPayable: 0,
  gstin: "",
  address: "",
};

const memberDefaults: TeamMemberFormValues = {
  name: "",
  phone: "",
  email: "",
  role: "",
  skill: "",
  dailyRate: 0,
  availability: "Available",
  assignedTournament: "",
};

export function VendorsTeamPage() {
  const { data, addVendor, updateVendor, addTeamMember, updateTeamMember } = useDemoStore();
  const [vendorSearch, setVendorSearch] = useState("");
  const [teamSearch, setTeamSearch] = useState("");
  const [vendorOpen, setVendorOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);

  const vendorForm = useForm<VendorFormValues>({
    resolver: formResolver(vendorSchema),
    defaultValues: vendorDefaults,
  });
  const memberForm = useForm<TeamMemberFormValues>({
    resolver: formResolver(teamMemberSchema),
    defaultValues: memberDefaults,
  });

  const vendors = useMemo(() => {
    const query = vendorSearch.trim().toLowerCase();
    if (!query) return data.vendors;
    return data.vendors.filter((vendor) =>
      `${vendor.name} ${vendor.contactPerson} ${vendor.phone} ${vendor.email} ${vendor.category}`
        .toLowerCase()
        .includes(query),
    );
  }, [data.vendors, vendorSearch]);

  const team = useMemo(() => {
    const query = teamSearch.trim().toLowerCase();
    if (!query) return data.team;
    return data.team.filter((member) =>
      `${member.name} ${member.role} ${member.skill} ${member.phone} ${member.assignedTournament ?? ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [data.team, teamSearch]);

  const openVendor = (vendor?: Vendor) => {
    setEditingVendor(vendor ?? null);
    vendorForm.reset(
      vendor
        ? {
            name: vendor.name,
            contactPerson: vendor.contactPerson,
            phone: vendor.phone,
            email: vendor.email,
            category: vendor.category,
            rateDescription: vendor.rateDescription,
            outstandingPayable: vendor.outstandingPayable,
            gstin: vendor.gstin,
            address: vendor.address,
          }
        : vendorDefaults,
    );
    setVendorOpen(true);
  };

  const openMember = (member?: TeamMember) => {
    setEditingMember(member ?? null);
    memberForm.reset(
      member
        ? {
            name: member.name,
            phone: member.phone,
            email: member.email,
            role: member.role,
            skill: member.skill,
            dailyRate: member.dailyRate,
            availability: member.availability,
            assignedTournament: member.assignedTournament ?? "",
          }
        : memberDefaults,
    );
    setMemberOpen(true);
  };

  const submitVendor = (values: VendorFormValues) => {
    if (editingVendor) {
      updateVendor(editingVendor.id, values);
      toast.success("Vendor updated", { description: values.name });
    } else {
      addVendor(values);
      toast.success("Vendor added", { description: values.name });
    }
    setVendorOpen(false);
  };

  const submitMember = (values: TeamMemberFormValues) => {
    const payload = { ...values, assignedTournament: values.assignedTournament?.trim() || null };
    if (editingMember) {
      updateTeamMember(editingMember.id, payload);
      toast.success("Team member updated", { description: values.name });
    } else {
      addTeamMember(payload);
      toast.success("Team member added", { description: `${values.name} — ${values.role}` });
    }
    setMemberOpen(false);
  };

  const totalPayable = data.vendors.reduce((total, vendor) => total + vendor.outstandingPayable, 0);
  const availableCrew = data.team.filter((member) => member.availability === "Available" || member.availability === "On Site").length;
  const assignedCrew = data.team.filter((member) => member.availability === "Assigned" || member.availability === "On Site").length;

  return (
    <>
      <PageHeader
        title="Vendors & Technical Team"
        description="Manage external production partners and the in-house crew that delivers every broadcast."
        actions={
          <>
            <Button variant="secondary" onClick={() => openVendor()}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Add Vendor
            </Button>
            <Button onClick={() => openMember()}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Add Team Member
            </Button>
          </>
        }
      />

      <section aria-label="Resource summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active Vendors" value={data.vendors.length} icon={Users} />
        <StatCard label="Vendor Payables" value={formatINR(totalPayable)} tone="warning" icon={Wallet} />
        <StatCard label="Crew Members" value={data.team.length} icon={Users} />
        <StatCard label="Available / On Site" value={`${availableCrew} of ${data.team.length}`} hint={`${assignedCrew} currently engaged`} tone="accent" />
      </section>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Rental & Service Vendors</CardTitle>
            <p className="mt-0.5 text-body-sm text-on-surface-subtle">External LED, camera rental, logistics, and catering partners</p>
          </div>
          <SearchInput
            value={vendorSearch}
            onChange={setVendorSearch}
            placeholder="Filter vendors..."
            className="w-full sm:w-60"
            label="Filter vendors"
          />
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Vendor Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Rental Rate</TableHead>
              <TableHead className="text-right">Outstanding Payable</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-body-sm text-on-surface-subtle">
                  No vendors match “{vendorSearch}”.
                </TableCell>
              </TableRow>
            ) : (
              vendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell>
                    <p className="font-title text-title-sm text-on-surface">{vendor.name}</p>
                    <p className="text-body-sm text-on-surface-subtle">{vendor.email}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-body-sm text-on-surface">{vendor.contactPerson}</p>
                    <p className="text-body-sm tabular-nums text-on-surface-subtle">{vendor.phone}</p>
                  </TableCell>
                  <TableCell className="text-body-sm text-on-surface">{vendor.category}</TableCell>
                  <TableCell className="whitespace-nowrap text-right text-body-sm tabular-nums text-on-surface-muted">
                    {vendor.rateDescription}
                  </TableCell>
                  <TableCell
                    className={`text-right font-title text-title-sm tabular-nums ${
                      vendor.outstandingPayable > 0 ? "text-danger" : "text-success"
                    }`}
                  >
                    {formatINR(vendor.outstandingPayable)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="link" size="sm" className="h-auto px-0" onClick={() => openVendor(vendor)}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Broadcast Crew, Operators & Umpires</CardTitle>
            <p className="mt-0.5 text-body-sm text-on-surface-subtle">Daily rates, availability, and current tournament assignments</p>
          </div>
          <SearchInput
            value={teamSearch}
            onChange={setTeamSearch}
            placeholder="Filter team members..."
            className="w-full sm:w-60"
            label="Filter team members"
          />
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Employee / Crew</TableHead>
              <TableHead>Role & Skill</TableHead>
              <TableHead className="text-right">Daily Rate</TableHead>
              <TableHead>Availability</TableHead>
              <TableHead>Assigned Tournament</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {team.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-body-sm text-on-surface-subtle">
                  No team members match “{teamSearch}”.
                </TableCell>
              </TableRow>
            ) : (
              team.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <p className="font-title text-title-sm text-on-surface">{member.name}</p>
                    <p className="text-body-sm tabular-nums text-on-surface-subtle">{member.phone}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-body-sm text-on-surface">{member.role}</p>
                    <p className="text-body-sm text-on-surface-subtle">{member.skill}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-title text-title-sm tabular-nums">
                    {formatINR(member.dailyRate)}
                    <span className="block text-body-sm font-normal text-on-surface-subtle">/ day</span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={member.availability} />
                  </TableCell>
                  <TableCell className="max-w-[240px] text-body-sm text-on-surface-muted">
                    {member.assignedTournament ?? <span className="text-on-surface-subtle">Unassigned</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="link" size="sm" className="h-auto px-0" onClick={() => openMember(member)}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Drawer
        open={vendorOpen}
        onOpenChange={setVendorOpen}
        title={editingVendor ? "Edit Vendor" : "Add Vendor"}
        description="Rental, logistics, catering and technical service partners."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setVendorOpen(false)}>
              Cancel
            </Button>
            <Button onClick={vendorForm.handleSubmit(submitVendor)}>{editingVendor ? "Save Changes" : "Add Vendor"}</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={vendorForm.handleSubmit(submitVendor)} noValidate>
          <FormField label="Vendor Name" htmlFor="vendor-name" error={vendorForm.formState.errors.name?.message} required>
            <Input id="vendor-name" placeholder="e.g. Apex LED & Visuals" invalid={!!vendorForm.formState.errors.name} {...vendorForm.register("name")} />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Contact Person" htmlFor="vendor-contact" error={vendorForm.formState.errors.contactPerson?.message} required>
              <Input id="vendor-contact" placeholder="Full name" invalid={!!vendorForm.formState.errors.contactPerson} {...vendorForm.register("contactPerson")} />
            </FormField>
            <FormField label="Phone" htmlFor="vendor-phone" error={vendorForm.formState.errors.phone?.message} required>
              <Input id="vendor-phone" type="tel" placeholder="+91 98250 44120" invalid={!!vendorForm.formState.errors.phone} {...vendorForm.register("phone")} />
            </FormField>
          </div>
          <FormField label="Email" htmlFor="vendor-email" error={vendorForm.formState.errors.email?.message} required>
            <Input id="vendor-email" type="email" placeholder="vendor@company.in" invalid={!!vendorForm.formState.errors.email} {...vendorForm.register("email")} />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Category" htmlFor="vendor-category" error={vendorForm.formState.errors.category?.message} required>
              <Input id="vendor-category" placeholder="LED Screens & Truss" invalid={!!vendorForm.formState.errors.category} {...vendorForm.register("category")} />
            </FormField>
            <FormField label="Rate Description" htmlFor="vendor-rate" error={vendorForm.formState.errors.rateDescription?.message} required>
              <Input id="vendor-rate" placeholder="₹11,000 / day" invalid={!!vendorForm.formState.errors.rateDescription} {...vendorForm.register("rateDescription")} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Outstanding Payable (₹)" htmlFor="vendor-payable" error={vendorForm.formState.errors.outstandingPayable?.message}>
              <Input id="vendor-payable" type="number" min={0} step={500} {...vendorForm.register("outstandingPayable")} />
            </FormField>
            <FormField label="GSTIN" htmlFor="vendor-gstin" error={vendorForm.formState.errors.gstin?.message} optional>
              <Input id="vendor-gstin" placeholder="24AABCA1234F1Z5" {...vendorForm.register("gstin")} />
            </FormField>
          </div>
          <FormField label="Address" htmlFor="vendor-address" error={vendorForm.formState.errors.address?.message} optional>
            <Textarea id="vendor-address" placeholder="Street, area, city, PIN" {...vendorForm.register("address")} />
          </FormField>
        </form>
      </Drawer>

      <Drawer
        open={memberOpen}
        onOpenChange={setMemberOpen}
        title={editingMember ? "Edit Team Member" : "Add Team Member"}
        description="Crew, operators, scorers and certified officials."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setMemberOpen(false)}>
              Cancel
            </Button>
            <Button onClick={memberForm.handleSubmit(submitMember)}>{editingMember ? "Save Changes" : "Add Team Member"}</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={memberForm.handleSubmit(submitMember)} noValidate>
          <FormField label="Full Name" htmlFor="member-name" error={memberForm.formState.errors.name?.message} required>
            <Input id="member-name" placeholder="e.g. Arjun Mehta" invalid={!!memberForm.formState.errors.name} {...memberForm.register("name")} />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Phone" htmlFor="member-phone" error={memberForm.formState.errors.phone?.message} required>
              <Input id="member-phone" type="tel" placeholder="+91 98255 88101" invalid={!!memberForm.formState.errors.phone} {...memberForm.register("phone")} />
            </FormField>
            <FormField label="Email" htmlFor="member-email" error={memberForm.formState.errors.email?.message} required>
              <Input id="member-email" type="email" placeholder="name@skyproductions.in" invalid={!!memberForm.formState.errors.email} {...memberForm.register("email")} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Role" htmlFor="member-role" error={memberForm.formState.errors.role?.message} required>
              <Input id="member-role" placeholder="Lead Broadcast Director" invalid={!!memberForm.formState.errors.role} {...memberForm.register("role")} />
            </FormField>
            <FormField label="Daily Rate (₹)" htmlFor="member-rate" error={memberForm.formState.errors.dailyRate?.message} required>
              <Input id="member-rate" type="number" min={0} step={100} {...memberForm.register("dailyRate")} />
            </FormField>
          </div>
          <FormField label="Skill / Specialisation" htmlFor="member-skill" error={memberForm.formState.errors.skill?.message} required>
            <Input id="member-skill" placeholder="Live switching • Multi-camera direction" invalid={!!memberForm.formState.errors.skill} {...memberForm.register("skill")} />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Availability" htmlFor="member-availability" error={memberForm.formState.errors.availability?.message} required>
              <Select id="member-availability" {...memberForm.register("availability")}>
                <option>Available</option>
                <option>On Site</option>
                <option>Assigned</option>
                <option>Leave</option>
              </Select>
            </FormField>
            <FormField label="Assigned Tournament" htmlFor="member-tournament" error={memberForm.formState.errors.assignedTournament?.message} optional>
              <Select id="member-tournament" {...memberForm.register("assignedTournament")}>
                <option value="">Unassigned</option>
                {data.tournaments.map((tournament) => (
                  <option key={tournament.id} value={tournament.name}>
                    {tournament.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
        </form>
      </Drawer>
    </>
  );
}
