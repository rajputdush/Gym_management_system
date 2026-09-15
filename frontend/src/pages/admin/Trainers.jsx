import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Edit3, DollarSign, CreditCard } from "lucide-react";
import {
  getAllTrainers,
  createTrainer,
  updateTrainer,
  payTrainerSalary,
  getAllMembers,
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

const SPECS = ["chest", "shoulder", "back", "legs"];
const GENDERS = ["male", "female", "prefer not to say"];

export default function Trainers() {
  const [trainers, setTrainers] = useState([]);
  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [specFilter, setSpecFilter] = useState("all");
  const [memberFilter, setMemberFilter] = useState("all");

  // Modals
  const [modal, setModal] = useState(null); // { mode: "create" | "edit", trainer? }
  const [viewTrainer, setViewTrainer] = useState(null); // Trainer object to inspect
  const [payModal, setPayModal] = useState(null); // { trainer }

  const load = () => {
    setLoading(true);
    Promise.all([
      getAllTrainers(),
      getAllMembers().catch(() => []),
      getAllAttendance().catch(() => []),
      getAllPayments().catch(() => []),
    ])
      .then(([t, m, att, pay]) => {
        setTrainers(Array.isArray(t) ? t : []);
        setMembers(Array.isArray(m) ? m : []);
        setAttendance(Array.isArray(att) ? att : []);
        setPayments(Array.isArray(pay) ? pay : []);
      })
      .catch(() =>
        setLoadError("Couldn't load staff — make sure backend endpoints are wired up.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  // Compute attendance count per trainer user ID
  const attendanceStatsMap = useMemo(() => {
    const map = {};
    attendance.forEach((rec) => {
      const uId = rec.userId?._id;
      if (!uId) return;
      if (!map[uId]) map[uId] = { total: 0, present: 0 };
      map[uId].total += 1;
      if (rec.status === "present") map[uId].present += 1;
    });
    return map;
  }, [attendance]);

  // Compute total revenue generated per trainer based on assigned members
  const trainerRevenueMap = useMemo(() => {
    const map = {};
    trainers.forEach((t) => {
      const assignedMemberDocIds = new Set((t.assignedMembers || []).map((m) => m._id || m));
      const rev = payments
        .filter((p) => p.status !== "pending" && assignedMemberDocIds.has(p.memberId?._id))
        .reduce((sum, p) => sum + (p.amount || p.planId?.price || 0), 0);
      map[t._id] = rev;
    });
    return map;
  }, [trainers, payments]);

  // Filtered trainers list
  const filtered = useMemo(() => {
    return trainers.filter((t) => {
      // 1. Search filter
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const nameMatch = t.userId?.name?.toLowerCase().includes(q);
        const emailMatch = t.userId?.email?.toLowerCase().includes(q);
        const phoneMatch = t.phone?.includes(q);
        const barcodeMatch = t.barcode?.toLowerCase().includes(q);
        if (!nameMatch && !emailMatch && !phoneMatch && !barcodeMatch) return false;
      }
      // 2. Status filter
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      // 3. Specialization filter
      if (specFilter !== "all") {
        const hasSpec = t.specialization?.includes(specFilter);
        if (!hasSpec) return false;
      }
      // 4. Member filter
      if (memberFilter !== "all") {
        const hasMember = t.assignedMembers?.some((m) => (m._id || m) === memberFilter);
        if (!hasMember) return false;
      }
      return true;
    });
  }, [trainers, query, statusFilter, specFilter, memberFilter]);

  // Calculate Salary KPIs
  const totalSalariesDue = useMemo(() => {
    return trainers
      .filter((t) => t.salaryStatus === "due")
      .reduce((sum, t) => sum + (t.salary || 35000), 0);
  }, [trainers]);

  const totalSalariesPaid = useMemo(() => {
    return trainers
      .filter((t) => t.salaryStatus === "paid")
      .reduce((sum, t) => sum + (t.salary || 35000), 0);
  }, [trainers]);

  return (
    <div>
      <PageHeader
        eyebrow="Staff & Payroll"
        title="Trainers"
        action={
          <Button onClick={() => setModal({ mode: "create" })}>
            <Plus size={16} /> Add trainer
          </Button>
        }
      />

      {loadError && <Alert>{loadError}</Alert>}

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Staff" value={trainers.length} tone="primary" />
        <StatCard
          label="Active Trainers"
          value={trainers.filter((t) => t.status === "active").length}
        />
        <StatCard
          label="Salaries Due"
          value={`₹${totalSalariesDue.toLocaleString()}`}
          sub={`${trainers.filter((t) => t.salaryStatus === "due").length} trainer(s) pending`}
        />
        <StatCard
          label="Salaries Disbursed"
          value={`₹${totalSalariesPaid.toLocaleString()}`}
          sub={`${trainers.filter((t) => t.salaryStatus === "paid").length} trainer(s) paid`}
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
          </Select>

          {/* Specialization Filter */}
          <Select
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            className="h-9 !w-auto text-[13px]"
          >
            <option value="all">All Specializations</option>
            {SPECS.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s}
              </option>
            ))}
          </Select>

          {/* Member Filter */}
          <Select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="h-9 !w-auto text-[13px]"
          >
            <option value="all">All Members</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                Assigned: {m.userId?.name || "Member"}
              </option>
            ))}
          </Select>
        </div>

        <p className="text-[13px] text-ink-faint">
          Showing {filtered.length} of {trainers.length} trainers
        </p>
      </div>

      {/* Trainers Data Table */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
            <Spinner /> Loading staff roster…
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No trainers found"
            body="Try adjusting your search filters or add a new trainer."
            action={<Button onClick={() => setModal({ mode: "create" })}>Add trainer</Button>}
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                <th className="px-5 py-3 font-medium">Trainer</th>
                <th className="px-5 py-3 font-medium">Barcode / RFID</th>
                <th className="px-5 py-3 font-medium">Specialization</th>
                <th className="px-5 py-3 font-medium">Experience</th>
                <th className="px-5 py-3 font-medium">Assigned Members</th>
                <th className="px-5 py-3 font-medium">Monthly Salary</th>
                <th className="px-5 py-3 font-medium">Salary Status</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const assignedCount = t.assignedMembers?.length || 0;
                const memberNames = (t.assignedMembers || [])
                  .map((m) => m.userId?.name)
                  .filter(Boolean)
                  .join(", ");
                const revGen = trainerRevenueMap[t._id] || 0;
                const attStats = attendanceStatsMap[t.userId?._id] || { present: 0 };
                const isPaid = t.salaryStatus === "paid";

                return (
                  <tr key={t._id} className="border-b border-line last:border-0 hover:bg-black/[0.015]">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setViewTrainer(t)}
                        className="font-medium text-ink hover:text-primary-600 text-left"
                      >
                        {t.userId?.name || "—"}
                      </button>
                      <p className="text-xs text-ink-faint">{t.userId?.email || ""}</p>
                    </td>
                    <td className="px-5 py-3">
                      {t.barcode ? (
                        <span className="font-mono text-xs font-semibold bg-iron-100 text-iron-800 border border-line px-2 py-0.5 rounded inline-flex items-center gap-1">
                          🏷️ {t.barcode}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-faint italic">No Card #</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-ink-soft capitalize">
                      {t.specialization?.join(", ") || "—"}
                    </td>
                    <td className="px-5 py-3 text-ink-soft">{t.experience ?? 0} yrs</td>
                    <td className="px-5 py-3 text-ink-soft" title={memberNames}>
                      <span className="font-semibold text-ink">{assignedCount}</span> members
                    </td>
                    <td className="px-5 py-3 font-semibold text-ink">
                      ₹{(t.salary || 35000).toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={isPaid ? "success" : "danger"}>
                        {isPaid ? "Paid" : "Due"}
                      </Badge>
                      {t.lastSalaryDate && (
                        <p className="text-[10px] text-ink-faint mt-0.5">
                          {new Date(t.lastSalaryDate).toLocaleDateString()}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={t.status === "active" ? "success" : "neutral"}>{t.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setViewTrainer(t)}
                        className="text-[13px] font-medium text-steel-600 hover:text-steel-800"
                        title="View Trainer Analytics"
                      >
                        Inspect
                      </button>
                      {!isPaid && (
                        <button
                          type="button"
                          onClick={() => setPayModal({ trainer: t })}
                          className="text-[13px] font-medium text-success-600 hover:text-success-700"
                        >
                          Pay Salary
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setModal({ mode: "edit", trainer: t })}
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

      {/* Pay Salary Modal */}
      {payModal && (
        <PaySalaryModal
          trainer={payModal.trainer}
          onClose={() => setPayModal(null)}
          onPaid={() => {
            setPayModal(null);
            load();
          }}
        />
      )}

      {/* Trainer Inspection Modal */}
      {viewTrainer && (
        <TrainerDetailModal
          trainer={viewTrainer}
          revGen={trainerRevenueMap[viewTrainer._id] || 0}
          attStats={attendanceStatsMap[viewTrainer.userId?._id] || { present: 0 }}
          onClose={() => setViewTrainer(null)}
          onEdit={() => {
            const tr = viewTrainer;
            setViewTrainer(null);
            setModal({ mode: "edit", trainer: tr });
          }}
          onPay={() => {
            const tr = viewTrainer;
            setViewTrainer(null);
            setPayModal({ trainer: tr });
          }}
        />
      )}

      {/* Edit / Create Trainer Modal */}
      {modal && (
        <TrainerModal
          mode={modal.mode}
          trainer={modal.trainer}
          members={members}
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

function PaySalaryModal({ trainer, onClose, onPaid }) {
  const [amount, setAmount] = useState(trainer.salary || 35000);
  const [notes, setNotes] = useState(`Monthly salary disbursement for ${trainer.userId?.name || 'Trainer'}`);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  const handlePay = async (e) => {
    e.preventDefault();
    setPaying(true);
    setError("");
    try {
      await payTrainerSalary(trainer._id, { amount, notes });
      onPaid();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to disburse salary.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Disburse Salary — ${trainer.userId?.name || 'Trainer'}`} width="max-w-md">
      <form onSubmit={handlePay} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div className="rounded border border-line bg-paper p-3 text-xs space-y-1">
          <p className="text-ink-soft"><span className="font-medium text-ink">Trainer:</span> {trainer.userId?.name}</p>
          <p className="text-ink-soft"><span className="font-medium text-ink">Email:</span> {trainer.userId?.email}</p>
          <p className="text-ink-soft"><span className="font-medium text-ink">Current Monthly Salary:</span> ₹{(trainer.salary || 35000).toLocaleString()}</p>
        </div>
        <Field label="Disbursement Amount (₹)">
          <Input
            type="number"
            required
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Notes / Transaction Reference">
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Monthly Salary Disbursed"
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={paying}>
            {paying && <Spinner />} Confirm & Disburse
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TrainerDetailModal({ trainer, revGen, attStats, onClose, onEdit, onPay }) {
  const name = trainer.userId?.name || "Trainer Details";
  const email = trainer.userId?.email || "";
  const assignedMembers = trainer.assignedMembers || [];
  const isPaid = trainer.salaryStatus === "paid";

  return (
    <Modal open onClose={onClose} title={`Trainer Profile — ${name}`} width="max-w-xl">
      <div className="space-y-5">
        {/* Header Summary */}
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">{name}</h3>
            <p className="text-xs text-ink-faint">{email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={isPaid ? "success" : "danger"}>
              Salary: {isPaid ? "Paid" : "Due"}
            </Badge>
            <Badge tone={trainer.status === "active" ? "success" : "neutral"}>{trainer.status}</Badge>
          </div>
        </div>

        {/* Analytics Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded border border-line bg-paper p-3 text-center">
            <p className="text-[11px] font-medium uppercase text-ink-faint">Assigned Members</p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink">{assignedMembers.length}</p>
          </div>
          <div className="rounded border border-line bg-paper p-3 text-center">
            <p className="text-[11px] font-medium uppercase text-ink-faint">Revenue Generated</p>
            <p className="mt-1 font-display text-2xl font-semibold text-primary-600">₹{revGen.toLocaleString()}</p>
          </div>
          <div className="rounded border border-line bg-paper p-3 text-center">
            <p className="text-[11px] font-medium uppercase text-ink-faint">Monthly Salary</p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink">₹{(trainer.salary || 35000).toLocaleString()}</p>
          </div>
          <div className="rounded border border-line bg-paper p-3 text-center">
            <p className="text-[11px] font-medium uppercase text-ink-faint">Days Checked In</p>
            <p className="mt-1 font-display text-2xl font-semibold text-success-600">{attStats.present}</p>
          </div>
        </div>

        {/* Detailed Rows */}
        <div className="space-y-2 rounded border border-line bg-white p-4 text-[13px]">
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Phone Number:</span>
            <span className="font-medium text-ink">{trainer.phone || "—"}</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Barcode / RFID Tag #:</span>
            <span className="font-mono text-ink">{trainer.barcode || "Not Assigned"}</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Gender:</span>
            <span className="font-medium text-ink capitalize">{trainer.gender || "—"}</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Experience:</span>
            <span className="font-medium text-ink">{trainer.experience ?? 0} Years</span>
          </div>
          <div className="flex justify-between border-b border-line py-1.5">
            <span className="text-ink-soft">Salary Status:</span>
            <span className="font-medium text-ink capitalize">{trainer.salaryStatus || 'due'}</span>
          </div>
          {trainer.lastSalaryDate && (
            <div className="flex justify-between border-b border-line py-1.5">
              <span className="text-ink-soft">Last Payment Date:</span>
              <span className="font-medium text-ink">{new Date(trainer.lastSalaryDate).toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between py-1.5">
            <span className="text-ink-soft">Specialization:</span>
            <span className="font-medium text-ink capitalize">
              {trainer.specialization?.join(", ") || "None"}
            </span>
          </div>
        </div>

        {/* Assigned Members List */}
        <div>
          <h4 className="mb-2 font-display text-sm font-semibold uppercase text-ink">
            Assigned Members Roster ({assignedMembers.length})
          </h4>
          {assignedMembers.length === 0 ? (
            <p className="text-xs text-ink-faint italic">No members assigned to this trainer yet.</p>
          ) : (
            <div className="max-h-40 space-y-1.5 overflow-y-auto scrollbar-thin rounded border border-line p-2">
              {assignedMembers.map((m) => (
                <div key={m._id} className="flex items-center justify-between rounded bg-paper px-3 py-2 text-xs">
                  <div>
                    <p className="font-medium text-ink">{m.userId?.name || "Member"}</p>
                    <p className="text-[10px] text-ink-faint">{m.userId?.email}</p>
                  </div>
                  <Badge tone="steel">Assigned</Badge>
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
          {!isPaid && (
            <Button variant="secondary" onClick={onPay}>
              Disburse Salary
            </Button>
          )}
          <Button onClick={onEdit}>
            <Edit3 size={15} /> Edit Trainer Details
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function TrainerModal({ mode, trainer, members, onClose, onSaved }) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState(
    isEdit
      ? {
          name: trainer.userId?.name || "",
          email: trainer.userId?.email || "",
          password: "",
          phone: trainer.phone || "",
          experience: trainer.experience || 0,
          specialization: trainer.specialization || [],
          status: trainer.status || "active",
          salary: trainer.salary || 35000,
          salaryStatus: trainer.salaryStatus || "due",
          barcode: trainer.barcode || "",
          assignedMembers: trainer.assignedMembers?.map((m) => m._id) || [],
        }
      : {
          name: "",
          email: "",
          password: "",
          phone: "",
          gender: "male",
          experience: 0,
          specialization: [],
          salary: 35000,
          salaryStatus: "due",
          barcode: "",
          assignedMembers: [],
        }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggleSpec = (s) => {
    setForm((f) => ({
      ...f,
      specialization: f.specialization.includes(s)
        ? f.specialization.filter((x) => x !== s)
        : [...f.specialization, s],
    }));
  };

  const toggleMember = (id) => {
    setForm((f) => ({
      ...f,
      assignedMembers: f.assignedMembers.includes(id)
        ? f.assignedMembers.filter((x) => x !== id)
        : [...f.assignedMembers, id],
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (isEdit) {
        await updateTrainer(trainer.userId?._id, form);
      } else {
        await createTrainer(form);
      }
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Couldn't save this trainer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={isEdit ? "Edit trainer" : "Add trainer"} width="max-w-xl">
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
                  <option key={g} className="capitalize">{g}</option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Years of experience">
            <Input
              type="number"
              min="0"
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Monthly Salary (₹)">
            <Input
              type="number"
              min="0"
              required
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: e.target.value })}
            />
          </Field>
          <Field label="Salary Status">
            <Select value={form.salaryStatus} onChange={(e) => setForm({ ...form, salaryStatus: e.target.value })}>
              <option value="due">Due</option>
              <option value="paid">Paid</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Barcode / RFID Card #">
            <Input
              placeholder="e.g. TR-994821"
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
            />
          </Field>
          {isEdit && (
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
          )}
        </div>
        <Field label="Specialization">
          <div className="flex flex-wrap gap-2">
            {SPECS.map((s) => {
              const active = form.specialization.includes(s);
              return (
                <button
                  type="button"
                  key={s}
                  onClick={() => toggleSpec(s)}
                  className={`rounded border px-3 py-1.5 text-[13px] font-medium capitalize transition-colors ${
                    active
                      ? "border-primary-600 bg-primary-50 text-primary-700"
                      : "border-line text-ink-soft hover:border-ink-faint"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label="Assigned members">
          {!members || members.length === 0 ? (
            <p className="text-[13px] text-ink-faint">No members on the roster yet.</p>
          ) : (
            <div className="max-h-36 space-y-1 overflow-y-auto scrollbar-thin rounded border border-line p-2">
              {members.map((m) => {
                const active = form.assignedMembers.includes(m._id);
                return (
                  <label
                    key={m._id}
                    className={`flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-[13px] transition-colors ${
                      active ? "bg-primary-50 text-primary-700" : "text-ink-soft hover:bg-black/[0.03]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleMember(m._id)}
                      className="accent-primary-600"
                    />
                    {m.userId?.name}
                  </label>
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
            {saving && <Spinner />} {isEdit ? "Save changes" : "Add trainer"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
