import { useEffect, useMemo, useState } from "react";
import { Plus, Edit3, Trash2, Tag, Users, DollarSign, Percent, TrendingUp, Sparkles, Bell, CheckCircle, ArrowUpRight, Clock } from "lucide-react";
import {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
  getAllMembers,
  getAllPayments,
  getDiscountAnalytics,
  getNotifications,
  applyBulkDiscount,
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

export function getOfferClaimStatus(plan, currentMemberId = null) {
  if (!plan || !plan.discountPercent || plan.discountPercent <= 0) {
    return { hasDiscount: false, isExpired: false, label: "" };
  }

  if (currentMemberId && plan.discountTargetType === "selected") {
    const targetIds = (plan.discountTargetMembers || []).map((m) =>
      typeof m === "object" ? (m._id || m).toString() : m.toString()
    );
    if (!targetIds.includes(currentMemberId.toString())) {
      return { hasDiscount: false, isExpired: false, label: "" };
    }
  }

  const now = new Date();
  if (plan.offerExpiryDate) {
    const expiry = new Date(plan.offerExpiryDate);
    if (now > expiry) {
      return { hasDiscount: false, isExpired: true, label: "Offer Expired" };
    }
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const formattedDate = expiry.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    const countdown = diffDays <= 1 ? "Ends Today!" : `${diffDays} Days Left`;
    return {
      hasDiscount: true,
      isExpired: false,
      expiryDate: expiry,
      formattedDate,
      countdown,
      label: `Claim by ${formattedDate} (${countdown})`,
      targetType: plan.discountTargetType || "everyone",
      targetCount: (plan.discountTargetMembers || []).length
    };
  }

  return {
    hasDiscount: true,
    isExpired: false,
    label: "Limited Time Offer",
    targetType: plan.discountTargetType || "everyone",
    targetCount: (plan.discountTargetMembers || []).length
  };
}

export default function Plans() {
  const [plans, setPlans] = useState([]);
  const [members, setMembers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [discountAnalytics, setDiscountAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modal, setModal] = useState(null); // { mode: "create" | "edit", plan? }
  const [bulkModal, setBulkModal] = useState(false); // boolean for bulk discount modal
  const [deleteModal, setDeleteModal] = useState(null); // plan object to delete
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [activeTab, setActiveTab] = useState("plans"); // "plans" | "analytics" | "claims"
  const [memberFilter, setMemberFilter] = useState("all"); // "all" | "discounted" | "standard"

  const load = () => {
    setLoading(true);
    Promise.all([
      getAllPlans(),
      getAllMembers().catch(() => []),
      getAllPayments().catch(() => []),
      getDiscountAnalytics().catch(() => null),
      getNotifications().catch(() => []),
    ])
      .then(([p, m, pay, analytics, notifs]) => {
        setPlans(Array.isArray(p) ? p : []);
        setMembers(Array.isArray(m) ? m : []);
        setPayments(Array.isArray(pay) ? pay : []);
        setDiscountAnalytics(analytics);
        setNotifications(Array.isArray(notifs) ? notifs : []);
      })
      .catch(() =>
        setLoadError("Couldn't load plans — make sure backend endpoints are wired up.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  // Compute analytics per plan ID
  const planStatsMap = useMemo(() => {
    const map = {};
    plans.forEach((p) => {
      map[p._id] = { membersCount: 0, revenue: 0 };
    });

    members.forEach((m) => {
      const pId = m.planId?._id || m.planId;
      if (pId && map[pId]) {
        map[pId].membersCount += 1;
      }
    });

    payments.forEach((p) => {
      if (p.status === "pending") return;
      const pId = p.planId?._id || p.planId;
      if (pId && map[pId]) {
        map[pId].revenue += p.amount || 0;
      }
    });

    return map;
  }, [plans, members, payments]);

  const totalRevenue = useMemo(() => {
    return payments
      .filter((p) => p.status !== "pending")
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  const activeOffersCount = useMemo(() => {
    return plans.filter((p) => p.discountPercent > 0).length;
  }, [plans]);

  // Compute Discount vs Standard metrics from members & payments
  const discountMetrics = useMemo(() => {
    let discountedMembers = 0;
    let standardMembers = 0;

    members.forEach((m) => {
      const isDisc = Boolean(m.isDiscounted === true);
      if (isDisc) discountedMembers++;
      else standardMembers++;
    });

    let discountedRev = 0;
    let standardRev = 0;
    let totalSavings = 0;

    payments.forEach((p) => {
      if (p.status === "pending") return;
      const isDisc = Boolean(p.isDiscounted === true || (typeof p.discountPercent === "number" && p.discountPercent > 0));
      const amt = p.amount || 0;
      const savings = p.savingsAmount || 0;

      if (isDisc) {
        discountedRev += amt;
        totalSavings += Math.max(0, savings);
      } else {
        standardRev += amt;
      }
    });

    const totalMem = members.length || 1;
    const discountedPct = Math.round((discountedMembers / totalMem) * 100);
    const standardPct = 100 - discountedPct;

    return {
      discountedMembers,
      standardMembers,
      discountedPct,
      standardPct,
      discountedRev,
      standardRev,
      totalSavings,
    };
  }, [members, payments]);

  const filteredMembers = useMemo(() => {
    if (memberFilter === "discounted") {
      return members.filter((m) => Boolean(m.isDiscounted === true));
    }
    if (memberFilter === "standard") {
      return members.filter((m) => !m.isDiscounted);
    }
    return members;
  }, [members, memberFilter]);

  const handleDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deletePlan(deleteModal._id);
      setDeleteModal(null);
      load();
    } catch (err) {
      setDeleteError(err?.response?.data?.message || "Failed to delete plan.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Membership & Pricing"
        title="Plans, Offers & Growth Analytics"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setBulkModal(true)}>
              <Percent size={15} /> Bulk Discount Offer
            </Button>
            <Button onClick={() => setModal({ mode: "create" })}>
              <Plus size={16} /> New plan
            </Button>
          </div>
        }
      />

      {loadError && <Alert>{loadError}</Alert>}

      {/* Tabs */}
      <div className="mb-6 border-b border-line pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab("plans")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === "plans"
                ? "bg-primary-600 text-white shadow-sm"
                : "bg-paper text-ink-soft hover:bg-neutral-100 hover:text-ink border border-line"
            }`}
          >
            <Tag size={14} />
            All Plans
            <span
              className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                activeTab === "plans" ? "bg-white/20 text-white" : "bg-neutral-200 text-ink-soft"
              }`}
            >
              {plans.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === "analytics"
                ? "bg-primary-600 text-white shadow-sm"
                : "bg-paper text-ink-soft hover:bg-neutral-100 hover:text-ink border border-line"
            }`}
          >
            <TrendingUp size={14} />
            Discount vs Standard Growth
          </button>
          <button
            onClick={() => setActiveTab("claims")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === "claims"
                ? "bg-primary-600 text-white shadow-sm"
                : "bg-paper text-ink-soft hover:bg-neutral-100 hover:text-ink border border-line"
            }`}
          >
            <Bell size={14} />
            Live Claims Feed
            {notifications.length > 0 && (
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  activeTab === "claims" ? "bg-white/20 text-white" : "bg-rose-100 text-rose-700"
                }`}
              >
                {notifications.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Top KPI Summary */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Card 1: Discounted Price Members */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1">
                <Sparkles size={13} /> Discounted Members
              </p>
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                {discountMetrics.discountedPct}% of total
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-sans text-2xl font-bold text-rose-600">
                {discountMetrics.discountedMembers}
              </span>
              <span className="text-xs font-medium text-ink-soft">members</span>
            </div>
          </div>
          <p className="mt-3 border-t border-line pt-2 text-[11px] text-ink-faint">Active promo offer subscribers</p>
        </Card>

        {/* Card 2: Standard Price Members */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                <CheckCircle size={13} /> Standard Members
              </p>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                {discountMetrics.standardPct}% of total
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-sans text-2xl font-bold text-ink">
                {discountMetrics.standardMembers}
              </span>
              <span className="text-xs font-medium text-ink-soft">members</span>
            </div>
          </div>
          <p className="mt-3 border-t border-line pt-2 text-[11px] text-ink-faint">Full price plan subscribers</p>
        </Card>

        {/* Card 3: Total Savings Claimed */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-faint">Total Member Savings</p>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                Saved
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="font-sans text-2xl font-bold text-amber-700">
                ₹{discountMetrics.totalSavings.toLocaleString()}
              </span>
            </div>
          </div>
          <p className="mt-3 border-t border-line pt-2 text-[11px] text-ink-faint">Claimed by members via promo offers</p>
        </Card>

        {/* Card 4: Discounted Revenue */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-faint">Discount Revenue</p>
              <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-bold text-primary-800">
                Revenue
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="font-sans text-2xl font-bold text-primary-600">
                ₹{discountMetrics.discountedRev.toLocaleString()}
              </span>
            </div>
          </div>
          <p className="mt-3 border-t border-line pt-2 text-[11px] text-ink-faint">
            vs <span className="font-bold text-ink">₹{discountMetrics.standardRev.toLocaleString()}</span> standard price revenue
          </p>
        </Card>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
          <Spinner /> Loading membership plans and analytics…
        </div>
      ) : activeTab === "analytics" ? (
        /* Growth & Discount Comparison View */
        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="font-display text-lg font-bold text-ink mb-2 flex items-center gap-2">
              <TrendingUp className="text-primary-600" size={20} />
              Discount vs Standard Growth Comparison
            </h3>
            <p className="text-xs text-ink-faint mb-4">
              Compare total active users, revenue streams, and growth trends between promotional discount offers and standard price plans.
            </p>

            {/* Visual Bars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="rounded-lg border border-line bg-paper p-4">
                <p className="text-xs font-bold text-ink uppercase tracking-wider mb-2">Member Distribution</p>
                <div className="h-4 w-full rounded-full bg-neutral-200 overflow-hidden flex">
                  <div
                    style={{ width: `${discountMetrics.discountedPct}%` }}
                    className="bg-rose-500 h-full flex items-center justify-center text-[10px] text-white font-bold"
                  >
                    {discountMetrics.discountedPct > 10 ? `${discountMetrics.discountedPct}%` : ""}
                  </div>
                  <div
                    style={{ width: `${discountMetrics.standardPct}%` }}
                    className="bg-emerald-600 h-full flex items-center justify-center text-[10px] text-white font-bold"
                  >
                    {discountMetrics.standardPct > 10 ? `${discountMetrics.standardPct}%` : ""}
                  </div>
                </div>
                <div className="mt-3 flex justify-between text-xs font-medium">
                  <span className="flex items-center gap-1.5 text-rose-600">
                    <span className="h-3 w-3 rounded-full bg-rose-500 inline-block"></span>
                    Discounted: {discountMetrics.discountedMembers} members
                  </span>
                  <span className="flex items-center gap-1.5 text-emerald-700">
                    <span className="h-3 w-3 rounded-full bg-emerald-600 inline-block"></span>
                    Standard: {discountMetrics.standardMembers} members
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-line bg-paper p-4">
                <p className="text-xs font-bold text-ink uppercase tracking-wider mb-2">Revenue Generated</p>
                {(() => {
                  const totalRev = discountMetrics.discountedRev + discountMetrics.standardRev || 1;
                  const discRevPct = Math.round((discountMetrics.discountedRev / totalRev) * 100);
                  const stdRevPct = 100 - discRevPct;
                  return (
                    <>
                      <div className="h-4 w-full rounded-full bg-neutral-200 overflow-hidden flex">
                        <div
                          style={{ width: `${discRevPct}%` }}
                          className="bg-rose-500 h-full flex items-center justify-center text-[10px] text-white font-bold"
                        >
                          {discRevPct > 10 ? `${discRevPct}%` : ""}
                        </div>
                        <div
                          style={{ width: `${stdRevPct}%` }}
                          className="bg-emerald-600 h-full flex items-center justify-center text-[10px] text-white font-bold"
                        >
                          {stdRevPct > 10 ? `${stdRevPct}%` : ""}
                        </div>
                      </div>
                      <div className="mt-3 flex justify-between text-xs font-medium">
                        <span className="text-rose-600 font-bold">
                          Discounted: ₹{discountMetrics.discountedRev.toLocaleString()}
                        </span>
                        <span className="text-emerald-700 font-bold">
                          Standard: ₹{discountMetrics.standardRev.toLocaleString()}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Monthly Growth Breakdown */}
            {discountAnalytics?.monthlyGrowth?.length > 0 && (
              <div className="mt-6 border-t border-line pt-4">
                <h4 className="text-xs font-bold uppercase text-ink-faint tracking-wider mb-3">
                  Monthly Growth & Claims Breakdown
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-line text-ink-faint uppercase font-bold">
                        <th className="py-2">Month</th>
                        <th className="py-2 text-rose-600">Discount Claims</th>
                        <th className="py-2 text-emerald-700">Standard Claims</th>
                        <th className="py-2">Discounted Revenue</th>
                        <th className="py-2">Standard Revenue</th>
                        <th className="py-2 text-rose-600">Total Savings Given</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {discountAnalytics.monthlyGrowth.map((row) => (
                        <tr key={row.month} className="hover:bg-neutral-50">
                          <td className="py-2.5 font-bold text-ink">{row.month}</td>
                          <td className="py-2.5 text-rose-600 font-semibold">{row.discountedClaims} claims</td>
                          <td className="py-2.5 text-emerald-700 font-semibold">{row.standardClaims} claims</td>
                          <td className="py-2.5 font-semibold text-ink">₹{row.discountedRevenue.toLocaleString()}</td>
                          <td className="py-2.5 font-semibold text-ink">₹{row.standardRevenue.toLocaleString()}</td>
                          <td className="py-2.5 font-bold text-rose-600">₹{row.savings.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Card>

          {/* Member List Filtered by Discount Status */}
          <Card className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-ink">Enrolled Members Pricing Breakdown</h3>
                <p className="text-xs text-ink-faint">Filter and view which members are on discounted vs standard plans.</p>
              </div>

              <div className="flex items-center gap-1 border border-line p-1 rounded-lg bg-paper">
                <button
                  onClick={() => setMemberFilter("all")}
                  className={`px-3 py-1 text-xs font-semibold rounded ${
                    memberFilter === "all" ? "bg-primary-600 text-white" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  All ({members.length})
                </button>
                <button
                  onClick={() => setMemberFilter("discounted")}
                  className={`px-3 py-1 text-xs font-semibold rounded ${
                    memberFilter === "discounted" ? "bg-rose-600 text-white" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  Discounted ({discountMetrics.discountedMembers})
                </button>
                <button
                  onClick={() => setMemberFilter("standard")}
                  className={`px-3 py-1 text-xs font-semibold rounded ${
                    memberFilter === "standard" ? "bg-emerald-600 text-white" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  Standard ({discountMetrics.standardMembers})
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-line text-ink-faint uppercase font-bold">
                    <th className="py-2">Member Name</th>
                    <th className="py-2">Current Plan</th>
                    <th className="py-2">Pricing Type</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredMembers.map((m) => {
                    const isDisc = Boolean(m.isDiscounted === true);
                    return (
                      <tr key={m._id} className="hover:bg-neutral-50">
                        <td className="py-2.5 font-bold text-ink">{m.userId?.name || "Member"}</td>
                        <td className="py-2.5 text-ink-soft">{m.planId?.name || "Basic Plan"}</td>
                        <td className="py-2.5">
                          {isDisc ? (
                            <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                              <Sparkles size={11} /> Discounted ({m.planId?.discountPercent || 0}% OFF)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                              <CheckCircle size={11} /> Standard Price
                            </span>
                          )}
                        </td>
                        <td className="py-2.5">
                          <Badge tone={m.status === "active" ? "success" : "neutral"}>{m.status}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : activeTab === "claims" ? (
        /* Notification & Claim Events Drawer */
        <Card className="p-5">
          <h3 className="font-display text-lg font-bold text-ink mb-1 flex items-center gap-2">
            <Bell size={20} className="text-primary-600" />
            Live Claim Popups & Notifications Feed
          </h3>
          <p className="text-xs text-ink-faint mb-4">
            Real-time activity log whenever a member claims a promotional discount offer or standard plan.
          </p>

          {notifications.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-soft">No claim events recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n._id}
                  className={`rounded-lg border p-3.5 transition-all ${
                    n.type === "claim_discount"
                      ? "border-rose-200 bg-rose-50/50"
                      : "border-emerald-200 bg-emerald-50/40"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">
                        {n.type === "claim_discount" ? (
                          <Sparkles size={18} className="text-rose-600" />
                        ) : (
                          <CheckCircle size={18} className="text-emerald-600" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-ink">{n.title}</h4>
                        <p className="text-xs text-ink-soft mt-0.5">{n.message}</p>
                        {n.meta && (
                          <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                            <span className="font-medium text-ink">Plan: {n.meta.planName}</span>
                            <span className="font-bold text-emerald-700">Amount: ₹{n.meta.amount}</span>
                            {n.meta.savingsAmount > 0 && (
                              <span className="font-bold text-rose-700">Savings: ₹{n.meta.savingsAmount}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-ink-faint whitespace-nowrap">
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : plans.length === 0 ? (
        <EmptyState
          title="No membership plans yet"
          body="Create your first membership plan and add promotional discount offers for members."
          action={<Button onClick={() => setModal({ mode: "create" })}>Create First Plan</Button>}
        />
      ) : (
        /* All Plans Cards View */
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const stats = planStatsMap[p._id] || { membersCount: 0, revenue: 0 };
            const claimStatus = getOfferClaimStatus(p);
            const discountedPrice = claimStatus.hasDiscount
              ? Math.round(p.price * (1 - p.discountPercent / 100))
              : p.price;

            return (
              <Card key={p._id} className="flex flex-col justify-between p-5 hover:border-primary-300 transition-all">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-sans text-lg font-bold tracking-tight text-ink">{p.name}</h3>
                      {p.description && (
                        <p className="mt-1 text-xs text-ink-faint line-clamp-2">{p.description}</p>
                      )}
                    </div>
                    <Badge tone={p.status === "active" ? "success" : "neutral"}>{p.status}</Badge>
                  </div>

                  {/* Pricing Display */}
                  <div className="mt-4 border-b border-line pb-4">
                    {claimStatus.hasDiscount ? (
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-sans text-2xl font-bold tracking-tight text-primary-600">
                            ₹{discountedPrice.toLocaleString()}
                          </span>
                          <span className="text-xs font-medium text-ink-faint line-through">
                            ₹{p.price.toLocaleString()}
                          </span>
                          <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                            {p.discountPercent}% OFF
                          </span>
                        </div>
                        <div className="mt-1 flex flex-col gap-0.5">
                          <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
                            <Tag size={12} /> {p.discountOffer || "Special Offer Active"}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <p className="text-[11px] font-bold text-rose-700 flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded w-fit">
                              <Clock size={11} /> {claimStatus.label}
                            </p>
                            <p className="text-[11px] font-bold text-indigo-700 flex items-center gap-1 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded w-fit">
                              <Users size={11} /> Target: {p.discountTargetType === "selected" ? `${(p.discountTargetMembers || []).length} Selected Member(s)` : "Everyone"}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : claimStatus.isExpired ? (
                      <div>
                        <p className="font-sans text-2xl font-bold tracking-tight text-ink">
                          ₹{p.price.toLocaleString()}
                          <span className="text-xs font-normal text-ink-faint"> / {p.duration} days</span>
                        </p>
                        <p className="mt-1 text-xs font-semibold text-neutral-500 flex items-center gap-1">
                          <Clock size={12} /> Previous offer expired ({p.discountPercent}% OFF ended)
                        </p>
                      </div>
                    ) : (
                      <p className="font-sans text-2xl font-bold tracking-tight text-ink">
                        ₹{p.price.toLocaleString()}
                        <span className="text-xs font-normal text-ink-faint"> / {p.duration} days</span>
                      </p>
                    )}
                    <p className="mt-1 text-xs text-ink-faint">Billing Duration: {p.duration} Days</p>
                  </div>

                  {/* Plan Usage Analytics */}
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-line bg-paper/60 p-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Enrolled Members</p>
                      <p className="mt-1 font-sans text-sm font-semibold text-ink flex items-center gap-1.5">
                        <Users size={14} className="text-primary-600" /> {stats.membersCount} members
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-paper/60 p-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Revenue Generated</p>
                      <p className="mt-1 font-sans text-sm font-semibold text-emerald-700">
                        ₹{stats.revenue.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Plan Actions */}
                <div className="mt-5 flex items-center justify-end gap-2 border-t border-line pt-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setModal({ mode: "edit", plan: p })}
                  >
                    <Edit3 size={14} /> Edit Plan
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setDeleteModal(p)}
                  >
                    <Trash2 size={14} /> Delete
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <Modal open onClose={() => setDeleteModal(null)} title="Delete Plan" width="max-w-md">
          <div className="space-y-4">
            {deleteError && <Alert>{deleteError}</Alert>}
            <p className="text-sm text-ink-soft">
              Are you sure you want to delete the plan <span className="font-bold text-ink">"{deleteModal.name}"</span>?
              Existing member records using this plan will retain their history.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setDeleteModal(null)}>
                Cancel
              </Button>
              <Button variant="danger" disabled={deleting} onClick={handleDelete}>
                {deleting && <Spinner />} Delete Plan
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Create / Edit Plan Modal */}
      {modal && (
        <PlanModal
          mode={modal.mode}
          plan={modal.plan}
          members={members}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}

      {/* Bulk Discount Modal */}
      {bulkModal && (
        <BulkDiscountModal
          plans={plans}
          members={members}
          onClose={() => setBulkModal(false)}
          onSaved={() => {
            setBulkModal(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function MemberSelector({ members, selectedIds, onChange }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return members;
    return members.filter((m) =>
      (m.userId?.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (m.userId?.email || "").toLowerCase().includes(search.toLowerCase()) ||
      (m.phone || "").includes(search)
    );
  }, [members, search]);

  const handleToggle = (id) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((i) => i !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleSelectAll = () => onChange(members.map((m) => m._id));
  const handleClearAll = () => onChange([]);

  return (
    <div className="rounded-lg border border-line bg-paper/60 p-3 space-y-2">
      <div className="flex items-center justify-between text-xs pb-1.5 border-b border-line">
        <span className="font-bold text-ink uppercase tracking-wider text-[11px]">
          Qualifying Members ({selectedIds.length} of {members.length} selected)
        </span>
        <div className="flex gap-2 text-[11px]">
          <button type="button" onClick={handleSelectAll} className="font-semibold text-primary-600 hover:underline">
            Select All
          </button>
          <span className="text-ink-faint">|</span>
          <button type="button" onClick={handleClearAll} className="font-semibold text-ink-faint hover:underline">
            Clear All
          </button>
        </div>
      </div>

      <input
        type="text"
        placeholder="Search member by name or phone..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded border border-line bg-paper px-2.5 py-1 text-xs text-ink placeholder:text-ink-faint focus:border-primary-500 focus:outline-none"
      />

      <div className="max-h-40 overflow-y-auto space-y-1 pt-1">
        {filtered.length === 0 ? (
          <p className="text-[11px] text-ink-faint py-2 text-center">No matching members found</p>
        ) : (
          filtered.map((m) => {
            const isChecked = selectedIds.includes(m._id);
            return (
              <label
                key={m._id}
                className="flex items-center justify-between p-1.5 rounded hover:bg-neutral-100 cursor-pointer text-xs"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleToggle(m._id)}
                    className="accent-primary-600"
                  />
                  <span className="font-semibold text-ink">{m.userId?.name || "Member"}</span>
                </div>
                <span className="text-[11px] text-ink-faint">{m.phone || m.userId?.email}</span>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

function BulkDiscountModal({ plans, members = [], onClose, onSaved }) {
  const [target, setTarget] = useState("all"); // "all" | "selected"
  const [selectedPlanIds, setSelectedPlanIds] = useState(plans.map((p) => p._id));
  const [discountPercent, setDiscountPercent] = useState(20);
  const [discountOffer, setDiscountOffer] = useState("Festival Special 20% OFF");
  const defaultExpiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [offerExpiryDate, setOfferExpiryDate] = useState(defaultExpiry);
  const [discountTargetType, setDiscountTargetType] = useState("everyone"); // "everyone" | "selected"
  const [discountTargetMembers, setDiscountTargetMembers] = useState([]);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");

  const handleTogglePlan = (id) => {
    if (selectedPlanIds.includes(id)) {
      setSelectedPlanIds(selectedPlanIds.filter((pId) => pId !== id));
    } else {
      setSelectedPlanIds([...selectedPlanIds, id]);
    }
  };

  const handleSelectAll = () => setSelectedPlanIds(plans.map((p) => p._id));
  const handleDeselectAll = () => setSelectedPlanIds([]);

  const handleSubmit = async (action = "apply") => {
    setApplying(true);
    setError("");
    try {
      if (target === "selected" && selectedPlanIds.length === 0 && action === "apply") {
        setError("Please select at least one plan to discount.");
        setApplying(false);
        return;
      }

      if (discountTargetType === "selected" && discountTargetMembers.length === 0 && action === "apply") {
        setError("Please select at least one qualifying member for this targeted discount.");
        setApplying(false);
        return;
      }

      await applyBulkDiscount({
        target,
        planIds: selectedPlanIds,
        discountPercent: Number(discountPercent) || 0,
        discountOffer,
        offerExpiryDate,
        discountTargetType,
        discountTargetMembers,
        action,
      });

      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update bulk discount offers.");
    } finally {
      setApplying(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Bulk Apply Discount Offers" width="max-w-lg">
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}

        <Field label="Apply Discount To Plans">
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label
              className={`flex items-center gap-2 rounded-lg border p-3 cursor-pointer text-xs font-semibold transition-all ${
                target === "all"
                  ? "border-primary-600 bg-primary-50/20 text-ink"
                  : "border-line bg-paper text-ink-soft hover:bg-neutral-100"
              }`}
            >
              <input
                type="radio"
                name="bulkTarget"
                checked={target === "all"}
                onChange={() => setTarget("all")}
                className="accent-primary-600"
              />
              All Active Plans ({plans.length})
            </label>

            <label
              className={`flex items-center gap-2 rounded-lg border p-3 cursor-pointer text-xs font-semibold transition-all ${
                target === "selected"
                  ? "border-primary-600 bg-primary-50/20 text-ink"
                  : "border-line bg-paper text-ink-soft hover:bg-neutral-100"
              }`}
            >
              <input
                type="radio"
                name="bulkTarget"
                checked={target === "selected"}
                onChange={() => setTarget("selected")}
                className="accent-primary-600"
              />
              Select Specific Plans
            </label>
          </div>
        </Field>

        {target === "selected" && (
          <div className="rounded-lg border border-line bg-paper/60 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs pb-1 border-b border-line">
              <span className="font-bold text-ink uppercase tracking-wider text-[11px]">
                Choose Target Plans ({selectedPlanIds.length} of {plans.length} selected)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-[11px] font-semibold text-primary-600 hover:underline"
                >
                  Select All
                </button>
                <span className="text-ink-faint">|</span>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="text-[11px] font-semibold text-ink-faint hover:underline"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="max-h-44 overflow-y-auto space-y-1.5 pt-1">
              {plans.map((p) => {
                const isChecked = selectedPlanIds.includes(p._id);
                return (
                  <label
                    key={p._id}
                    className="flex items-center justify-between p-2 rounded hover:bg-neutral-100 cursor-pointer text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleTogglePlan(p._id)}
                        className="accent-primary-600"
                      />
                      <span className="font-semibold text-ink">{p.name}</span>
                    </div>
                    <span className="text-ink-faint font-medium">₹{p.price.toLocaleString()} ({p.duration} days)</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <Field label="Discount Audience / Eligibility">
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label
              className={`flex items-center gap-2 rounded-lg border p-2.5 cursor-pointer text-xs font-semibold transition-all ${
                discountTargetType === "everyone"
                  ? "border-primary-600 bg-primary-50/20 text-ink"
                  : "border-line bg-paper text-ink-soft hover:bg-neutral-100"
              }`}
            >
              <input
                type="radio"
                name="bulkDiscountTargetType"
                checked={discountTargetType === "everyone"}
                onChange={() => setDiscountTargetType("everyone")}
                className="accent-primary-600"
              />
              Everyone (All Members)
            </label>
            <label
              className={`flex items-center gap-2 rounded-lg border p-2.5 cursor-pointer text-xs font-semibold transition-all ${
                discountTargetType === "selected"
                  ? "border-primary-600 bg-primary-50/20 text-ink"
                  : "border-line bg-paper text-ink-soft hover:bg-neutral-100"
              }`}
            >
              <input
                type="radio"
                name="bulkDiscountTargetType"
                checked={discountTargetType === "selected"}
                onChange={() => setDiscountTargetType("selected")}
                className="accent-primary-600"
              />
              Selected Member(s) Only
            </label>
          </div>
        </Field>

        {discountTargetType === "selected" && (
          <MemberSelector
            members={members}
            selectedIds={discountTargetMembers}
            onChange={(ids) => setDiscountTargetMembers(ids)}
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Discount Percentage (%)">
            <Input
              type="number"
              min="0"
              max="100"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              placeholder="e.g. 20"
            />
          </Field>
          <Field label="Offer Promo Title">
            <Input
              value={discountOffer}
              onChange={(e) => setDiscountOffer(e.target.value)}
              placeholder="e.g. Festival Special 20% OFF"
            />
          </Field>
        </div>

        <Field label="Claim Offer By Date (Expiry Date)">
          <Input
            type="date"
            value={offerExpiryDate}
            onChange={(e) => setOfferExpiryDate(e.target.value)}
          />
        </Field>

        <div className="flex justify-between items-center pt-3 border-t border-line">
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={applying}
            onClick={() => handleSubmit("clear")}
          >
            Clear Discounts
          </Button>

          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" disabled={applying} onClick={() => handleSubmit("apply")}>
              {applying && <Spinner />} Apply Discount Offer
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function PlanModal({ mode, plan, members = [], onClose, onSaved }) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState(
    isEdit
      ? {
          name: plan.name || "",
          duration: plan.duration || 30,
          price: plan.price || "",
          discountPercent: plan.discountPercent || 0,
          discountOffer: plan.discountOffer || "",
          offerExpiryDate: plan.offerExpiryDate ? new Date(plan.offerExpiryDate).toISOString().slice(0, 10) : "",
          discountTargetType: plan.discountTargetType || "everyone",
          discountTargetMembers: (plan.discountTargetMembers || []).map((m) => (typeof m === "object" ? m._id : m)),
          description: plan.description || "",
          status: plan.status || "active",
        }
      : {
          name: "Basic",
          duration: 30,
          price: "",
          discountPercent: 0,
          discountOffer: "",
          offerExpiryDate: "",
          discountTargetType: "everyone",
          discountTargetMembers: [],
          description: "",
          status: "active",
        }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (form.discountPercent > 0 && form.discountTargetType === "selected" && form.discountTargetMembers.length === 0) {
        setError("Please select at least one qualifying member for this targeted discount offer.");
        setSaving(false);
        return;
      }
      if (isEdit) {
        await updatePlan(plan._id, form);
      } else {
        await createPlan(form);
      }
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Couldn't save plan details.");
    } finally {
      setSaving(false);
    }
  };

  const discountedPrice = form.price && form.discountPercent > 0
    ? Math.round(Number(form.price) * (1 - Number(form.discountPercent) / 100))
    : form.price;

  return (
    <Modal open onClose={onClose} title={isEdit ? "Edit Membership Plan" : "Create New Plan"} width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Plan Name">
            <Input
              required
              placeholder="e.g. Basic, Pro, Festive VIP"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Plan Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Billing Duration (Days)">
            <Input
              type="number"
              min="1"
              required
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
            />
          </Field>
          <Field label="Base Price (₹)">
            <Input
              type="number"
              min="0"
              required
              placeholder="e.g. 1500"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </Field>
        </div>

        {/* Discount Offer Group */}
        <div className="rounded border border-line bg-paper p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-primary-700 flex items-center gap-1">
              <Tag size={14} /> Discount & Promotional Offer
            </p>
            {form.discountPercent > 0 && form.price && (
              <span className="text-xs font-semibold text-emerald-700">
                Effective Price: ₹{discountedPrice.toLocaleString()}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Discount Percentage (%)">
              <Input
                type="number"
                min="0"
                max="100"
                placeholder="0 - 100%"
                value={form.discountPercent}
                onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
              />
            </Field>
            <Field label="Offer Promo Title">
              <Input
                placeholder="e.g. Festival Special 20% OFF"
                value={form.discountOffer}
                onChange={(e) => setForm({ ...form, discountOffer: e.target.value })}
              />
            </Field>
          </div>

          {Number(form.discountPercent) > 0 && (
            <>
              <Field label="Discount Target Audience">
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label
                    className={`flex items-center gap-2 rounded-lg border p-2.5 cursor-pointer text-xs font-semibold transition-all ${
                      form.discountTargetType === "everyone"
                        ? "border-primary-600 bg-primary-50/20 text-ink"
                        : "border-line bg-paper text-ink-soft hover:bg-neutral-100"
                    }`}
                  >
                    <input
                      type="radio"
                      name="discountTargetType"
                      checked={form.discountTargetType === "everyone"}
                      onChange={() => setForm({ ...form, discountTargetType: "everyone" })}
                      className="accent-primary-600"
                    />
                    Everyone (All Members)
                  </label>
                  <label
                    className={`flex items-center gap-2 rounded-lg border p-2.5 cursor-pointer text-xs font-semibold transition-all ${
                      form.discountTargetType === "selected"
                        ? "border-primary-600 bg-primary-50/20 text-ink"
                        : "border-line bg-paper text-ink-soft hover:bg-neutral-100"
                    }`}
                  >
                    <input
                      type="radio"
                      name="discountTargetType"
                      checked={form.discountTargetType === "selected"}
                      onChange={() => setForm({ ...form, discountTargetType: "selected" })}
                      className="accent-primary-600"
                    />
                    Selected Member(s) Only
                  </label>
                </div>
              </Field>

              {form.discountTargetType === "selected" && (
                <MemberSelector
                  members={members}
                  selectedIds={form.discountTargetMembers}
                  onChange={(ids) => setForm({ ...form, discountTargetMembers: ids })}
                />
              )}
            </>
          )}

          <Field label="Claim Offer By Date (Expiry Date)">
            <Input
              type="date"
              value={form.offerExpiryDate}
              onChange={(e) => setForm({ ...form, offerExpiryDate: e.target.value })}
            />
          </Field>
        </div>

        <Field label="Plan Description / Features (optional)">
          <Input
            placeholder="e.g. Full gym access + free cardio trainer consultation"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>

        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} {isEdit ? "Save Changes" : "Create Plan"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
