import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAllMembers, getAllTrainers, getAllPayments } from "../../api/endpoints";
import { PageHeader, StatCard, Card, Badge, Alert } from "../../components/ui";
import { DollarSign, TrendingUp, Clock, ArrowUpRight } from "lucide-react";

export default function Overview() {
  const [members, setMembers] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      getAllMembers(),
      getAllTrainers(),
      getAllPayments().catch(() => []),
    ])
      .then(([m, t, p]) => {
        setMembers(Array.isArray(m) ? m : []);
        setTrainers(Array.isArray(t) ? t : []);
        setPayments(Array.isArray(p) ? p : []);
      })
      .catch(() => setErr("Some figures couldn't be loaded."));
  }, []);

  const active = members.filter((m) => m.status === "active").length;
  const expired = members.length - active;

  // Financial Calculations
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const totalRevenue = useMemo(() => {
    return payments
      .filter((p) => p.status !== "pending")
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  const thisMonthIncome = useMemo(() => {
    return payments
      .filter((p) => {
        if (p.status === "pending") return false;
        const d = new Date(p.createdAt || p.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments, currentMonth, currentYear]);

  const pendingAmount = useMemo(() => {
    const pendingPaymentsSum = payments
      .filter((p) => p.status === "pending")
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    // Calculate potential pending revenue from expired members
    const expiredMembersValue = members
      .filter((m) => m.status === "expired" && m.planId?.price)
      .reduce((sum, m) => sum + (m.planId.price || 0), 0);

    return pendingPaymentsSum + expiredMembersValue;
  }, [payments, members]);

  // Generate 6 Month Breakdown Chart Data
  const monthlyChartData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const mIdx = d.getMonth();
      const yVal = d.getFullYear();
      const label = d.toLocaleString("default", { month: "short" });

      const income = payments
        .filter((p) => {
          if (p.status === "pending") return false;
          const pd = new Date(p.createdAt || p.date);
          return pd.getMonth() === mIdx && pd.getFullYear() === yVal;
        })
        .reduce((sum, p) => sum + (p.amount || 0), 0);

      months.push({ label, year: yVal, income });
    }
    const maxVal = Math.max(...months.map((m) => m.income), 1000);
    return months.map((m) => ({
      ...m,
      heightPct: Math.round((m.income / maxVal) * 100),
    }));
  }, [payments, currentMonth, currentYear]);

  // Payment Method Breakdown
  const methodStats = useMemo(() => {
    const stats = { upi: 0, card: 0, cash: 0 };
    payments.forEach((p) => {
      const m = (p.method || "").toLowerCase();
      if (stats[m] !== undefined) {
        stats[m] += p.amount || 0;
      }
    });
    const total = Object.values(stats).reduce((a, b) => a + b, 0) || 1;
    return {
      upi: { amount: stats.upi, pct: Math.round((stats.upi / total) * 100) },
      card: { amount: stats.card, pct: Math.round((stats.card / total) * 100) },
      cash: { amount: stats.cash, pct: Math.round((stats.cash / total) * 100) },
    };
  }, [payments]);

  const recent = [...members]
    .sort((a, b) => new Date(b.joinDate) - new Date(a.joinDate))
    .slice(0, 5);

  return (
    <div>
      <PageHeader eyebrow="Front desk" title="Overview" />

      {err && <Alert className="mb-4">{err}</Alert>}

      {/* Top Membership & Staff Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total members" value={members.length} tone="primary" />
        <StatCard label="Active memberships" value={active} sub={`${expired} expired`} />
        <StatCard label="Trainers on staff" value={trainers.length} />
        <StatCard
          label="Trainer load"
          value={trainers.length ? Math.round(members.length / trainers.length) : "—"}
          sub="members per trainer"
        />
      </div>

      {/* Financial Overview Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded border border-line bg-white p-5">
          <div className="flex items-center justify-between text-ink-faint">
            <span className="text-[12px] font-medium uppercase tracking-wide">Income this month</span>
            <TrendingUp size={18} className="text-success-600" />
          </div>
          <p className="mt-2 font-display text-[32px] font-semibold text-success-600 leading-none">
            ₹{thisMonthIncome.toLocaleString()}
          </p>
          <p className="mt-2 border-t border-line pt-2 text-xs text-ink-faint">
            Current billing cycle
          </p>
        </div>

        <div className="rounded border border-line bg-white p-5">
          <div className="flex items-center justify-between text-ink-faint">
            <span className="text-[12px] font-medium uppercase tracking-wide">Pending / Due</span>
            <Clock size={18} className="text-primary-600" />
          </div>
          <p className="mt-2 font-display text-[32px] font-semibold text-primary-600 leading-none">
            ₹{pendingAmount.toLocaleString()}
          </p>
          <p className="mt-2 border-t border-line pt-2 text-xs text-ink-faint">
            Uncollected & expired dues
          </p>
        </div>

        <div className="rounded border border-line bg-white p-5">
          <div className="flex items-center justify-between text-ink-faint">
            <span className="text-[12px] font-medium uppercase tracking-wide">Total Revenue</span>
            <DollarSign size={18} className="text-steel-600" />
          </div>
          <p className="mt-2 font-display text-[32px] font-semibold text-ink leading-none">
            ₹{totalRevenue.toLocaleString()}
          </p>
          <p className="mt-2 border-t border-line pt-2 text-xs text-ink-faint">
            All-time collected income
          </p>
        </div>
      </div>

      {/* Income Analytics Chart & Method Breakdown */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Monthly Bar Chart */}
        <Card className="p-6 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
            <div>
              <h2 className="font-display text-base font-semibold uppercase tracking-wide text-ink">
                Monthly Income Trend
              </h2>
              <p className="text-[13px] text-ink-soft">Revenue collected over the past 6 months</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
              ₹{thisMonthIncome.toLocaleString()} this month
            </span>
          </div>

          {/* Bar Chart Container */}
          <div className="flex h-52 items-end justify-between gap-4 pt-4 px-2">
            {monthlyChartData.map((item, idx) => (
              <div key={idx} className="group relative flex flex-1 flex-col items-center h-full justify-end">
                {/* Tooltip */}
                <div className="absolute -top-9 hidden rounded bg-iron-900 px-2 py-1 text-[11px] font-semibold text-white shadow group-hover:block z-10 whitespace-nowrap">
                  ₹{item.income.toLocaleString()}
                </div>

                {/* Bar */}
                <div className="w-full max-w-[48px] flex-1 flex items-end bg-black/[0.03] rounded-t">
                  <div
                    style={{ height: `${Math.max(item.heightPct, item.income > 0 ? 8 : 2)}%` }}
                    className={`w-full rounded-t transition-all duration-300 ${
                      idx === monthlyChartData.length - 1
                        ? "bg-primary-600 group-hover:bg-primary-700"
                        : "bg-iron-600 group-hover:bg-iron-800"
                    }`}
                  />
                </div>

                {/* Month Label */}
                <p className="mt-2 text-xs font-medium text-ink-soft">{item.label}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Payment Methods Distribution */}
        <Card className="p-6">
          <div className="mb-4 border-b border-line pb-3">
            <h2 className="font-display text-base font-semibold uppercase tracking-wide text-ink">
              Payment Breakdown
            </h2>
            <p className="text-[13px] text-ink-soft">Collection by payment channel</p>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-[13px] font-medium mb-1">
                <span className="text-ink">UPI</span>
                <span className="text-ink-soft">₹{methodStats.upi.amount.toLocaleString()} ({methodStats.upi.pct}%)</span>
              </div>
              <div className="h-2 w-full rounded bg-black/[0.05]">
                <div className="h-2 rounded bg-primary-600" style={{ width: `${methodStats.upi.pct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[13px] font-medium mb-1">
                <span className="text-ink">Card</span>
                <span className="text-ink-soft">₹{methodStats.card.amount.toLocaleString()} ({methodStats.card.pct}%)</span>
              </div>
              <div className="h-2 w-full rounded bg-black/[0.05]">
                <div className="h-2 rounded bg-steel-600" style={{ width: `${methodStats.card.pct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[13px] font-medium mb-1">
                <span className="text-ink">Cash</span>
                <span className="text-ink-soft">₹{methodStats.cash.amount.toLocaleString()} ({methodStats.cash.pct}%)</span>
              </div>
              <div className="h-2 w-full rounded bg-black/[0.05]">
                <div className="h-2 rounded bg-success-600" style={{ width: `${methodStats.cash.pct}%` }} />
              </div>
            </div>

            <div className="mt-6 border-t border-line pt-4 text-center">
              <Link
                to="/admin/payments"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary-600 hover:text-primary-700"
              >
                Go to Billing & Payments <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </Card>
      </div>

      {/* Recently Joined Members */}
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink">Recently joined</h2>
          <Link to="/admin/members" className="text-[13px] font-medium text-primary-600 hover:text-primary-700">
            View all members →
          </Link>
        </div>
        <Card>
          {recent.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-ink-soft">No members yet.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {recent.map((m, i) => (
                  <tr key={m._id} className={i !== recent.length - 1 ? "border-b border-line" : ""}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{m.userId?.name}</p>
                      <p className="text-xs text-ink-faint">{m.userId?.email}</p>
                    </td>
                    <td className="px-5 py-3 text-ink-soft">{m.phone}</td>
                    <td className="px-5 py-3 text-ink-soft">
                      {m.joinDate ? new Date(m.joinDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Badge tone={m.status === "active" ? "success" : "neutral"}>{m.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      {/* Quick Action Navigation */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link to="/admin/members">
          <Card className="p-5 transition-colors hover:border-primary-300">
            <p className="font-display text-base font-semibold text-ink">Add a member</p>
            <p className="mt-1 text-[13px] text-ink-soft">Register someone new and assign a plan.</p>
          </Card>
        </Link>
        <Link to="/admin/payments">
          <Card className="p-5 transition-colors hover:border-primary-300">
            <p className="font-display text-base font-semibold text-ink">Record a payment</p>
            <p className="mt-1 text-[13px] text-ink-soft">Log a payment and pull up the invoice.</p>
          </Card>
        </Link>
        <Link to="/admin/attendance">
          <Card className="p-5 transition-colors hover:border-primary-300">
            <p className="font-display text-base font-semibold text-ink">Mark attendance</p>
            <p className="mt-1 text-[13px] text-ink-soft">Check someone in for today.</p>
          </Card>
        </Link>
      </div>
    </div>
  );
}
