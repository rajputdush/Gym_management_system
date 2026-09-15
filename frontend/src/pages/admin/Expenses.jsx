import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, DollarSign, TrendingUp, CreditCard, PieChart } from "lucide-react";
import { getAllExpenses, createExpense, deleteExpense, getAllPayments } from "../../api/endpoints";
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

const EXPENSE_CATEGORIES = [
  { value: "payroll", label: "Payroll & Trainer Compensation" },
  { value: "utilities", label: "Utilities (Electricity, Water, Internet)" },
  { value: "maintenance", label: "Equipment Maintenance & Repairs" },
  { value: "inventory", label: "Inventory Stock Replenishment" },
  { value: "marketing", label: "Marketing & Promotions" },
  { value: "other", label: "Other Operational Expenses" },
];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Modal
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      getAllExpenses().catch(() => []),
      getAllPayments().catch(() => []),
    ])
      .then(([exp, pay]) => {
        setExpenses(Array.isArray(exp) ? exp : []);
        setPayments(Array.isArray(pay) ? pay : []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(loadData, []);

  // Compute Financial Metrics
  const stats = useMemo(() => {
    const totalExp = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalRev = payments.reduce((sum, p) => sum + (p.amount || p.planId?.price || 0), 0);
    const netProfit = totalRev - totalExp;
    const profitMargin = totalRev > 0 ? ((netProfit / totalRev) * 100).toFixed(1) : 0;

    return {
      totalExpenses: totalExp,
      totalRevenue: totalRev,
      netProfit,
      profitMargin,
    };
  }, [expenses, payments]);

  // Filtered List
  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (query.trim()) {
        const q = query.toLowerCase();
        const titleMatch = e.title?.toLowerCase().includes(q);
        const notesMatch = e.notes?.toLowerCase().includes(q);
        if (!titleMatch && !notesMatch) return false;
      }
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      return true;
    });
  }, [expenses, query, categoryFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this expense record?")) return;
    try {
      await deleteExpense(id);
      loadData();
    } catch (err) {
      alert("Failed to delete expense record.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Financial Operations"
        title="Expense & Overhead Tracker"
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Log New Expense
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Operational Expenses"
          value={`₹${stats.totalExpenses.toLocaleString()}`}
          icon={DollarSign}
        />
        <StatCard
          label="Total Gross Revenue"
          value={`₹${stats.totalRevenue.toLocaleString()}`}
          icon={TrendingUp}
        />
        <StatCard
          label="Net Profit / Surplus"
          value={`₹${stats.netProfit.toLocaleString()}`}
          icon={CreditCard}
        />
        <StatCard
          label="Profit Margin %"
          value={`${stats.profitMargin}%`}
          icon={PieChart}
        />
      </div>

      {/* Filter Control Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 bg-paper p-3 rounded border border-line">
        <div className="relative w-full max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search expenses by title or note…"
            className="h-9 w-full rounded border border-line bg-white pl-8 pr-3 text-[13px] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 !w-auto text-[13px]"
          >
            <option value="all">All Expense Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </div>

        <p className="text-[13px] text-ink-faint">
          Showing {filtered.length} of {expenses.length} records
        </p>
      </div>

      {/* Expenses Data Table */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
            <Spinner /> Loading expense log…
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No expenses logged"
            body="Log payroll, utilities, or maintenance costs to track your operational expenses."
            action={<Button onClick={() => setModalOpen(true)}>Log New Expense</Button>}
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Expense Title</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Notes</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e._id} className="border-b border-line last:border-0 hover:bg-black/[0.015]">
                  <td className="px-5 py-3 text-ink-soft">
                    {new Date(e.date).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 font-medium text-ink">{e.title}</td>
                  <td className="px-5 py-3">
                    <Badge tone="neutral">{e.category}</Badge>
                  </td>
                  <td className="px-5 py-3 text-ink-soft max-w-xs truncate">{e.notes || "—"}</td>
                  <td className="px-5 py-3 font-semibold text-ink">₹{e.amount?.toLocaleString()}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(e._id)}
                      className="text-red-600 hover:text-red-800 transition-colors p-1"
                      title="Delete Expense"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Expense Modal */}
      {modalOpen && (
        <CreateExpenseModal
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function CreateExpenseModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    title: "",
    category: "payroll",
    amount: "",
    notes: "",
    date: new Date().toISOString().split("T")[0],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createExpense(form);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save expense entry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Log Operational Expense" width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Expense Title / Purpose">
          <Input
            required
            placeholder="e.g. Trainer Salary Payment, AC Maintenance"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Category">
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Amount (₹)">
            <Input
              type="number"
              required
              min="0"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Expense Date">
          <Input
            type="date"
            required
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </Field>
        <Field label="Additional Notes (Optional)">
          <Input
            placeholder="Transaction ID, vendor name, or invoice memo"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Save Expense
          </Button>
        </div>
      </form>
    </Modal>
  );
}
