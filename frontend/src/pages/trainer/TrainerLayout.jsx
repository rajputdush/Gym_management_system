import { Outlet } from "react-router-dom";
import { LayoutDashboard, CalendarCheck, Calendar, MessageSquare, Tag } from "lucide-react";
import { Shell } from "../../components/Shell";

const nav = [
  { to: "/trainer", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/trainer/classes", label: "Group Classes", icon: Calendar },
  { to: "/trainer/attendance", label: "Attendance", icon: CalendarCheck },
  { to: "/trainer/feedback", label: "Member Feedback", icon: MessageSquare },
  { to: "/trainer/plans", label: "Membership Plans", icon: Tag },
];

export default function TrainerLayout() {
  return (
    <Shell nav={nav} roleLabel="Trainer">
      <Outlet />
    </Shell>
  );
}
