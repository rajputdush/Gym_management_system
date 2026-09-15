import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Login from "./pages/Login";
import RegisterAdmin from "./pages/RegisterAdmin";

import AdminLayout from "./pages/admin/AdminLayout";
import AdminOverview from "./pages/admin/Overview";
import Members from "./pages/admin/Members";
import Trainers from "./pages/admin/Trainers";
import Plans from "./pages/admin/Plans";
import Payments from "./pages/admin/Payments";
import Expenses from "./pages/admin/Expenses";
import Classes from "./pages/admin/Classes";
import Operations from "./pages/admin/Operations";
import Retention from "./pages/admin/Retention";
import AdminAttendance from "./pages/admin/Attendance";

import TrainerLayout from "./pages/trainer/TrainerLayout";
import TrainerOverview from "./pages/trainer/Overview";
import TrainerAttendance from "./pages/trainer/Attendance";
import TrainerClasses from "./pages/trainer/Classes";
import TrainerFeedback from "./pages/trainer/Feedback";
import TrainerPlans from "./pages/trainer/Plans";

import MemberLayout from "./pages/member/MemberLayout";
import MemberOverview from "./pages/member/Overview";
import MemberClasses from "./pages/member/Classes";
import MemberFeedback from "./pages/member/Feedback";
import MemberPlans from "./pages/member/Plans";

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to={`/${user.role}`} replace /> : <Login />}
      />
      <Route
        path="/register-admin"
        element={user ? <Navigate to={`/${user.role}`} replace /> : <RegisterAdmin />}
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={["admin"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="members" element={<Members />} />
        <Route path="trainers" element={<Trainers />} />
        <Route path="plans" element={<Plans />} />
        <Route path="payments" element={<Payments />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="classes" element={<Classes />} />
        <Route path="operations" element={<Operations />} />
        <Route path="retention" element={<Retention />} />
        <Route path="attendance" element={<AdminAttendance />} />
      </Route>

      <Route
        path="/trainer"
        element={
          <ProtectedRoute roles={["trainer"]}>
            <TrainerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TrainerOverview />} />
        <Route path="classes" element={<TrainerClasses />} />
        <Route path="attendance" element={<TrainerAttendance />} />
        <Route path="plans" element={<TrainerPlans />} />
        <Route path="feedback" element={<TrainerFeedback />} />
      </Route>

      <Route
        path="/member"
        element={
          <ProtectedRoute roles={["member"]}>
            <MemberLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<MemberOverview />} />
        <Route path="classes" element={<MemberClasses />} />
        <Route path="plans" element={<MemberPlans />} />
        <Route path="feedback" element={<MemberFeedback />} />
      </Route>

      <Route
        path="/"
        element={<Navigate to={user ? `/${user.role}` : "/login"} replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
