import { useEffect, useState } from "react";
import { Calendar, Clock, Users, CheckCircle, Lock } from "lucide-react";
import { getAllClasses, bookClassMember, getMyProfile } from "../../api/endpoints";
import {
  PageHeader,
  Button,
  Card,
  Badge,
  Spinner,
  Alert,
  EmptyState,
} from "../../components/ui";

export default function MemberClasses() {
  const [classes, setClasses] = useState([]);
  const [memberDoc, setMemberDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState(null);
  const [message, setMessage] = useState(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      getAllClasses().catch(() => []),
      getMyProfile().catch(() => null),
    ])
      .then(([c, prof]) => {
        setClasses(Array.isArray(c) ? c : []);
        setMemberDoc(prof?.member || null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(loadData, []);

  const isFrozen = memberDoc?.status === "frozen";

  const handleBook = async (cls) => {
    if (isFrozen) return;
    setBookingId(cls._id);
    setMessage(null);
    try {
      const res = await bookClassMember(cls._id);
      setMessage({ tone: "success", text: res.message || `Successfully booked into ${cls.title}!` });
      loadData();
    } catch (err) {
      setMessage({
        tone: "error",
        text: err?.response?.data?.message || "Failed to book class session.",
      });
    } finally {
      setBookingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Group Fitness"
        title="Upcoming Classes & Bookings"
      />

      {isFrozen && (
        <div className="mb-6 rounded-lg border border-blue-300 bg-blue-50 p-4 text-blue-900 shadow-sm flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 text-blue-600 flex-shrink-0" />
          <div>
            <h4 className="font-display font-semibold text-sm uppercase tracking-wide text-blue-900">
              Account Frozen (Paused)
            </h4>
            <p className="mt-1 text-xs text-blue-800">
              Class schedule viewing and booking are currently paused because your membership is set to Frozen status. Contact gym administration to unfreeze your account.
            </p>
          </div>
        </div>
      )}

      {message && (
        <div className="mb-4">
          <Alert tone={message.tone === "success" ? "success" : "danger"}>
            {message.text}
          </Alert>
        </div>
      )}

      <Card>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
            <Spinner /> Loading group class schedule…
          </div>
        ) : isFrozen ? (
          <EmptyState
            title="Class Scheduling Paused"
            body="Your membership is currently Frozen. Class booking and schedule details are disabled until your account is unfrozen by an administrator."
          />
        ) : classes.length === 0 ? (
          <EmptyState
            title="No upcoming classes scheduled"
            body="Check back soon for new Yoga, HIIT, and Spin classes."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((cls) => {
              const bookedMembers = cls.bookedMembers || [];
              const bookedCount = bookedMembers.length;
              const isFull = bookedCount >= cls.capacity;
              const isCancelled = cls.status === "cancelled";

              // Check if currently logged-in member is already booked
              const isAlreadyBooked = memberDoc && bookedMembers.some(
                (bm) => (bm._id || bm) === memberDoc._id
              );

              return (
                <div
                  key={cls._id}
                  className={`rounded-lg border bg-white p-4 shadow-sm flex flex-col justify-between transition-all ${
                    isCancelled
                      ? "border-red-200 bg-red-50/20 opacity-75"
                      : isAlreadyBooked
                      ? "border-emerald-300 bg-emerald-50/20"
                      : "border-line hover:border-primary-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-bold text-ink">{cls.title}</h3>
                      <Badge
                        tone={
                          isCancelled
                            ? "danger"
                            : isAlreadyBooked
                            ? "success"
                            : isFull
                            ? "neutral"
                            : "primary"
                        }
                      >
                        {isCancelled
                          ? "Cancelled"
                          : isAlreadyBooked
                          ? "Booked"
                          : isFull
                          ? "Full"
                          : "Open"}
                      </Badge>
                    </div>

                    {/* Creator Attribution */}
                    <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-ink-soft">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          cls.createdBy?.role === "admin"
                            ? "bg-purple-100 text-purple-700"
                            : cls.createdBy?.role === "trainer"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        Scheduled by {cls.createdBy?.role === "admin" ? "Admin" : cls.createdBy?.role === "trainer" ? "Trainer" : "Staff"}
                      </span>
                      <span>— {cls.createdBy?.name || "Staff"}</span>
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
                            : cls.trainerId?.userId?.name || "Staff Trainer"}
                        </span>
                      </div>
                    </div>

                    {/* Capacity Indicator */}
                    <div className="mt-4">
                      <div className="flex justify-between text-[11px] font-medium text-ink-soft">
                        <span>Class Availability</span>
                        <span>
                          {bookedCount} / {cls.capacity} spots filled
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-paper border border-line">
                        <div
                          className={`h-full transition-all ${
                            isAlreadyBooked
                              ? "bg-emerald-500"
                              : isFull
                              ? "bg-red-500"
                              : "bg-primary-600"
                          }`}
                          style={{ width: `${Math.min(100, (bookedCount / cls.capacity) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-3 border-t border-line flex justify-end">
                    {isCancelled ? (
                      <span className="text-xs text-red-600 font-medium italic">Class Cancelled</span>
                    ) : isAlreadyBooked ? (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle size={14} /> Registered for Class
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        disabled={isFull || bookingId === cls._id}
                        onClick={() => handleBook(cls)}
                      >
                        {bookingId === cls._id && <Spinner />}
                        {isFull ? "Class Full" : "Book Spot"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
