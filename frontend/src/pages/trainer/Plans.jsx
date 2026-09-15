import { useEffect, useState } from "react";
import { Tag, Users, CheckCircle, Clock } from "lucide-react";
import { getAllPlans, getAllMembers } from "../../api/endpoints";
import { PageHeader, Card, Badge, Spinner, Alert, EmptyState } from "../../components/ui";
import { getOfferClaimStatus } from "../admin/Plans";

export default function TrainerPlans() {
  const [plans, setPlans] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      getAllPlans().catch(() => []),
      getAllMembers().catch(() => []),
    ])
      .then(([p, m]) => {
        setPlans(Array.isArray(p) ? p : []);
        setMembers(Array.isArray(m) ? m : []);
      })
      .catch(() => setError("Failed to load membership plans roster."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Staff Directory"
        title="Membership Plans & Special Offers"
      />

      <p className="mb-6 text-sm text-ink-soft">
        Read-only catalog of gym membership packages, active promotional discounts, and enrolled member counts.
      </p>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
          <Spinner /> Loading membership packages…
        </div>
      ) : plans.length === 0 ? (
        <EmptyState title="No membership plans configured" body="Check back later after admin configures plans." />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const enrolledCount = members.filter(
              (m) => (m.planId?._id || m.planId) === p._id
            ).length;
            const claimStatus = getOfferClaimStatus(p);
            const discountedPrice = claimStatus.hasDiscount
              ? Math.round(p.price * (1 - p.discountPercent / 100))
              : p.price;

            return (
              <Card key={p._id} className="p-5 flex flex-col justify-between">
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

                  {/* Price info */}
                  <div className="mt-4 border-b border-line pb-3">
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
                            <Tag size={12} /> {p.discountOffer || "Special Promotional Discount"}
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
                    <p className="mt-1 text-xs text-ink-faint">Billing Term: {p.duration} Days</p>
                  </div>

                  {/* Usage */}
                  <div className="mt-4 rounded-lg bg-paper/60 p-3 text-xs flex items-center justify-between border border-line">
                    <span className="text-ink-soft flex items-center gap-1.5 font-medium">
                      <Users size={14} className="text-primary-600" /> Enrolled Gym Members:
                    </span>
                    <span className="font-sans font-semibold text-ink text-sm">{enrolledCount} members</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
