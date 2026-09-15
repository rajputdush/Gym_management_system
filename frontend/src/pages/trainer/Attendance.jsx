import { useEffect, useMemo, useState } from "react";
import { Plus, Search, CheckCircle2, Calendar } from "lucide-react";
import {
  getMyProfile,
  getAllAttendance,
  markAttendance,
  updateAttendance,
} from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import {
  PageHeader,
  Button,
  Card,
  Field,
  Select,
  Badge,
  Alert,
  Spinner,
  EmptyState,
  Modal,
} from "../../components/ui";

export default function TrainerAttendance() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [recordsError, setRecordsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Filters
  const [personFilter, setPersonFilter] = useState("all"); // "all" | memberUserId
  const [statusFilter, setStatusFilter] = useState("all");
  const [datePreset, setDatePreset] = useState("all"); // "all" | "today" | "weekly" | "monthly" | "custom"
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal
  const [checkInOpen, setCheckInOpen] = useState(false);

  useEffect(() => {
    getMyProfile().then((d) => setMembers(d?.trainer?.assignedMembers || []));
  }, []);

  useEffect(() => {
    setLoadingRecords(true);
    getAllAttendance()
      .then((r) => setRecords(Array.isArray(r) ? r : []))
      .catch(() => setRecordsError("Couldn't load attendance history."))
      .finally(() => setLoadingRecords(false));
  }, [refreshKey]);

  const myMemberIds = useMemo(
    () => new Set(members.map((m) => m.userId?._id)),
    [members]
  );

  const myRecords = useMemo(
    () => records.filter((r) => myMemberIds.has(r.userId?._id)),
    [records, myMemberIds]
  );

  const filteredRecords = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const customStart = startDate ? new Date(startDate) : null;
    if (customStart) customStart.setHours(0, 0, 0, 0);

    const customEnd = endDate ? new Date(endDate) : null;
    if (customEnd) customEnd.setHours(23, 59, 59, 999);

    return myRecords.filter((r) => {
      // Person filter
      if (personFilter !== "all" && r.userId?._id !== personFilter) return false;

      // Status filter
      if (statusFilter !== "all" && r.status !== statusFilter) return false;

      // Date Range Filter
      const recDate = new Date(r.date);
      if (datePreset === "today" && recDate < todayStart) return false;
      if (datePreset === "weekly" && recDate < sevenDaysAgo) return false;
      if (datePreset === "monthly" && recDate < thirtyDaysAgo) return false;
      if (datePreset === "custom") {
        if (customStart && recDate < customStart) return false;
        if (customEnd && recDate > customEnd) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const nameMatch = r.userId?.name?.toLowerCase().includes(q);
        const emailMatch = r.userId?.email?.toLowerCase().includes(q);
        if (!nameMatch && !emailMatch) return false;
      }

      return true;
    });
  }, [myRecords, personFilter, statusFilter, datePreset, startDate, endDate, searchQuery]);

  const selectedMemberName = useMemo(() => {
    if (personFilter === "all") return null;
    const found = members.find((m) => m.userId?._id === personFilter);
    return found ? found.userId?.name : null;
  }, [personFilter, members]);

  const handleQuickToggleStatus = async (record) => {
    const newStatus = record.status === "present" ? "absent" : "present";
    try {
      await updateAttendance(record.userId?._id, newStatus);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err?.response?.data?.message || "Couldn't update status.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="My roster"
        title="Attendance"
        action={
          <Button onClick={() => setCheckInOpen(true)}>
            <Plus size={16} /> Mark Attendance
          </Button>
        }
      />

      {/* Date Presets Toolbar */}
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-medium text-ink-soft">
            Showing {filteredRecords.length} of {myRecords.length} records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-medium text-ink-faint">Date Range:</span>
          {["all", "today", "weekly", "monthly", "custom"].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDatePreset(preset)}
              className={`rounded border px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                datePreset === preset
                  ? "border-primary-600 bg-primary-50 text-primary-700"
                  : "border-line bg-white text-ink-soft hover:border-iron-500"
              }`}
            >
              {preset === "all"
                ? "All Time"
                : preset === "weekly"
                ? "Weekly"
                : preset === "monthly"
                ? "Monthly"
                : preset}
            </button>
          ))}
        </div>
      </div>

      {/* Secondary Custom Date & Member Filter Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 bg-paper p-3 rounded border border-line">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink-soft">Specific Member:</span>
          <Select
            value={personFilter}
            onChange={(e) => setPersonFilter(e.target.value)}
            className="h-8 !w-auto text-xs"
          >
            <option value="all">All Members</option>
            {members.map((m) => (
              <option key={m.userId?._id} value={m.userId?._id}>
                {m.userId?.name}
              </option>
            ))}
          </Select>
        </div>

        {datePreset === "custom" && (
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-ink-faint" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 rounded border border-line bg-white px-2 text-xs text-ink focus:outline-none focus:border-primary-500"
            />
            <span className="text-xs text-ink-faint">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 rounded border border-line bg-white px-2 text-xs text-ink focus:outline-none focus:border-primary-500"
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member…"
              className="h-8 w-44 rounded border border-line bg-white pl-7 pr-2 text-xs focus:border-primary-500 focus:outline-none"
            />
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 !w-auto text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </Select>
        </div>
      </div>

      {selectedMemberName && (
        <div className="mt-3 rounded border border-primary-100 bg-primary-50/50 px-3 py-1.5 text-xs text-primary-700 flex items-center justify-between">
          <span>
            Showing attendance history for <strong>{selectedMemberName}</strong> ({datePreset} range).
          </span>
          <button
            type="button"
            onClick={() => setPersonFilter("all")}
            className="font-medium underline"
          >
            Clear member filter
          </button>
        </div>
      )}

      {/* Attendance History Table */}
      <div className="mt-4">
        {recordsError && <Alert>{recordsError}</Alert>}
        <Card>
          {loadingRecords ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
              <Spinner /> Loading attendance history…
            </div>
          ) : filteredRecords.length === 0 ? (
            <EmptyState
              title="No attendance records found"
              body="Check a member in or adjust your search/date filter."
              action={
                <Button onClick={() => setCheckInOpen(true)}>
                  <Plus size={16} /> Mark Attendance
                </Button>
              }
            />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                  <th className="px-5 py-3 font-medium">Person</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Marked by</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Quick Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r) => (
                  <tr
                    key={r._id}
                    className="border-b border-line last:border-0 hover:bg-black/[0.015]"
                  >
                    <td className="px-5 py-3 font-medium text-ink">
                      <button
                        type="button"
                        onClick={() => setPersonFilter(r.userId?._id || "all")}
                        className="font-medium text-ink hover:text-primary-600 text-left"
                        title="Click to view history for this member"
                      >
                        {r.userId?.name || "—"}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-ink-soft">
                      {new Date(r.date).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-ink-soft">
                      {r.markedBy?.name || "—"}
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={r.status === "present" ? "success" : "danger"}>
                        {r.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {r.userId?.role === "trainer" || r.userId?._id === user?.id ? (
                        <span className="text-[11px] text-ink-faint italic">Admin managed only</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickToggleStatus(r)}
                          className="text-[12px] font-medium text-primary-600 hover:text-primary-700 underline"
                        >
                          Toggle ({r.status === "present" ? "Set Absent" : "Set Present"})
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      {/* Trainer CheckIn Modal */}
      {checkInOpen && (
        <TrainerCheckInModal
          members={members}
          markedBy={user?.id}
          onClose={() => setCheckInOpen(false)}
          onDone={() => {
            setCheckInOpen(false);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}

function TrainerCheckInModal({ members, markedBy, onClose, onDone }) {
  const [userId, setUserId] = useState("");
  const [status, setStatus] = useState("present");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setError("");
    try {
      try {
        await markAttendance({ userId, role: "member", markedBy });
        if (status === "absent") {
          await updateAttendance(userId, "absent");
        }
      } catch (err) {
        if (err?.response?.data?.message?.includes("already marked")) {
          await updateAttendance(userId, status);
        } else {
          throw err;
        }
      }
      onDone();
    } catch (err) {
      setError(err?.response?.data?.message || "Couldn't record attendance.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Mark Member Attendance" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}

        <Field label="Select Member">
          <Select required value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">Choose a member…</option>
            {members.map((m) => (
              <option key={m.userId?._id} value={m.userId?._id}>
                {m.userId?.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </Select>
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? <Spinner /> : <CheckCircle2 size={16} />} Save Attendance
          </Button>
        </div>
      </form>
    </Modal>
  );
}
