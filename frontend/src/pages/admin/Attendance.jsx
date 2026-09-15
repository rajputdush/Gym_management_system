import { useEffect, useMemo, useState } from "react";
import { Plus, Search, CheckCircle2, Calendar } from "lucide-react";
import {
  getAllMembers,
  getAllTrainers,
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
  StatCard,
  Alert,
  Spinner,
  EmptyState,
  Modal,
} from "../../components/ui";

export default function Attendance() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [recordsError, setRecordsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Filter states
  const [roleFilter, setRoleFilter] = useState("all"); // "all" | "member" | "trainer"
  const [personFilter, setPersonFilter] = useState("all"); // "all" | userId
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "present" | "absent"
  const [datePreset, setDatePreset] = useState("all"); // "all" | "today" | "weekly" | "monthly" | "custom"
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [checkInOpen, setCheckInOpen] = useState(false);

  useEffect(() => {
    getAllMembers().then((m) => setMembers(Array.isArray(m) ? m : []));
    getAllTrainers()
      .then((t) => setTrainers(Array.isArray(t) ? t : []))
      .catch(() => setTrainers([]));
  }, []);

  useEffect(() => {
    setLoadingRecords(true);
    getAllAttendance()
      .then((r) => setRecords(Array.isArray(r) ? r : []))
      .catch(() =>
        setRecordsError("Couldn't load attendance history.")
      )
      .finally(() => setLoadingRecords(false));
  }, [refreshKey]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayRecords = records.filter((r) => new Date(r.date) >= today);
  const presentToday = todayRecords.filter((r) => r.status === "present").length;
  const absentToday = todayRecords.filter((r) => r.status === "absent").length;

  const memberRecordsCount = useMemo(
    () => records.filter((r) => r.role === "member").length,
    [records]
  );
  const trainerRecordsCount = useMemo(
    () => records.filter((r) => r.role === "trainer").length,
    [records]
  );

  // Person dropdown options
  const peopleOptions = useMemo(() => {
    const list = [];
    members.forEach((m) => {
      if (m.userId?._id) {
        list.push({ id: m.userId._id, name: m.userId.name, role: "member" });
      }
    });
    trainers.forEach((t) => {
      if (t.userId?._id) {
        list.push({ id: t.userId._id, name: t.userId.name, role: "trainer" });
      }
    });
    return list;
  }, [members, trainers]);

  // Filter logic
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

    return records.filter((r) => {
      // 1. Role Filter
      if (roleFilter !== "all" && r.role !== roleFilter) return false;

      // 2. Particular Person Filter
      if (personFilter !== "all" && r.userId?._id !== personFilter) return false;

      // 3. Status Filter
      if (statusFilter !== "all" && r.status !== statusFilter) return false;

      // 4. Date Preset / Range Filter
      const recDate = new Date(r.date);
      if (datePreset === "today" && recDate < todayStart) return false;
      if (datePreset === "weekly" && recDate < sevenDaysAgo) return false;
      if (datePreset === "monthly" && recDate < thirtyDaysAgo) return false;
      if (datePreset === "custom") {
        if (customStart && recDate < customStart) return false;
        if (customEnd && recDate > customEnd) return false;
      }

      // 5. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const nameMatch = r.userId?.name?.toLowerCase().includes(q);
        const emailMatch = r.userId?.email?.toLowerCase().includes(q);
        const markedByMatch = r.markedBy?.name?.toLowerCase().includes(q);
        if (!nameMatch && !emailMatch && !markedByMatch) return false;
      }

      return true;
    });
  }, [records, roleFilter, personFilter, statusFilter, datePreset, startDate, endDate, searchQuery]);

  const presentFiltered = useMemo(
    () => filteredRecords.filter((r) => r.status === "present").length,
    [filteredRecords]
  );

  const selectedPersonName = useMemo(() => {
    if (personFilter === "all") return null;
    const found = peopleOptions.find((p) => p.id === personFilter);
    return found ? found.name : null;
  }, [personFilter, peopleOptions]);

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
        eyebrow="Front desk"
        title="Attendance"
        action={
          <Button onClick={() => setCheckInOpen(true)}>
            <Plus size={16} /> Mark Attendance
          </Button>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total records" value={records.length} tone="primary" />
        <StatCard label="Present today" value={presentToday} />
        <StatCard label="Absent today" value={absentToday} />
        <StatCard
          label="Filtered Present"
          value={presentFiltered}
          sub={`out of ${filteredRecords.length} filtered records`}
        />
      </div>

      {/* Primary Role & Person Control Bar */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-line pb-4">
        {/* Role Filter Tabs */}
        <div className="flex items-center gap-1 rounded bg-black/[0.04] p-1">
          <button
            type="button"
            onClick={() => {
              setRoleFilter("all");
              setPersonFilter("all");
            }}
            className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
              roleFilter === "all"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            All ({records.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleFilter("member");
              setPersonFilter("all");
            }}
            className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
              roleFilter === "member"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Members ({memberRecordsCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleFilter("trainer");
              setPersonFilter("all");
            }}
            className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors ${
              roleFilter === "trainer"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            Trainers ({trainerRecordsCount})
          </button>
        </div>

        {/* Date Presets Toolbar */}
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

      {/* Secondary Custom Date & Person Filter Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 bg-paper p-3 rounded border border-line">
        {/* Specific Person Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink-soft">Specific Person:</span>
          <Select
            value={personFilter}
            onChange={(e) => setPersonFilter(e.target.value)}
            className="h-8 !w-auto text-xs"
          >
            <option value="all">All People</option>
            {peopleOptions
              .filter((p) => roleFilter === "all" || p.role === roleFilter)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.role})
                </option>
              ))}
          </Select>
          {selectedPersonName && (
            <button
              type="button"
              onClick={() => setPersonFilter("all")}
              className="text-xs text-primary-600 hover:underline"
            >
              Reset person
            </button>
          )}
        </div>

        {/* Custom Date Range Picker */}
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

        {/* Search & Status Controls */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name…"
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

      {/* Filter Context Subheader */}
      {selectedPersonName && (
        <div className="mt-3 rounded border border-primary-100 bg-primary-50/50 px-3 py-1.5 text-xs text-primary-700 flex items-center justify-between">
          <span>
            Showing attendance history specifically for <strong>{selectedPersonName}</strong> ({datePreset} range).
          </span>
          <button
            type="button"
            onClick={() => setPersonFilter("all")}
            className="font-medium underline"
          >
            Clear person filter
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
              body="Try changing your filters or date range."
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
                  <th className="px-5 py-3 font-medium">Role</th>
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
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setPersonFilter(r.userId?._id || "all")}
                        className="font-medium text-ink hover:text-primary-600 text-left"
                        title="Click to view history for this person"
                      >
                        {r.userId?.name || "—"}
                      </button>
                      <p className="text-xs text-ink-faint">{r.userId?.email || ""}</p>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={r.role === "trainer" ? "steel" : "primary"}>
                        {r.role}
                      </Badge>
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
                      <button
                        type="button"
                        onClick={() => handleQuickToggleStatus(r)}
                        className="text-[12px] font-medium text-primary-600 hover:text-primary-700 underline"
                      >
                        Toggle ({r.status === "present" ? "Set Absent" : "Set Present"})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      {/* Mark / Check-in Modal */}
      {checkInOpen && (
        <CheckInModal
          members={members}
          trainers={trainers}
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

function CheckInModal({ members, trainers, markedBy, onClose, onDone }) {
  const [role, setRole] = useState("member");
  const [userId, setUserId] = useState("");
  const [status, setStatus] = useState("present");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const options =
    role === "member"
      ? members.map((m) => ({ id: m.userId?._id, label: m.userId?.name }))
      : trainers.map((t) => ({ id: t.userId?._id, label: t.userId?.name }));

  const submit = async (e) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setError("");
    try {
      try {
        await markAttendance({ userId, role, markedBy });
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
    <Modal open onClose={onClose} title="Mark Attendance" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}

        <Field label="Role">
          <Select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setUserId("");
            }}
          >
            <option value="member">Member</option>
            <option value="trainer">Trainer</option>
          </Select>
        </Field>

        <Field label={role === "member" ? "Select Member" : "Select Trainer"}>
          <Select required value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">Choose a {role}…</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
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
