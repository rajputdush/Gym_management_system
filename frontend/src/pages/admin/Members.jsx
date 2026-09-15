import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Edit3 } from "lucide-react";
import {
  getAllMembers,
  createMember,
  updateMember,
  getAllPlans,
  getAllTrainers,
  getAllAttendance,
  getAllPayments,
} from "../../api/endpoints";
import {
  PageHeader,
  Button,
  Card,
  Badge,
  Modal,
  Field,
  Input,
  Select,
  Alert,
  Spinner,
  EmptyState,
  StatCard,
} from "../../components/ui";

const GENDERS = ["Male", "Female", "Other", "Prefer Not to Say"];

export default function Members() {
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [trainerFilter, setTrainerFilter] = useState("all");

  // Modals
  const [modal, setModal] = useState(null); // { mode: "create" | "edit", member? }
  const [viewMember, setViewMember] = useState(null); // Member object to inspect

  const load = () => {
    setLoading(true);
    Promise.all([
      getAllMembers(),
      getAllPlans().catch(() => []),
      getAllTrainers().catch(() => []),
      getAllAttendance().catch(() => []),
      getAllPayments().catch(() => []),
    ])
      .then(([m, p, t, att, pay]) => {
        setMembers(Array.isArray(m) ? m : []);
        setPlans(Array.isArray(p) ? p : []);
        setTrainers(Array.isArray(t) ? t : []);
        setAttendance(Array.isArray(att) ? att : []);
        setPayments(Array.isArray(pay) ? pay : []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  // Compute attendance summary per user ID
  const attendanceStatsMap = useMemo(() => {
    const map = {};
    attendance.forEach((rec) => {
      const uId = rec.userId?._id;
      if (!uId) return;
      if (!map[uId]) map[uId] = { total: 0, present: 0, absent: 0 };
      map[uId].total += 1;
      if (rec.status === "present") map[uId].present += 1;
      if (rec.status === "absent") map[uId].absent += 1;
    });
    return map;
  }, [attendance]);

  // Compute total revenue generated per member doc ID
  const memberRevenueMap = useMemo(() => {
    const map = {};
    payments.forEach((p) => {
      const mId = p.memberId?._id;
      if (!mId || p.status === "pending") return;
      const amt = p.amount || p.planId?.price || 0;
      map[mId] = (map[mId] || 0) + amt;
    });
    return map;
  }, [payments]);

  // Filtered members list
  const filtered = useMemo(() => {
    return members.filter((m) => {
      // 1. Search filter
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const nameMatch = m.userId?.name?.toLowerCase().includes(q);
        const emailMatch = m.userId?.email?.toLowerCase().includes(q);
        const phoneMatch = m.phone?.includes(q);
        const barcodeMatch = m.barcode?.toLowerCase().includes(q);
        if (!nameMatch && !emailMatch && !phoneMatch && !barcodeMatch) return false;
      }
      // 2. Status filter
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      // 3. Plan filter
      if (planFilter !== "all" && m.planId?._id !== planFilter) return false;
      // 4. Trainer filter
      if (trainerFilter === "unassigned") {
        if (m.assignedTrainer && m.assignedTrainer.length > 0) return false;
      } else if (trainerFilter !== "all") {
        const hasTrainer = m.assignedTrainer?.some((t) => t._id === trainerFilter);
        if (!hasTrainer) return false;
      }
      return true;
    });
  }, [members, query, statusFilter, planFilter, trainerFilter]);

  // Calculate Member KPIs
  const activeMembersCount = useMemo(() => {
    return members.filter((m) => m.status === "active").length;
  }, [members]);

  const expiredMembersCount = useMemo(() => {
    return members.filter((m) => m.status === "expired").length;
  }, [members]);

  const inactiveMembersCount = useMemo(() => {
    return members.filter((m) => m.status === "inactive" || m.status === "cancelled").length;
  }, [members]);

  const totalRevenueCollected = useMemo(() => {
    return payments
      .filter((p) => p.status !== "pending")
      .reduce((sum, p) => sum + (p.amount || p.planId?.price || 0), 0);
  }, [payments]);

  return (
    <div>
      <PageHeader
        eyebrow="Roster"
        title="Members"
        action={
          <Button onClick={() => setModal({ mode: "create" })}>
            <Plus size={16} /> Add member
          </Button>
        }
      />

      {/* KPI Summary Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Members" value={members.length} tone="primary" />
        <StatCard
          label="Active Members"
          value={activeMembersCount}
          sub={`${expiredMembersCount} expired member(s)`}
        />
        <StatCard
          label="Total Revenue"
          value={`₹${totalRevenueCollected.toLocaleString()}`}
          sub={`${payments.filter((p) => p.status !== "pending").length} payment(s) recorded`}
        />
        <StatCard
          label="Inactive / Cancelled"
          value={inactiveMembersCount}
          sub={`${members.filter((m) => m.status === "frozen").length} frozen (paused)`}
        />
      </div>

      {/* Filter Control Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 bg-paper p-3 rounded border border-line">
        {/* Search Input */}
        <div className="relative w-full max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, phone…"
            className="h-9 w-full rounded border border-line bg-white pl-8 pr-3 text-[13px] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 !w-auto text-[13px]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="expired">Expired</option>
          </Select>

          {/* Plan Filter */}
          <Select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="h-9 !w-auto text-[13px]"
          >
            <option value="all">All Plans</option>
            {plans.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </Select>

          {/* Trainer Filter */}
          <Select
            value={trainerFilter}
            onChange={(e) => setTrainerFilter(e.target.value)}
            className="h-9 !w-auto text-[13px]"
          >
            <option value="all">All Trainers</option>
            <option value="unassigned">Unassigned</option>
            {trainers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.userId?.name}
              </option>
            ))}
          </Select>
        </div>

        <p className="text-[13px] text-ink-faint">
          Showing {filtered.length} of {members.length} members
        </p>
      </div>

      {/* Members Data Table */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
            <Spinner /> Loading member roster…
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No members found"
            body="Try adjusting your search filters or add a new member."
            action={<Button onClick={() => setModal({ mode: "create" })}>Add member</Button>}
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                <th className="px-5 py-3 font-medium">Member</th>
                <th className="px-5 py-3 font-medium">Barcode / RFID</th>
                <th className="px-5 py-3 font-medium">Phone</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Assigned Trainer(s)</th>
                <th className="px-5 py-3 font-medium">Attendance</th>
                <th className="px-5 py-3 font-medium">Revenue Paid</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => {
                const attStats = attendanceStatsMap[m.userId?._id] || { present: 0, total: 0 };
                const revPaid = memberRevenueMap[m._id] || 0;

                return (
                  <tr key={m._id} className="border-b border-line last:border-0 hover:bg-black/[0.015]">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setViewMember(m)}
                        className="font-medium text-ink hover:text-primary-600 text-left"
                      >
                        {m.userId?.name || "—"}
                      </button>
                      <p className="text-xs text-ink-faint">{m.userId?.email || ""}</p>
                    </td>
                    <td className="px-5 py-3">
                      {m.barcode ? (
                        <span className="font-mono text-xs font-semibold bg-iron-100 text-iron-800 border border-line px-2 py-0.5 rounded inline-flex items-center gap-1">
                          🏷️ {m.barcode}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-faint italic">No Card #</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-ink-soft">{m.phone || "—"}</td>
                    <td className="px-5 py-3 text-ink-soft">
                      {m.planId?.name ? `${m.planId.name} (₹${m.planId.price})` : "Unassigned"}
                    </td>
                    <td className="px-5 py-3 text-ink-soft">
                      {m.assignedTrainer?.length
                        ? m.assignedTrainer.map((t) => t.userId?.name).filter(Boolean).join(", ")
                        : "Unassigned"}
                    </td>
                    <td className="px-5 py-3 text-ink-soft">
                      <span className="font-semibold text-ink">{attStats.present}</span> days present
                    </td>
                    <td className="px-5 py-3 font-semibold text-ink">₹{revPaid.toLocaleString()}</td>
                    <td className="px-5 py-3">
                      <Badge tone={m.status === "active" ? "success" : m.status === "inactive" ? "danger" : "neutral"}>{m.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => setViewMember(m)}
                        className="text-[13px] font-medium text-steel-600 hover:text-steel-800"
                        title="View Detailed Analytics"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", member: m })}
                        className="text-[13px] font-medium text-primary-600 hover:text-primary-700"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {/* Member Inspection Modal */}
      {viewMember && (
        <MemberDetailModal
          member={viewMember}
          attStats={attendanceStatsMap[viewMember.userId?._id] || { present: 0, total: 0, absent: 0 }}
          revPaid={memberRevenueMap[viewMember._id] || 0}
          onClose={() => setViewMember(null)}
          onEdit={() => {
            const m = viewMember;
            setViewMember(null);
            setModal({ mode: "edit", member: m });
          }}
        />
      )}

      {/* Edit / Create Member Modal */}
      {modal && (
        <MemberModal
          mode={modal.mode}
          member={modal.member}
          plans={plans}
          trainers={trainers}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function MemberDetailModal({ member, attStats, revPaid, onClose, onEdit }) {
  const name = member.userId?.name || "Member Details";
  const email = member.userId?.email || "";
  const trainers = member.assignedTrainer || [];

  return (
    <Modal open onClose={onClose} title={`Member Profile — ${name}`} width="max-w-xl">
      <div className="space-y-5">
        {/* Header Summary */}
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">{name}</h3>
            <p className="text-xs text-ink-faint">{email}</p>
          </div>
          <Badge tone={member.status === "active" ? "success" : "neutral"}>{member.status}</Badge>
        </div>

        {/* Analytics Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded border border-line bg-paper p-3 text-center">
            <p className="text-[11px] font-medium uppercase text-ink-faint">Total Days Present</p>
            <p className="mt-1 font-display text-2xl font-semibold text-success-600">{attStats.present}</p>
          </div>
          <div className="rounded border border-line bg-paper p-3 text-center">
            <p className="text-[11px] font-medium uppercase text-ink-faint">Total Revenue Paid</p>
            <p className="mt-1 font-display text-2xl font-semibold text-primary-600">₹{revPaid.toLocaleString()}</p>
          </div>
          <div className="rounded border border-line bg-paper p-3 text-center col-span-2 sm:col-span-1">
            <p className="text-[11px] font-medium uppercase text-ink-faint">Assigned Trainers</p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink">{trainers.length}</p>
          </div>
        </div>

        {/* Detailed Rows */}
        <div className="space-y-2 rounded border border-line bg-white p-4 text-[13px]">
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Phone Number:</span>
            <span className="font-medium text-ink">{member.phone || "—"}</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Barcode / RFID Tag:</span>
            <span className="font-mono text-ink">{member.barcode || "Not Assigned"}</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Gender:</span>
            <span className="font-medium text-ink">{member.gender || "—"}</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Current Membership Plan:</span>
            <span className="font-medium text-ink">
              {member.planId?.name ? `${member.planId.name} (₹${member.planId.price} / ${member.planId.duration}d)` : "None"}
            </span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Emergency Contact:</span>
            <span className="font-medium text-ink">
              {member.emergencyContact?.name
                ? `${member.emergencyContact.name} (${member.emergencyContact.phone || "N/A"}) — ${member.emergencyContact.relationship || "Contact"}`
                : "None listed"}
            </span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Medical / Clearance Notes:</span>
            <span className="font-medium text-ink max-w-xs text-right">{member.medicalNotes || "None"}</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Member Join Date:</span>
            <span className="font-medium text-ink">
              {member.joinDate ? new Date(member.joinDate).toLocaleDateString() : "—"}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-ink-soft">Membership Expiry Date:</span>
            <span className="font-medium text-ink">
              {member.expiryDate ? new Date(member.expiryDate).toLocaleDateString() : "—"}
            </span>
          </div>
        </div>

        {/* Assigned Trainers Section */}
        <div>
          <h4 className="mb-2 font-display text-sm font-semibold uppercase text-ink">
            Assigned Personal Trainers ({trainers.length})
          </h4>
          {trainers.length === 0 ? (
            <p className="text-xs text-ink-faint italic">No trainers assigned to this member.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {trainers.map((t) => (
                <div key={t._id} className="rounded border border-line bg-paper px-3 py-1.5 text-xs">
                  <p className="font-medium text-ink">{t.userId?.name || "Trainer"}</p>
                  <p className="text-[10px] text-ink-faint">{t.userId?.email}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Action Buttons */}
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button onClick={onEdit}>
            <Edit3 size={15} /> Edit Member Details
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function MemberModal({ mode, member, plans, trainers, onClose, onSaved }) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState(
    isEdit
      ? {
          name: member.userId?.name || "",
          email: member.userId?.email || "",
          password: "",
          phone: member.phone || "",
          planId: member.planId?._id || "",
          status: member.status || "active",
          barcode: member.barcode || "",
          medicalNotes: member.medicalNotes || "",
          emergencyContactName: member.emergencyContact?.name || "",
          emergencyContactPhone: member.emergencyContact?.phone || "",
          emergencyContactRel: member.emergencyContact?.relationship || "",
          assignedTrainer: member.assignedTrainer?.map((t) => t._id) || [],
        }
      : {
          name: "",
          email: "",
          password: "",
          phone: "",
          gender: "Male",
          planId: "",
          barcode: "",
          medicalNotes: "",
          emergencyContactName: "",
          emergencyContactPhone: "",
          emergencyContactRel: "",
          assignedTrainer: [],
        }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggleTrainer = (id) => {
    setForm((f) => ({
      ...f,
      assignedTrainer: f.assignedTrainer.includes(id)
        ? f.assignedTrainer.filter((x) => x !== id)
        : [...f.assignedTrainer, id],
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        emergencyContact: {
          name: form.emergencyContactName,
          phone: form.emergencyContactPhone,
          relationship: form.emergencyContactRel,
        },
      };
      if (isEdit) {
        await updateMember(member.userId?._id, payload);
      } else {
        await createMember(payload);
      }
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Couldn't save this member.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={isEdit ? "Edit member profile" : "Add member"} width="max-w-xl">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Full name">
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label={isEdit ? "New password (optional)" : "Password"}>
            <Input
              type="password"
              required={!isEdit}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={isEdit ? "Leave blank to keep current" : ""}
            />
          </Field>
          <Field label="Phone">
            <Input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="10-digit number"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {!isEdit && (
            <Field label="Gender">
              <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                {GENDERS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Plan">
            <Select
              required={!isEdit}
              value={form.planId}
              onChange={(e) => setForm({ ...form, planId: e.target.value })}
            >
              <option value="">Select a plan</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} · ₹{p.price} / {p.duration}d
                </option>
              ))}
            </Select>
          </Field>
          {isEdit && (
            <Field label="Membership / Account Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="expired">Expired</option>
                <option value="frozen">Frozen (Paused)</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </Field>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Barcode / RFID Card #">
            <Input
              placeholder="e.g. GYM-994821"
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
            />
          </Field>
          <Field label="Medical / Health Clearance Notes">
            <Input
              placeholder="e.g. Asthma, Knee surgery"
              value={form.medicalNotes}
              onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
            />
          </Field>
        </div>

        {/* Emergency Contact Group */}
        <div className="rounded border border-line bg-paper p-3 space-y-3">
          <p className="text-xs font-semibold uppercase text-ink-soft">Emergency Contact</p>
          <div className="grid grid-cols-3 gap-2">
            <Input
              placeholder="Contact Name"
              value={form.emergencyContactName}
              onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
            />
            <Input
              placeholder="Contact Phone"
              value={form.emergencyContactPhone}
              onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
            />
            <Input
              placeholder="Relationship (Spouse, Parent)"
              value={form.emergencyContactRel}
              onChange={(e) => setForm({ ...form, emergencyContactRel: e.target.value })}
            />
          </div>
        </div>

        <Field label="Assigned trainer(s)">
          {trainers.length === 0 ? (
            <p className="text-[13px] text-ink-faint">No trainers on staff yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {trainers.map((t) => {
                const active = form.assignedTrainer.includes(t._id);
                return (
                  <button
                    type="button"
                    key={t._id}
                    onClick={() => toggleTrainer(t._id)}
                    className={`rounded border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      active
                        ? "border-primary-600 bg-primary-50 text-primary-700"
                        : "border-line text-ink-soft hover:border-ink-faint"
                    }`}
                  >
                    {t.userId?.name}
                  </button>
                );
              })}
            </div>
          )}
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} {isEdit ? "Save changes" : "Add member"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

