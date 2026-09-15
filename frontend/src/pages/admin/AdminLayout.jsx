import { Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserCog,
  ClipboardList,
  Receipt,
  CalendarCheck,
  DollarSign,
  Calendar,
  Wrench,
  UserCheck,
} from "lucide-react";
import { Shell } from "../../components/Shell";

const nav = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/members", label: "Members", icon: Users },
  { to: "/admin/trainers", label: "Trainers", icon: UserCog },
  { to: "/admin/plans", label: "Plans", icon: ClipboardList },
  { to: "/admin/payments", label: "Payments", icon: Receipt },
  { to: "/admin/expenses", label: "Expenses", icon: DollarSign },
  { to: "/admin/classes", label: "Classes", icon: Calendar },
  { to: "/admin/operations", label: "Operations", icon: Wrench },
  { to: "/admin/retention", label: "Retention", icon: UserCheck },
  { to: "/admin/attendance", label: "Attendance", icon: CalendarCheck },
];

export default function AdminLayout() {
  return (
    <Shell nav={nav} roleLabel="Admin console">
      <Outlet />
    </Shell>
  );
}

