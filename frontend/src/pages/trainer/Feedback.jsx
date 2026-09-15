import { useEffect, useState } from "react";
import { Star, MessageSquare, Plus, CheckCircle, Edit3 } from "lucide-react";
import { getFeedbacks, addFeedbackNote } from "../../api/endpoints";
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

export default function TrainerFeedback() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal for note/status
  const [noteModal, setNoteModal] = useState(null); // feedback item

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
        eyebrow="Trainer Portal"
        title="Member Feedback & Reviews"
      />

      <Card>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
            <Spinner /> Loading member feedback…
          </div>
        ) : feedbacks.length === 0 ? (
          <EmptyState
            title="No member feedback yet"
            body="Member reviews and ratings will appear here."
          />
        ) : (
          <div className="divide-y divide-line">
            {feedbacks.map((fb) => (
              <div key={fb._id} className="p-5 hover:bg-black/[0.01] transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-ink">
                      {fb.memberId?.userId?.name || "Member"}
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
                  <p className="mt-2 text-sm text-ink-soft bg-paper p-3 rounded border border-line">
                    "{fb.comment}"
                  </p>
                )}

                <p className="mt-2 text-[11px] text-ink-faint text-right">
                  {new Date(fb.createdAt).toLocaleDateString()}
                </p>

                {/* Staff Response / Notes Section */}
                {fb.notes && fb.notes.length > 0 && (
                  <div className="mt-4 rounded-lg border border-line bg-paper p-3 space-y-2">
                    <p className="text-xs font-semibold text-ink-soft flex items-center gap-1.5 uppercase">
                      <MessageSquare size={14} /> Staff Notes ({fb.notes.length})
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

      {/* Note & Mark Status Modal */}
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

export function AddStaffNoteModal({ feedback, onClose, onSaved }) {
  const [status, setStatus] = useState(feedback.status || "open");
  const [noteText, setNoteText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await addFeedbackNote(feedback._id, { status, noteText });
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update feedback note.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Mark Status & Add Staff Note" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div className="rounded border border-line bg-paper p-3 text-xs space-y-1">
          <p className="font-semibold text-ink">Member: {feedback.memberId?.userId?.name}</p>
          <p className="text-ink-soft">"{feedback.comment}"</p>
        </div>

        <Field label="Mark Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="open">Open (Pending Review)</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
          </Select>
        </Field>

        <Field label="Add Note / Response (Author will be saved with your name & role)">
          <textarea
            rows={3}
            className="w-full rounded border border-line p-2 text-sm focus:border-primary-500 focus:outline-none"
            placeholder="e.g. Scheduled machine repair for tomorrow, or discussed workout plan adjustment with member."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Save Mark & Note
          </Button>
        </div>
      </form>
    </Modal>
  );
}
