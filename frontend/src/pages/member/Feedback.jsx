import { useEffect, useState } from "react";
import { Star, MessageSquare, Plus, CheckCircle, Clock } from "lucide-react";
import { getFeedbacks, createFeedback } from "../../api/endpoints";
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

export default function MemberFeedback() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = () => {
    setLoading(true);
    getFeedbacks()
      .then((data) => setFeedbacks(Array.isArray(data) ? data : []))
      .catch(() => setFeedbacks([]))
      .finally(() => setLoading(false));
  };

  useEffect(loadData, []);

  return (
    <div>
      <PageHeader
        eyebrow="My Account"
        title="Feedback & Reviews"
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Submit Feedback
          </Button>
        }
      />

      <Card>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
            <Spinner /> Loading your feedback history…
          </div>
        ) : feedbacks.length === 0 ? (
          <EmptyState
            title="No feedback submitted yet"
            body="Have feedback about our facilities, trainers, or classes? Share your thoughts to help us improve."
            action={<Button onClick={() => setModalOpen(true)}>Submit Feedback</Button>}
          />
        ) : (
          <div className="divide-y divide-line">
            {feedbacks.map((fb) => (
              <div key={fb._id} className="p-5 hover:bg-black/[0.01] transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={18}
                          className={i < fb.rating ? "fill-amber-400 text-amber-500" : "text-gray-300"}
                        />
                      ))}
                      <span className="ml-1 font-bold text-sm text-ink">{fb.rating}/5</span>
                    </div>
                    <Badge tone="neutral" className="capitalize">
                      {fb.category}
                    </Badge>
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
                </div>

                {fb.comment && (
                  <p className="mt-3 text-sm text-ink bg-paper p-3 rounded border border-line">
                    "{fb.comment}"
                  </p>
                )}

                <p className="mt-2 text-[11px] text-ink-faint">
                  Submitted on {new Date(fb.createdAt).toLocaleDateString()} at{" "}
                  {new Date(fb.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>

                {/* Staff Response / Notes Section */}
                {fb.notes && fb.notes.length > 0 && (
                  <div className="mt-4 rounded-lg border border-primary-100 bg-primary-50/40 p-3 space-y-2">
                    <p className="text-xs font-semibold text-primary-900 flex items-center gap-1.5 uppercase">
                      <MessageSquare size={14} /> Staff Responses & Notes ({fb.notes.length})
                    </p>
                    <div className="space-y-2">
                      {fb.notes.map((n, idx) => (
                        <div key={idx} className="rounded border border-line bg-white p-2.5 text-xs">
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

      {/* Submit Feedback Modal */}
      {modalOpen && (
        <SubmitMemberFeedbackModal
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

function SubmitMemberFeedbackModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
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
    <Modal open onClose={onClose} title="Submit Feedback & Review" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Rating">
            <Select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
            >
              <option value="5">⭐⭐⭐⭐⭐ (5/5) Excellent</option>
              <option value="4">⭐⭐⭐⭐ (4/5) Very Good</option>
              <option value="3">⭐⭐⭐ (3/5) Average</option>
              <option value="2">⭐⭐ (2/5) Below Expectations</option>
              <option value="1">⭐ (1/5) Unsatisfactory</option>
            </Select>
          </Field>
          <Field label="Category">
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="facility">Gym Facility & Cleanliness</option>
              <option value="trainers">Trainer Service</option>
              <option value="classes">Group Classes</option>
              <option value="billing">Pricing & Billing</option>
              <option value="other">Other</option>
            </Select>
          </Field>
        </div>
        <Field label="Your Feedback / Comment">
          <textarea
            required
            rows={4}
            className="w-full rounded border border-line p-2 text-sm focus:border-primary-500 focus:outline-none"
            placeholder="Tell us what you enjoyed or how we can improve our gym services…"
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Submit Feedback
          </Button>
        </div>
      </form>
    </Modal>
  );
}
