import { useEffect, useMemo, useState } from "react";
import { UserCheck, AlertTriangle, Send, Star, MessageSquare, Edit3 } from "lucide-react";
import { getAtRiskMembers, getFeedbacks, createFeedback, getAllMembers } from "../../api/endpoints";
import { AddStaffNoteModal } from "../trainer/Feedback";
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
} from "../../components/ui";

export default function Retention() {
  const [atRisk, setAtRisk] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter/Tabs
  const [activeTab, setActiveTab] = useState("atRisk"); // "atRisk" | "feedback"

  // Modals
  const [feedbackModal, setFeedbackModal] = useState(false);
  const [noteModal, setNoteModal] = useState(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      getAtRiskMembers().catch(() => []),
      getFeedbacks().catch(() => []),
      getAllMembers().catch(() => []),
    ])
      .then(([ar, fb, m]) => {
        setAtRisk(Array.isArray(ar) ? ar : []);
        setFeedbacks(Array.isArray(fb) ? fb : []);
        setMembers(Array.isArray(m) ? m : []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(loadData, []);

  const handleSendReminder = (member) => {
    alert(`Automated SMS / Email re-engagement reminder queued for ${member.userId?.name || "Member"} (${member.phone}).`);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Retention & Member Insights"
        title="At-Risk Member Management & Feedback"
      />

      {/* Navigation Tabs */}
      <div className="mb-4 flex gap-2 border-b border-line pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("atRisk")}
          className={`flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "atRisk"
              ? "bg-primary-600 text-white"
              : "bg-paper text-ink-soft hover:text-ink"
          }`}
        >
          <AlertTriangle size={16} /> Inactive / At-Risk Members ({atRisk.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("feedback")}
          className={`flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "feedback"
              ? "bg-primary-600 text-white"
              : "bg-paper text-ink-soft hover:text-ink"
          }`}
        >
          <MessageSquare size={16} /> Member Satisfaction & Feedback ({feedbacks.length})
        </button>
      </div>

      {activeTab === "atRisk" && (
        <Card>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
              <Spinner /> Checking member activity logs…
            </div>
          ) : atRisk.length === 0 ? (
            <EmptyState
              title="No at-risk members!"
              body="All active gym members have checked in within the last 14 days."
            />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                  <th className="px-5 py-3 font-medium">Member Name</th>
                  <th className="px-5 py-3 font-medium">Contact Phone</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Membership Status</th>
                  <th className="px-5 py-3 font-medium">Risk Factor</th>
                  <th className="px-5 py-3 text-right font-medium">Re-engagement Action</th>
                </tr>
              </thead>
              <tbody>
                {atRisk.map((m) => (
                  <tr key={m._id} className="border-b border-line last:border-0 hover:bg-black/[0.015]">
                    <td className="px-5 py-3 font-medium text-ink">{m.userId?.name || "—"}</td>
                    <td className="px-5 py-3 text-ink-soft">{m.phone || "—"}</td>
                    <td className="px-5 py-3 text-ink-soft">{m.userId?.email || "—"}</td>
                    <td className="px-5 py-3">
                      <Badge tone={m.status === "active" ? "warning" : "danger"}>{m.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-red-600 font-medium text-xs">
                      {m.status === "expired" ? "Membership Expired" : "14+ Days Inactive"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button size="sm" onClick={() => handleSendReminder(m)}>
                        <Send size={14} className="mr-1" /> Send Re-engagement SMS
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {activeTab === "feedback" && (
        <Card>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
              <Spinner /> Loading member reviews…
            </div>
          ) : feedbacks.length === 0 ? (
            <EmptyState
              title="No feedback submitted"
              body="Collect survey reviews to improve gym cleanlines, equipment quality, and staff service."
              action={<Button onClick={() => setFeedbackModal(true)}>Submit Member Feedback</Button>}
            />
          ) : (
            <div className="divide-y divide-line">
              {feedbacks.map((fb) => (
                <div key={fb._id} className="p-4 hover:bg-black/[0.01] transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-ink">
                        {fb.memberId?.userId?.name || "Anonymous Member"}
                      </h4>
                      <p className="text-xs text-ink-faint">
                        Category: <span className="capitalize font-medium text-ink-soft">{fb.category}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={16}
                            className={i < fb.rating ? "fill-amber-400 text-amber-500" : "text-gray-300"}
                          />
                        ))}
                        <span className="ml-1 text-xs font-semibold text-ink">{fb.rating}/5</span>
                      </div>
                      <Badge
                        tone={
                          fb.status === "resolved"
                            ? "success"
                            : fb.status === "reviewed"
                            ? "primary"
                            : "warning"
                        }
                      >
                        Status: {fb.status}
                      </Badge>
                      <Button size="sm" variant="secondary" onClick={() => setNoteModal(fb)}>
                        <Edit3 size={14} className="mr-1" /> Mark & Add Note
                      </Button>
                    </div>
                  </div>
                  {fb.comment && (
                    <p className="mt-2 text-sm text-ink-soft bg-paper p-2.5 rounded border border-line">
                      "{fb.comment}"
                    </p>
                  )}
                  <p className="mt-2 text-[11px] text-ink-faint text-right">
                    {new Date(fb.createdAt).toLocaleDateString()}
                  </p>

                  {/* Staff Notes */}
                  {fb.notes && fb.notes.length > 0 && (
                    <div className="mt-3 rounded border border-line bg-paper p-3 space-y-2">
                      <p className="text-xs font-semibold text-ink-soft uppercase flex items-center gap-1">
                        <MessageSquare size={13} /> Staff Notes ({fb.notes.length})
                      </p>
                      <div className="space-y-1.5">
                        {fb.notes.map((n, idx) => (
                          <div key={idx} className="rounded border border-line bg-white p-2 text-xs">
                            <div className="flex items-center justify-between pb-1 border-b border-line mb-1">
                              <span className="font-semibold text-ink flex items-center gap-1">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    n.authorRole === "admin"
                                      ? "bg-purple-100 text-purple-700"
                                      : "bg-blue-100 text-blue-700"
                                  }`}
                                >
                                  Note by {n.authorRole === "admin" ? "Admin" : "Trainer"}
                                </span>
                                <span>— {n.authorName}</span>
                              </span>
                              <span className="text-[10px] text-ink-faint">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-ink-soft">{n.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Submit Feedback Modal */}
      {feedbackModal && (
        <CreateFeedbackModal
          members={members}
          onClose={() => setFeedbackModal(false)}
          onSaved={() => {
            setFeedbackModal(false);
            loadData();
          }}
        />
      )}

      {/* Staff Note Modal */}
      {noteModal && (
        <AddStaffNoteModal
          feedback={noteModal}
          onClose={() => setNoteModal(null)}
          onSaved={() => {
            setNoteModal(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}


function PlusIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function CreateFeedbackModal({ members, onClose, onSaved }) {
  const [form, setForm] = useState({
    memberId: "",
    rating: 5,
    category: "facility",
    comment: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createFeedback(form);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit feedback.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Submit Member Survey Feedback" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Member">
          <Select
            required
            value={form.memberId}
            onChange={(e) => setForm({ ...form, memberId: e.target.value })}
          >
            <option value="">Select Member</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.userId?.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Rating (1 to 5 Stars)">
            <Select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
            >
              <option value="5">5 - Excellent</option>
              <option value="4">4 - Very Good</option>
              <option value="3">3 - Average</option>
              <option value="2">2 - Poor</option>
              <option value="1">1 - Unsatisfactory</option>
            </Select>
          </Field>
          <Field label="Category">
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="facility">Facility & Cleanliness</option>
              <option value="trainer">Trainer Service</option>
              <option value="equipment">Equipment Quality</option>
              <option value="pricing">Pricing & Billing</option>
              <option value="other">Other</option>
            </Select>
          </Field>
        </div>
        <Field label="Member Comment / Review">
          <Input
            placeholder="Share feedback or suggestions for gym improvement…"
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Submit Survey
          </Button>
        </div>
      </form>
    </Modal>
  );
}
