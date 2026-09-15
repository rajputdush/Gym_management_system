import { useEffect, useMemo, useState } from "react";
import { Plus, Download, Receipt as ReceiptIcon, Search } from "lucide-react";
import { getAllMembers, getAllPayments, createPayment, invoiceUrl } from "../../api/endpoints";
import {
  PageHeader,
  Button,
  Card,
  Field,
  Select,
  Badge,
  StatCard,
  Alert,
  Spinner,
  EmptyState,
  Modal,
} from "../../components/ui";

const METHODS = ["cash", "upi", "card"];

export default function Payments() {
  const [members, setMembers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Filters
  const [methodFilter, setMethodFilter] = useState("all"); // "all" | "cash" | "upi" | "card"
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "paid" | "pending"

  const loadData = () => {
    setLoadingPayments(true);
    Promise.all([
      getAllMembers(),
      getAllPayments().catch(() => []),
    ])
      .then(([m, p]) => {
        setMembers(Array.isArray(m) ? m : []);
        setPayments(Array.isArray(p) ? p : []);
      })
      .finally(() => setLoadingPayments(false));
  };

  useEffect(loadData, []);

  // Stats Calculations
  const totalRevenue = useMemo(() => {
    return payments
      .filter((p) => p.status !== "pending")
      .reduce((sum, p) => sum + (p.amount || p.planId?.price || 0), 0);
  }, [payments]);

  const digitalRevenue = useMemo(() => {
    return payments
      .filter((p) => p.status !== "pending" && (p.method === "upi" || p.method === "card"))
      .reduce((sum, p) => sum + (p.amount || p.planId?.price || 0), 0);
  }, [payments]);

  const cashRevenue = useMemo(() => {
    return payments
      .filter((p) => p.status !== "pending" && p.method === "cash")
      .reduce((sum, p) => sum + (p.amount || p.planId?.price || 0), 0);
  }, [payments]);

  // Method Counts
  const cashCount = useMemo(() => payments.filter((p) => p.method === "cash").length, [payments]);
  const upiCount = useMemo(() => payments.filter((p) => p.method === "upi").length, [payments]);
  const cardCount = useMemo(() => payments.filter((p) => p.method === "card").length, [payments]);

  // Filter Logic
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      // Method Filter
      if (methodFilter !== "all" && p.method?.toLowerCase() !== methodFilter) return false;
      // Status Filter
      if (statusFilter !== "all" && (p.status || "paid").toLowerCase() !== statusFilter) return false;
      // Search Filter
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const memberName = p.memberId?.userId?.name?.toLowerCase() || "";
        const memberEmail = p.memberId?.userId?.email?.toLowerCase() || "";
        const planName = p.planId?.name?.toLowerCase() || p.memberId?.planId?.name?.toLowerCase() || "";
        const payMethod = p.method?.toLowerCase() || "";
        if (!memberName.includes(q) && !memberEmail.includes(q) && !planName.includes(q) && !payMethod.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [payments, methodFilter, statusFilter, searchQuery]);

  return (
    <div>
      <PageHeader
        eyebrow="Billing"
        title="Payments"
        action={
          <Button onClick={() => setRecordModalOpen(true)}>
            <Plus size={16} /> Record Payment
          </Button>
        }
      />

      {/* Financial Stat Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Transactions" value={payments.length} tone="primary" />
        <StatCard label="Total Collected" value={`₹${totalRevenue.toLocaleString()}`} />
        <StatCard label="Digital Revenue" value={`₹${digitalRevenue.toLocaleString()}`} sub="UPI + Card" />
        <StatCard label="Cash Collected" value={`₹${cashRevenue.toLocaleString()}`} sub="Physical cash" />
      </div>

      {/* Control & Filter Toolbar */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
        {/* Method Filter Tabs */}
        <div className="flex items-center gap-1 rounded bg-black/[0.04] p-1">
          <button
            type="button"
            onClick={() => setMethodFilter("all")}
            className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
              methodFilter === "all"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            All ({payments.length})
          </button>
          <button
            type="button"
            onClick={() => setMethodFilter("upi")}
            className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
              methodFilter === "upi"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            UPI ({upiCount})
          </button>
          <button
            type="button"
            onClick={() => setMethodFilter("card")}
            className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
              methodFilter === "card"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Card ({cardCount})
          </button>
          <button
            type="button"
            onClick={() => setMethodFilter("cash")}
            className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
              methodFilter === "cash"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Cash ({cashCount})
          </button>
        </div>

        {/* Search Input & Status Filter Dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member, plan, method…"
              className="h-9 w-48 sm:w-60 rounded border border-line bg-white pl-8 pr-3 text-[13px] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 !w-auto text-[13px]"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
          </Select>
        </div>
      </div>

      {/* Transactions Data Table */}
      <div className="mt-4">
        <Card>
          {loadingPayments ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
              <Spinner /> Loading payments history…
            </div>
          ) : filteredPayments.length === 0 ? (
            <EmptyState
              title="No matching transactions"
              body="Try changing your filters or record a new payment."
              action={
                <Button onClick={() => setRecordModalOpen(true)}>
                  <Plus size={16} /> Record Payment
                </Button>
              }
            />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                  <th className="px-5 py-3 font-medium">Member</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Method</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 text-right font-medium">Invoice</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((p) => {
                  const memberName = p.memberId?.userId?.name || "Member";
                  const memberEmail = p.memberId?.userId?.email || "";
                  const planName = p.planId?.name || p.memberId?.planId?.name || "Standard";
                  const amount = p.amount || p.planId?.price || 0;
                  const dateVal = p.createdAt || p.date;
                  const dateStr = dateVal ? new Date(dateVal).toLocaleDateString() : "—";

                  return (
                    <tr
                      key={p._id}
                      className="border-b border-line last:border-0 hover:bg-black/[0.015]"
                    >
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink">{memberName}</p>
                        <p className="text-xs text-ink-faint">{memberEmail}</p>
                      </td>
                      <td className="px-5 py-3 text-ink-soft">{planName}</td>
                      <td className="px-5 py-3 font-semibold text-ink">₹{amount.toLocaleString()}</td>
                      <td className="px-5 py-3">
                        <Badge
                          tone={
                            p.method === "upi"
                              ? "primary"
                              : p.method === "card"
                              ? "steel"
                              : "neutral"
                          }
                        >
                          {p.method?.toUpperCase() || "CASH"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={p.status === "paid" || !p.status ? "success" : "neutral"}>
                          {p.status || "paid"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-ink-soft">{dateStr}</td>
                      <td className="px-5 py-3 text-right">
                        <a
                          href={invoiceUrl(p._id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary-600 hover:text-primary-700 underline"
                        >
                          <Download size={13} /> PDF Invoice
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      {/* Record Payment Modal */}
      {recordModalOpen && (
        <RecordPaymentModal
          members={members}
          onClose={() => setRecordModalOpen(false)}
          onSaved={() => {
            setRecordModalOpen(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function RecordPaymentModal({ members, onClose, onSaved }) {
  const [memberId, setMemberId] = useState("");
  const [method, setMethod] = useState("cash");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedMember = useMemo(() => {
    return members.find((m) => m._id === memberId);
  }, [members, memberId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!memberId) return;
    setSaving(true);
    setError("");
    try {
      await createPayment(memberId, method);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Couldn't record this payment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Record Payment" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}

        <Field label="Select Member">
          <Select required value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">Choose a member…</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.userId?.name} — {m.planId?.name ? `${m.planId.name} (₹${m.planId.price})` : "No plan"}
              </option>
            ))}
          </Select>
        </Field>

        {selectedMember && (
          <div className="rounded border border-line bg-paper p-3 text-[13px] space-y-1">
            <p><span className="text-ink-soft">Member Plan:</span> <span className="font-semibold text-ink">{selectedMember.planId?.name || "Standard"}</span></p>
            <p><span className="text-ink-soft">Billing Amount:</span> <span className="font-semibold text-primary-600">₹{selectedMember.planId?.price || 0}</span></p>
          </div>
        )}

        <Field label="Payment Method">
          <Select value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((m) => (
              <option key={m} value={m} className="uppercase">
                {m.toUpperCase()}
              </option>
            ))}
          </Select>
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? <Spinner /> : <ReceiptIcon size={16} />} Issue Invoice
          </Button>
        </div>
      </form>
    </Modal>
  );
}
