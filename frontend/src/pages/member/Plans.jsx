import { useEffect, useState } from "react";
import { Tag, CreditCard, CheckCircle, Sparkles, Clock } from "lucide-react";
import { getAllPlans, getMyProfile, renewMyMembership } from "../../api/endpoints";
import { PageHeader, Card, Badge, Button, Spinner, Alert, Modal, Field, Select } from "../../components/ui";
import { getOfferClaimStatus } from "../admin/Plans";

export default function MemberPlans() {
  const [plans, setPlans] = useState([]);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPlan, setSelectedPlan] = useState(null); // plan object to claim/renew
  const [payMethod, setPayMethod] = useState("upi");
  const [renewing, setRenewing] = useState(false);
  const [renewError, setRenewError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadData = () => {
    setLoading(true);
    Promise.all([
      getAllPlans().catch(() => []),
      getMyProfile().catch(() => null),
    ])
      .then(([p, prof]) => {
        setPlans(Array.isArray(p) ? p.filter((x) => x.status === "active") : []);
        setMember(prof?.member || null);
      })
      .catch(() => setError("Failed to load membership packages."))
      .finally(() => setLoading(false));
  };

  useEffect(loadData, []);

  const [claimResultModal, setClaimResultModal] = useState(null); // popup details on successful claim

  const handleClaimRenew = async () => {
    if (!selectedPlan) return;
    setRenewing(true);
    setRenewError("");
    try {
      const res = await renewMyMembership(payMethod, selectedPlan._id);
      setSelectedPlan(null);
      setClaimResultModal({
        isDiscounted: res.claimDetails?.isDiscounted || selectedPlan.discountPercent > 0,
        discountPercent: res.claimDetails?.discountPercent || selectedPlan.discountPercent,
        originalPrice: res.claimDetails?.originalPrice || selectedPlan.price,
        effectivePrice: res.claimDetails?.effectivePrice || Math.round(selectedPlan.price * (1 - (selectedPlan.discountPercent || 0)/100)),
        savingsAmount: res.claimDetails?.savingsAmount || (selectedPlan.discountPercent > 0 ? selectedPlan.price - Math.round(selectedPlan.price * (1 - selectedPlan.discountPercent/100)) : 0),
        planName: selectedPlan.name,
        expiryDate: res.claimDetails?.expiryDate || res.member?.expiryDate,
        message: res.message
      });
      loadData();
    } catch (err) {
      setRenewError(err?.response?.data?.message || "Failed to complete subscription payment.");
    } finally {
      setRenewing(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="My Account"
        title="Membership Plans & Special Offers"
      />

      {successMsg && <Alert tone="primary" className="mb-4">{successMsg}</Alert>}
      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
          <Spinner /> Loading membership packages and offers…
        </div>
      ) : plans.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-soft">No active plans available right now.</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const isCurrentPlan = (member?.planId?._id || member?.planId) === p._id;
            const claimStatus = getOfferClaimStatus(p, member?._id);
            const discountedPrice = claimStatus.hasDiscount
              ? Math.round(p.price * (1 - p.discountPercent / 100))
              : p.price;

            // Calculate expiry status for member
            const now = new Date();
            const expiry = member?.expiryDate ? new Date(member.expiryDate) : null;
            let daysLeft = null;
            let isExpiringSoon = false;
            let isExpired = false;

            if (expiry) {
              const diffTime = expiry.getTime() - now.getTime();
              daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              if (daysLeft <= 7 || now >= expiry) {
                isExpiringSoon = true;
              }
              if (now > expiry) {
                isExpired = true;
              }
            } else {
              isExpiringSoon = true;
            }

            return (
              <Card
                key={p._id}
                className={`p-5 flex flex-col justify-between transition-all ${
                  isCurrentPlan
                    ? "border-2 border-primary-600 bg-primary-50/10 shadow-md"
                    : "hover:border-primary-300"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-sans text-lg font-bold tracking-tight text-ink flex items-center gap-1.5">
                        {p.name}
                        {claimStatus.hasDiscount && <Sparkles size={16} className="text-rose-500 fill-rose-500 animate-pulse" />}
                      </h3>
                      {p.description && (
                        <p className="mt-1 text-xs text-ink-faint line-clamp-2">{p.description}</p>
                      )}
                    </div>
                    {isCurrentPlan ? (
                      <Badge tone="primary">Current Plan</Badge>
                    ) : (
                      claimStatus.hasDiscount && <Badge tone="danger">Special Offer</Badge>
                    )}
                  </div>

                  {/* Pricing Display */}
                  <div className="mt-4 border-b border-line pb-4">
                    {isCurrentPlan ? (
                      <div className="space-y-2.5">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Subscribed Plan Base Price</p>
                          <p className="font-sans text-2xl font-bold tracking-tight text-ink">
                            ₹{p.price.toLocaleString()}
                            <span className="text-xs font-normal text-ink-faint"> / {p.duration} days</span>
                          </p>
                        </div>

                        {claimStatus.hasDiscount ? (
                          <div className="rounded-lg border border-rose-200 bg-rose-50/80 p-2.5 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-rose-700 flex items-center gap-1">
                                <Tag size={12} /> {p.discountOffer || "Special Renewal Discount"}
                              </span>
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                {p.discountPercent}% OFF
                              </span>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-sans text-lg font-bold tracking-tight text-primary-700">
                                Renewal Rate: ₹{discountedPrice.toLocaleString()}
                              </span>
                              <span className="text-xs text-ink-faint line-through">₹{p.price.toLocaleString()}</span>
                            </div>
                            <p className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                              <Clock size={11} /> {claimStatus.label}
                            </p>
                          </div>
                        ) : claimStatus.isExpired ? (
                          <p className="text-xs font-medium text-neutral-500 flex items-center gap-1">
                            <Clock size={12} /> Previous offer ({p.discountPercent}% OFF) expired
                          </p>
                        ) : null}
                      </div>
                    ) : claimStatus.hasDiscount ? (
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
                            <Tag size={12} /> {p.discountOffer || "Limited Time Promotional Discount"}
                          </p>
                          <p className="text-[11px] font-bold text-rose-700 flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded w-fit mt-0.5">
                            <Clock size={11} /> {claimStatus.label}
                          </p>
                        </div>
                      </div>
                    ) : claimStatus.isExpired ? (
                      <div>
                        <p className="font-sans text-2xl font-bold tracking-tight text-ink">
                          ₹{p.price.toLocaleString()}
                          <span className="text-xs font-normal text-ink-faint"> / {p.duration} days</span>
                        </p>
                        <p className="mt-1 text-xs font-semibold text-neutral-500 flex items-center gap-1">
                          <Clock size={12} /> Offer Expired ({p.discountPercent}% OFF ended)
                        </p>
                      </div>
                    ) : (
                      <p className="font-sans text-2xl font-bold tracking-tight text-ink">
                        ₹{p.price.toLocaleString()}
                        <span className="text-xs font-normal text-ink-faint"> / {p.duration} days</span>
                      </p>
                    )}
                    <p className="mt-1.5 text-xs text-ink-faint">Duration: {p.duration} Days Unlimited Access</p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-line">
                  {isCurrentPlan ? (
                    isExpiringSoon ? (
                      <Button
                        className="w-full"
                        variant={claimStatus.hasDiscount ? "primary" : "secondary"}
                        onClick={() => setSelectedPlan(p)}
                      >
                        <CreditCard size={15} />
                        {isExpired ? "Renew Expired Membership" : "Renew Current Plan"}
                      </Button>
                    ) : (
                      <div className="space-y-1 text-center">
                        <Button
                          className="w-full opacity-70 cursor-not-allowed"
                          variant="secondary"
                          disabled
                        >
                          <CheckCircle size={15} className="text-emerald-600" />
                          Plan Active ({daysLeft} Days Left)
                        </Button>
                        <p className="text-[11px] text-ink-faint">
                          Renewal unlocks when membership is within 7 days of expiry
                        </p>
                      </div>
                    )
                  ) : (
                    <Button
                      className="w-full"
                      variant={claimStatus.hasDiscount ? "primary" : "secondary"}
                      onClick={() => setSelectedPlan(p)}
                    >
                      <CreditCard size={15} />
                      {claimStatus.hasDiscount ? "Claim Offer & Switch Plan" : "Switch to Plan"}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Claim / Renew Modal */}
      {selectedPlan && (() => {
        const modalClaimStatus = getOfferClaimStatus(selectedPlan, member?._id);
        return (
          <Modal open onClose={() => setSelectedPlan(null)} title={`Subscribe / Renew — ${selectedPlan.name}`} width="max-w-md">
            <div className="space-y-4">
              {renewError && <Alert>{renewError}</Alert>}
              <div className="rounded-lg border border-line bg-paper p-4 text-xs space-y-1.5">
                <p className="font-semibold text-sm text-ink">{selectedPlan.name}</p>
                <p className="text-ink-soft">
                  Duration: <span className="font-semibold text-ink">{selectedPlan.duration} Days</span>
                </p>
                {modalClaimStatus.hasDiscount ? (
                  <div className="pt-1 border-t border-line mt-1">
                    <p className="text-rose-600 font-medium">{selectedPlan.discountOffer || "Promotional Discount Applied"}</p>
                    <p className="text-sm font-bold text-primary-700">
                      Final Price: ₹{Math.round(selectedPlan.price * (1 - selectedPlan.discountPercent / 100)).toLocaleString()}{" "}
                      <span className="text-xs font-normal text-ink-faint line-through">₹{selectedPlan.price.toLocaleString()}</span>
                    </p>
                  </div>
                ) : (
                  <p className="text-sm font-bold text-ink">Price: ₹{selectedPlan.price.toLocaleString()}</p>
                )}
              </div>

            <Field label="Select Payment Method">
              <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                <option value="upi">UPI / QR Code</option>
                <option value="card">Credit / Debit Card</option>
                <option value="netbanking">Net Banking</option>
                <option value="cash">Cash at Front Desk</option>
              </Select>
            </Field>

            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <Button variant="secondary" onClick={() => setSelectedPlan(null)}>
                Cancel
              </Button>
              <Button disabled={renewing} onClick={handleClaimRenew}>
                {renewing && <Spinner />} Confirm & Pay
              </Button>
            </div>
          </div>
        </Modal>
        );
      })()}

      {/* Claim Success Notification Popup Modal */}
      {claimResultModal && (
        <Modal open onClose={() => setClaimResultModal(null)} title={claimResultModal.isDiscounted ? "🎉 Discount Claimed!" : "✅ Membership Activated"} width="max-w-md">
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              {claimResultModal.isDiscounted ? (
                <Sparkles size={28} className="animate-bounce text-rose-600 fill-rose-500" />
              ) : (
                <CheckCircle size={28} />
              )}
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-ink">
                {claimResultModal.isDiscounted ? "Promotional Discount Claimed!" : "Membership Successfully Activated"}
              </h3>
              <p className="text-xs text-ink-soft">
                {claimResultModal.message}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-paper p-4 text-left text-xs space-y-2">
              <div className="flex justify-between border-b border-line pb-2">
                <span className="text-ink-faint">Plan Name</span>
                <span className="font-bold text-ink">{claimResultModal.planName}</span>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <span className="text-ink-faint">Pricing Type</span>
                <span className={`font-bold ${claimResultModal.isDiscounted ? "text-rose-600" : "text-ink"}`}>
                  {claimResultModal.isDiscounted ? `${claimResultModal.discountPercent}% Discounted Price` : "Standard Price"}
                </span>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <span className="text-ink-faint">Amount Paid</span>
                <span className="font-bold text-emerald-700 text-sm">₹{claimResultModal.effectivePrice?.toLocaleString()}</span>
              </div>
              {claimResultModal.isDiscounted && (
                <div className="flex justify-between border-b border-line pb-2 text-rose-700 bg-rose-50/60 p-2 rounded">
                  <span className="font-medium">Total Saved</span>
                  <span className="font-bold">₹{claimResultModal.savingsAmount?.toLocaleString()}</span>
                </div>
              )}
              {claimResultModal.expiryDate && (
                <div className="flex justify-between pt-1">
                  <span className="text-ink-faint">Valid Until</span>
                  <span className="font-semibold text-ink">
                    {new Date(claimResultModal.expiryDate).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric"
                    })}
                  </span>
                </div>
              )}
            </div>

            <Button className="w-full mt-2" onClick={() => setClaimResultModal(null)}>
              Got it, Thank You!
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
