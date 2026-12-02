import { useEffect, useState } from "react";
import { User, Mail, Phone, Shield, Calendar, Dumbbell, Tag, HeartPulse, QrCode, DollarSign, Award, CheckCircle, Clock } from "lucide-react";
import { getMyProfile } from "../api/endpoints";
import { Modal, Badge, Spinner, Alert, Card } from "./ui";

export function MyProfileModal({ open, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setLoading(true);
      setError("");
      getMyProfile()
        .then((data) => setProfile(data))
        .catch(() => setError("Failed to load your profile details."))
        .finally(() => setLoading(false));
    }
  }, [open]);

  if (!open) return null;

  const userDetails = profile?.userDetails;
  const member = profile?.member;
  const trainer = profile?.trainer;
  const role = userDetails?.role;

  const formatDate = (d) => {
    if (!d) return "N/A";
    return new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="My Account Profile" width="max-w-xl">
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-soft">
          <Spinner /> Loading profile details…
        </div>
      ) : error ? (
        <Alert>{error}</Alert>
      ) : userDetails ? (
        <div className="space-y-5">
          {/* Header Badge & Profile Summary */}
          <div className="flex items-center gap-4 rounded-lg border border-line bg-paper/60 p-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-xl font-bold text-white shadow-sm">
              {userDetails.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-lg font-bold text-ink truncate">{userDetails.name}</h3>
                <Badge tone={role === "admin" ? "primary" : role === "trainer" ? "steel" : "success"}>
                  {role?.toUpperCase()}
                </Badge>
              </div>
              <p className="text-xs text-ink-soft flex items-center gap-1 mt-0.5">
                <Mail size={12} /> {userDetails.email}
              </p>
            </div>
          </div>

          {/* Account Overview Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-line bg-white p-3 space-y-1">
              <span className="text-[11px] font-semibold text-ink-faint uppercase tracking-wider flex items-center gap-1">
                <User size={12} /> Full Name
              </span>
              <p className="font-semibold text-ink text-sm">{userDetails.name}</p>
            </div>

            <div className="rounded-lg border border-line bg-white p-3 space-y-1">
              <span className="text-[11px] font-semibold text-ink-faint uppercase tracking-wider flex items-center gap-1">
                <Mail size={12} /> Email Address
              </span>
              <p className="font-semibold text-ink text-sm truncate">{userDetails.email}</p>
            </div>

            <div className="rounded-lg border border-line bg-white p-3 space-y-1">
              <span className="text-[11px] font-semibold text-ink-faint uppercase tracking-wider flex items-center gap-1">
                <Phone size={12} /> Phone Number
              </span>
              <p className="font-semibold text-ink text-sm">
                {member?.phone || trainer?.phone || "N/A (Admin)"}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-white p-3 space-y-1">
              <span className="text-[11px] font-semibold text-ink-faint uppercase tracking-wider flex items-center gap-1">
                <Calendar size={12} /> Account Created / Joined
              </span>
              <p className="font-semibold text-ink text-sm">
                {formatDate(member?.joinDate || trainer?.joinDate || userDetails?.createdAt)}
              </p>
            </div>
          </div>

          {/* Role-Specific Profile Details */}
          {role === "member" && member && (
            <div className="rounded-lg border border-line bg-white p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary-700 flex items-center gap-1.5 border-b border-line pb-2">
                <Dumbbell size={14} /> Membership Subscription Details
              </h4>
              
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-ink-faint font-medium">Subscription Status:</span>
                  <div className="mt-0.5">
                    <Badge tone={member.status === "active" ? "success" : "danger"}>
                      {member.status?.toUpperCase()}
                    </Badge>
                  </div>
                </div>

                <div>
                  <span className="text-ink-faint font-medium">Active Plan:</span>
                  <p className="font-bold text-ink mt-0.5">
                    {member.planId?.name ? `${member.planId.name} (₹${member.planId.price})` : "No Active Plan"}
                  </p>
                </div>

                <div>
                  <span className="text-ink-faint font-medium">Plan Expiry Date:</span>
                  <p className="font-bold text-ink mt-0.5">{formatDate(member.expiryDate)}</p>
                </div>

                <div>
                  <span className="text-ink-faint font-medium">Assigned Trainer(s):</span>
                  <p className="font-bold text-ink mt-0.5">
                    {member.assignedTrainer && member.assignedTrainer.length > 0
                      ? member.assignedTrainer.map((t) => t.userId?.name || "Trainer").join(", ")
                      : "None Assigned"}
                  </p>
                </div>
              </div>

              {(member.emergencyContact?.name || member.medicalNotes || member.barcode) && (
                <div className="pt-2 border-t border-line grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-ink-faint font-medium flex items-center gap-1">
                      <HeartPulse size={12} /> Emergency Contact:
                    </span>
                    <p className="font-semibold text-ink mt-0.5">
                      {member.emergencyContact?.name ? `${member.emergencyContact.name} (${member.emergencyContact.phone || ""})` : "N/A"}
                    </p>
                  </div>

                  <div>
                    <span className="text-ink-faint font-medium flex items-center gap-1">
                      <QrCode size={12} /> Barcode ID:
                    </span>
                    <p className="font-mono font-semibold text-ink mt-0.5">{member.barcode || "N/A"}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {role === "trainer" && trainer && (
            <div className="rounded-lg border border-line bg-white p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary-700 flex items-center gap-1.5 border-b border-line pb-2">
                <Award size={14} /> Trainer Roster & Payroll Details
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-ink-faint font-medium">Specializations:</span>
                  <p className="font-bold text-ink mt-0.5 capitalize">
                    {Array.isArray(trainer.specialization) && trainer.specialization.length > 0
                      ? trainer.specialization.join(", ")
                      : "General Fitness"}
                  </p>
                </div>

                <div>
                  <span className="text-ink-faint font-medium">Experience:</span>
                  <p className="font-bold text-ink mt-0.5">{trainer.experience || 0} Years</p>
                </div>

                <div>
                  <span className="text-ink-faint font-medium">Salary Rate:</span>
                  <p className="font-bold text-emerald-700 mt-0.5">₹{trainer.salary?.toLocaleString()}</p>
                </div>

                <div>
                  <span className="text-ink-faint font-medium">Salary Status:</span>
                  <div className="mt-0.5">
                    <Badge tone={trainer.salaryStatus === "paid" ? "success" : "danger"}>
                      {trainer.salaryStatus?.toUpperCase()}
                    </Badge>
                  </div>
                </div>

                <div>
                  <span className="text-ink-faint font-medium">Assigned Members:</span>
                  <p className="font-bold text-ink mt-0.5">
                    {trainer.assignedMembers?.length || 0} Active Gym Members
                  </p>
                </div>

                <div>
                  <span className="text-ink-faint font-medium flex items-center gap-1">
                    <QrCode size={12} /> Staff Barcode ID:
                  </span>
                  <p className="font-mono font-semibold text-ink mt-0.5">{trainer.barcode || "N/A"}</p>
                </div>
              </div>
            </div>
          )}

          {role === "admin" && (
            <div className="rounded-lg border border-line bg-white p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary-700 flex items-center gap-1.5 border-b border-line pb-2">
                <Shield size={14} /> Administrator System Privileges
              </h4>
              <p className="text-xs text-ink-soft">
                You have full administrative privileges to manage gym members, trainers, membership plans, attendance records, salary payroll, and financial reports.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
