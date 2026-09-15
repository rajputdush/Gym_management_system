import { useEffect, useState } from "react";
import { getMyProfile } from "../../api/endpoints";
import { PageHeader, Card, Badge, StatCard, Spinner, Alert } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";

export default function TrainerOverview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyProfile()
      .then(setData)
      .catch(() =>
        setError("Couldn't load your profile — make sure GET /me is wired up on the backend.")
      );
  }, []);

  const trainer = data?.trainer;
  const members = trainer?.assignedMembers || [];

  return (
    <div>
      <PageHeader eyebrow="My roster" title={`Welcome back, ${user?.name?.split(" ")[0] || ""}`} />

      {error && <Alert>{error}</Alert>}

      {!data && !error ? (
        <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
          <Spinner /> Loading your profile…
        </div>
      ) : trainer ? (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Assigned members" value={members.length} tone="primary" />
            <StatCard label="Monthly Salary" value={`₹${(trainer.salary || 35000).toLocaleString()}`} />
            <StatCard
              label="Salary Status"
              value={trainer.salaryStatus === "paid" ? "Paid" : "Due"}
              sub={trainer.lastSalaryDate ? `Last paid: ${new Date(trainer.lastSalaryDate).toLocaleDateString()}` : "Pending disbursement"}
            />
            <StatCard label="Experience" value={`${trainer.experience ?? 0} yrs`} />
            <StatCard label="Specialization" value={trainer.specialization?.length || 0} sub={trainer.specialization?.join(", ") || "None set"} />
            <StatCard
              label="Today's attendance"
              value={data.attendence?.status ? data.attendence.status : "Not marked"}
            />
          </div>

          <div className="mt-8">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">My members</h2>
            <Card>
              {members.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-ink-soft">No members assigned to you yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {members.map((m, i) => (
                      <tr key={m._id} className={i !== members.length - 1 ? "border-b border-line" : ""}>
                        <td className="px-5 py-3">
                          <p className="font-medium text-ink">{m.userId?.name}</p>
                          <p className="text-xs text-ink-faint">{m.userId?.email}</p>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Badge tone="steel">Assigned</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
