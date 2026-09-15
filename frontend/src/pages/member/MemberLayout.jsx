import { Outlet } from "react-router-dom";
import { LayoutDashboard, Calendar, MessageSquare, Tag } from "lucide-react";
import { Shell } from "../../components/Shell";

const nav = [
  { to: "/member", label: "My account", icon: LayoutDashboard, end: true },
  { to: "/member/plans", label: "Plans & Offers", icon: Tag },
  { to: "/member/classes", label: "Group Classes", icon: Calendar },
  { to: "/member/feedback", label: "Feedback & Reviews", icon: MessageSquare },
];

export default function MemberLayout() {
  return (
    <Shell nav={nav} roleLabel="Member">
      <Outlet />
    </Shell>
  );
}
