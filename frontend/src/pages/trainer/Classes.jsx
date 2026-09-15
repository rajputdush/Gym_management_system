import { useEffect, useState } from "react";
import { Plus, Calendar, Users, Clock, UserCheck, Shield, Edit3, Trash2 } from "lucide-react";
import { getAllClasses, createClass, updateClass, deleteClass, cancelClass, getAllTrainers } from "../../api/endpoints";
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

export default function TrainerClasses() {
  const [classes, setClasses] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      getAllClasses().catch(() => []),
      getAllTrainers().catch(() => []),
    ])
      .then(([c, t]) => {
        setClasses(Array.isArray(c) ? c : []);
        setTrainers(Array.isArray(t) ? t : []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(loadData, []);

  const handleCancel = async (classId) => {
    if (!window.confirm("Are you sure you want to cancel this class session?")) return;
    try {
      await cancelClass(classId);
      loadData();
    } catch (err) {
      alert("Failed to cancel class.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Trainer Console"
        title="Group Classes & Schedule"
        action={
          <Button onClick={() => setCreateModal(true)}>
            <Plus size={16} /> Schedule Class
          </Button>
        }
      />

      <Card>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
            <Spinner /> Loading group class schedule…
          </div>
        ) : classes.length === 0 ? (
          <EmptyState
            title="No group classes scheduled"
            body="Schedule a new fitness session for gym members."
            action={<Button onClick={() => setCreateModal(true)}>Schedule Class</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((cls) => {
              const bookedCount = cls.bookedMembers?.length || 0;
              const isFull = bookedCount >= cls.capacity;
              const isCancelled = cls.status === "cancelled";
              const creatorRole = cls.createdBy?.role;
              const creatorName = cls.createdBy?.name || "Staff";

              return (
                <div
                  key={cls._id}
                  className={`rounded-lg border bg-white p-4 shadow-sm flex flex-col justify-between transition-all ${
                    isCancelled ? "border-red-200 bg-red-50/20 opacity-75" : "border-line hover:border-primary-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-bold text-ink">{cls.title}</h3>
                      <Badge tone={isCancelled ? "danger" : isFull ? "neutral" : "success"}>
                        {isCancelled ? "Cancelled" : isFull ? "Full Capacity" : "Open"}
                      </Badge>
                    </div>

                    {/* Scheduled By Badge */}
                    <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-ink-soft">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          creatorRole === "admin"
                            ? "bg-purple-100 text-purple-700"
                            : creatorRole === "trainer"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {creatorRole === "admin" ? <Shield size={10} /> : <UserCheck size={10} />}
                        Scheduled by {creatorRole === "admin" ? "Admin" : creatorRole === "trainer" ? "Trainer" : "Staff"}
                      </span>
                      <span>— {creatorName}</span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-ink-soft">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-primary-600" />
                        <span>{new Date(cls.scheduleTime).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-primary-600" />
                        <span>{cls.durationMinutes} Minutes Session</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users size={14} className="text-primary-600" />
                        <span>
                          Trainer(s):{" "}
                          {cls.assignedTrainers?.length
                            ? cls.assignedTrainers.map((t) => t.userId?.name).filter(Boolean).join(", ")
                            : cls.trainerId?.userId?.name || "Assigned Trainer"}
                        </span>
                      </div>
                    </div>

                    {/* Capacity Indicator */}
                    <div className="mt-4">
                      <div className="flex justify-between text-[11px] font-medium text-ink-soft">
                        <span>Booked Capacity</span>
                        <span>
                          {bookedCount} / {cls.capacity} Members
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-paper border border-line">
                        <div
                          className={`h-full transition-all ${
                            isFull ? "bg-red-500" : "bg-primary-600"
                          }`}
                          style={{ width: `${Math.min(100, (bookedCount / cls.capacity) * 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Booked Member Chips */}
                    {cls.bookedMembers?.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-line">
                        <p className="text-[11px] font-medium uppercase text-ink-faint mb-1">
                          Attending Members
                        </p>
                        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                          {cls.bookedMembers.map((bm) => (
                            <span
                              key={bm._id}
                              className="inline-block bg-paper border border-line rounded px-2 py-0.5 text-[11px] text-ink"
                            >
                              {bm.userId?.name || "Member"}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between pt-3 border-t border-line">
                    <button
                      type="button"
                      onClick={() => setEditModal(cls)}
                      className="text-xs font-medium text-primary-600 hover:text-primary-800 flex items-center gap-0.5"
                      title="Edit Class Details"
                    >
                      <Edit3 size={13} /> Edit Class
                    </button>

                    {!isCancelled && (
                      <button
                        type="button"
                        onClick={() => handleCancel(cls._id)}
                        className="text-xs font-medium text-gray-500 hover:text-red-600 transition-colors"
                      >
                        Cancel Session
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {createModal && (
        <TrainerCreateClassModal
          trainers={trainers}
          onClose={() => setCreateModal(false)}
          onSaved={() => {
            setCreateModal(false);
            loadData();
          }}
        />
      )}

      {editModal && (
        <TrainerEditClassModal
          cls={editModal}
          trainers={trainers}
          onClose={() => setEditModal(null)}
          onSaved={() => {
            setEditModal(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function TrainerCreateClassModal({ trainers, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: "",
    assignedTrainers: [],
    scheduleTime: "",
    durationMinutes: 60,
    capacity: 15,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggleTrainer = (id) => {
    setForm((f) => ({
      ...f,
      assignedTrainers: f.assignedTrainers.includes(id)
        ? f.assignedTrainers.filter((x) => x !== id)
        : [...f.assignedTrainers, id],
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createClass(form);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to schedule class.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Schedule Class Session" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Class Title / Name">
          <Input
            required
            placeholder="e.g. High Intensity Cardio, Core Strength"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        {trainers.length > 0 && (
          <Field label="Assign Co-Trainer(s) (Optional)">
            <div className="flex flex-wrap gap-2">
              {trainers.map((t) => {
                const active = form.assignedTrainers.includes(t._id);
                return (
                  <button
                    type="button"
                    key={t._id}
                    onClick={() => toggleTrainer(t._id)}
                    className={`rounded border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      active
                        ? "border-primary-600 bg-primary-50 text-primary-700"
                        : "border-line text-ink-soft hover:border-ink-faint"
                    }`}
                  >
                    {t.userId?.name}
                  </button>
                );
              })}
            </div>
          </Field>
        )}
        <Field label="Date & Time">
          <Input
            type="datetime-local"
            required
            value={form.scheduleTime}
            onChange={(e) => setForm({ ...form, scheduleTime: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Duration (Mins)">
            <Input
              type="number"
              required
              min="15"
              max="180"
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
            />
          </Field>
          <Field label="Max Member Capacity">
            <Input
              type="number"
              required
              min="1"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Schedule Class
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TrainerEditClassModal({ cls, trainers, onClose, onSaved }) {
  const formattedDate = cls.scheduleTime
    ? new Date(cls.scheduleTime).toISOString().slice(0, 16)
    : "";

  const [form, setForm] = useState({
    title: cls.title || "",
    assignedTrainers: cls.assignedTrainers?.map((t) => t._id) || (cls.trainerId?._id ? [cls.trainerId._id] : []),
    scheduleTime: formattedDate,
    durationMinutes: cls.durationMinutes || 60,
    capacity: cls.capacity || 15,
    status: cls.status || "scheduled",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggleTrainer = (id) => {
    setForm((f) => ({
      ...f,
      assignedTrainers: f.assignedTrainers.includes(id)
        ? f.assignedTrainers.filter((x) => x !== id)
        : [...f.assignedTrainers, id],
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateClass(cls._id, form);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update class.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Edit Class — ${cls.title}`} width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Class Title / Name">
          <Input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        {trainers.length > 0 && (
          <Field label="Assigned Trainer(s)">
            <div className="flex flex-wrap gap-2">
              {trainers.map((t) => {
                const active = form.assignedTrainers.includes(t._id);
                return (
                  <button
                    type="button"
                    key={t._id}
                    onClick={() => toggleTrainer(t._id)}
                    className={`rounded border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      active
                        ? "border-primary-600 bg-primary-50 text-primary-700"
                        : "border-line text-ink-soft hover:border-ink-faint"
                    }`}
                  >
                    {t.userId?.name}
                  </button>
                );
              })}
            </div>
          </Field>
        )}
        <Field label="Date & Time">
          <Input
            type="datetime-local"
            required
            value={form.scheduleTime}
            onChange={(e) => setForm({ ...form, scheduleTime: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Duration (Mins)">
            <Input
              type="number"
              required
              min="15"
              max="180"
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
            />
          </Field>
          <Field label="Max Member Capacity">
            <Input
              type="number"
              required
              min="1"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Class Status">
          <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="scheduled">Scheduled (Open)</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}

