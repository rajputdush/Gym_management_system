import { useEffect, useState } from "react";
import { Download, AlertTriangle, CreditCard, Lock } from "lucide-react";
import { getMyProfile, renewMyMembership, invoiceUrl } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { PageHeader, Card, Badge, StatCard, Button, Spinner, Alert, Modal, Field, Select } from "../../components/ui";

export default function MemberOverview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [payModal, setPayModal] = useState(false);
  const [showExpiredPopUp, setShowExpiredPopUp] = useState(false);
  const [method, setMethod] = useState("upi");
  const [renewing, setRenewing] = useState(false);
  const [renewError, setRenewError] = useState("");
  const [renewSuccess, setRenewSuccess] = useState("");

  const loadProfile = () => {
    getMyProfile()
      .then((res) => {
        setData(res);
        const m = res?.member;
        if (m) {
          const now = new Date();
          const exp = m.expiryDate ? new Date(m.expiryDate) : null;
          const expired = m.status === "expired" || (exp && now > exp);
          if (expired && m.status !== "inactive") {
            setShowExpiredPopUp(true);
          }
        }
      })
      .catch(() =>
        setError("Couldn't load your account — make sure GET /me is wired up on the backend.")
      );
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const member = data?.member;
  const payment = data?.payment;
  const attendence = data?.attendence;

  const now = new Date();
  const expiry = member?.expiryDate ? new Date(member.expiryDate) : null;
  const isExpired = member?.status === "expired" || (expiry ? now > expiry : false);
  const isFrozen = member?.status === "frozen";
  const gracePeriodEnd = expiry ? new Date(expiry.getTime() + 3 * 24 * 60 * 60 * 1000) : null;
  const inGracePeriod = isExpired && gracePeriodEnd && now <= gracePeriodEnd && member?.status !== "inactive";

  const handleRenew = async () => {
    setRenewing(true);
    setRenewError("");
    try {
      await renewMyMembership(method);
      setRenewSuccess("Membership successfully renewed!");
      setPayModal(false);
      setShowExpiredPopUp(false);
      loadProfile();
    } catch (err) {
      setRenewError(err?.response?.data?.message || "Failed to renew membership.");
    } finally {
      setRenewing(false);
    }
  };

  return (
    <div>
      <PageHeader eyebrow="My account" title={`Hey, ${user?.name?.split(" ")[0] || ""}`} />

      {error && <Alert>{error}</Alert>}
      {renewSuccess && <Alert tone="primary" className="mb-4">{renewSuccess}</Alert>}

      {/* Frozen Membership Warning Banner */}
      {isFrozen && (
        <div className="mb-6 rounded-lg border border-blue-300 bg-blue-50 p-4 text-blue-900 shadow-sm">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 text-blue-600 flex-shrink-0" />
            <div>
              <h4 className="font-display font-semibold text-sm uppercase tracking-wide text-blue-900">
                Membership Frozen (Paused)
              </h4>
              <p className="mt-1 text-xs text-blue-800">
                Your membership is currently frozen. Facility check-in, group class scheduling, and gym activities are temporarily paused. If you wish to unfreeze your membership, please contact gym administration.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Expired Grace Period Banner */}
      {inGracePeriod && !isFrozen && (
        <div className="mb-6 rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600 flex-shrink-0" />
              <div>
                <h4 className="font-display font-semibold text-sm uppercase tracking-wide text-amber-900">
                  Membership Expired — Action Required
                </h4>
                <p className="mt-1 text-xs text-amber-800">
                  Your membership expired on {expiry?.toLocaleDateString()}. Please pay now to renew before{" "}
                  <span className="font-semibold">{gracePeriodEnd?.toLocaleDateString()}</span>. If not renewed within 3 days of expiry, your account automatically becomes inactive and only an Admin can reactivate it.
                </p>
              </div>
            </div>
            <Button onClick={() => setPayModal(true)}>
              <CreditCard size={15} /> Pay Now to Activate
            </Button>
          </div>
        </div>
      )}

      {!data && !error ? (
        <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
          <Spinner /> Loading your account…
        </div>
      ) : member ? (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Account Status"
              value={isFrozen ? "Frozen" : member.status === "active" ? (isExpired ? "Expired" : "Active") : member.status.toUpperCase()}
              tone={isFrozen ? "neutral" : member.status === "active" ? (isExpired ? "steel" : "primary") : "ink"}
            />
            <StatCard
              label="Membership Expires"
              value={member.expiryDate ? new Date(member.expiryDate).toLocaleDateString() : "—"}
              sub={isExpired ? "Expired" : isFrozen ? "Paused" : "Active"}
            />
            <StatCard label="Today" value={attendence?.status ? attendence.status : "Not marked"} />
            <StatCard label="Last payment" value={payment ? `₹${payment.amount}` : "—"} sub={payment?.status} />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-base font-semibold text-ink">My plan</h2>
                {!isFrozen && (
                  <Button size="sm" variant="secondary" onClick={() => setPayModal(true)}>
                    Renew Plan
                  </Button>
                )}
              </div>
              <div className="space-y-2 text-[13px]">
                <Row label="Plan" value={member.planId?.name || "Not assigned"} />
                <Row label="Price" value={member.planId ? `₹${member.planId.price}` : "—"} />
                <Row label="Duration" value={member.planId ? `${member.planId.duration} days` : "—"} />
                <Row label="Phone on file" value={member.phone} />
                <Row
                  label="Trainer(s)"
                  value={
                    member.assignedTrainer?.length
                      ? member.assignedTrainer.map((t) => t.userId?.name).filter(Boolean).join(", ")
                      : "Unassigned"
                  }
                />
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="font-display text-base font-semibold text-ink">Payment & invoice</h2>
              {payment ? (
                <div className="mt-3 space-y-2 text-[13px]">
                  <Row label="Amount" value={`₹${payment.amount}`} />
                  <Row label="Method" value={payment.method?.toUpperCase()} />
                  <Row label="Status" value={<Badge tone={payment.status === "paid" ? "success" : "neutral"}>{payment.status}</Badge>} />
                  <Button
                    className="mt-3 w-full"
                    variant="secondary"
                    onClick={() => window.open(invoiceUrl(payment._id), "_blank")}
                  >
                    <Download size={15} /> Download invoice
                  </Button>
                </div>
              ) : (
                <p className="mt-3 text-[13px] text-ink-soft">No payment on file yet.</p>
              )}
            </Card>
          </div>
        </>
      ) : null}

      {/* Automatic Login Pop-Up Notification Modal for Expired Members */}
      {showExpiredPopUp && member?.planId && (
        <Modal open onClose={() => setShowExpiredPopUp(false)} title="⚠️ Membership Expired — Renewal Required" width="max-w-md">
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
              <p className="font-semibold text-sm text-amber-900">Please Renew Your Membership</p>
              <p>
                Your membership for <span className="font-bold">{member.planId.name}</span> expired on{" "}
                <span className="font-bold">{expiry?.toLocaleDateString()}</span>.
              </p>
              <p className="text-amber-800">
                You are currently in the 3-day grace period. If you do not pay to renew your membership before{" "}
                <span className="font-bold">{gracePeriodEnd?.toLocaleDateString()}</span>, your account will automatically become <span className="font-bold text-red-600">Inactive</span> and you will not be able to log in. After that, only an Admin can reactivate your account.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setShowExpiredPopUp(false)}>
                Remind Me Later
              </Button>
              <Button onClick={() => { setShowExpiredPopUp(false); setPayModal(true); }}>
                <CreditCard size={15} /> Pay Now to Renew
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Pay Now to Activate / Renew Modal */}
      {payModal && member?.planId && (
        <Modal open onClose={() => setPayModal(false)} title="Renew Membership Plan" width="max-w-md">
          <div className="space-y-4">
            {renewError && <Alert>{renewError}</Alert>}
            <div className="rounded border border-line bg-paper p-3 text-xs space-y-1">
              <p className="text-ink-soft"><span className="font-medium text-ink">Plan:</span> {member.planId.name}</p>
              <p className="text-ink-soft"><span className="font-medium text-ink">Price:</span> ₹{member.planId.price}</p>
              <p className="text-ink-soft"><span className="font-medium text-ink">Duration:</span> {member.planId.duration} Days</p>
            </div>
            <Field label="Select Payment Method">
              <Select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="upi">UPI / QR Code</option>
                <option value="card">Credit / Debit Card</option>
                <option value="netbanking">Net Banking</option>
                <option value="cash">Cash at Front Desk</option>
              </Select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setPayModal(false)}>
                Cancel
              </Button>
              <Button disabled={renewing} onClick={handleRenew}>
                {renewing && <Spinner />} Confirm Payment (₹{member.planId.price})
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-line py-2 last:border-0">
      <span className="text-ink-soft">{label}</span>
      <span className="font-medium text-ink">{value ?? "—"}</span>
    </div>
  );
}
