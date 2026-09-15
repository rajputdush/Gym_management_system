import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Dumbbell } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button, Field, Input, Alert, Spinner } from "../components/ui";

export default function Login() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const justRegistered = location.state?.justRegistered;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const user = await login(form.email, form.password);
      navigate(`/${user.role}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-5">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-iron-900 p-10 text-white lg:col-span-2 lg:flex">
        <div className="absolute -right-20 -top-20 h-64 w-64 rotate-45 bg-primary-600/15" />
        <div className="absolute -bottom-28 -left-14 h-72 w-72 rotate-12 bg-primary-600/10" />
        <div className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-primary-600">
            <Dumbbell size={19} strokeWidth={2.25} />
          </div>
          <span className="font-display text-xl font-semibold uppercase tracking-wide">Ironclad</span>
        </div>
        <div className="relative">
          <p className="font-display text-[38px] font-semibold uppercase leading-[1.1] tracking-wide">
            Run the floor, the roster, and the books.
          </p>
          <p className="mt-4 max-w-sm text-[15px] text-white/65">
            Members, trainers, plans, attendance and invoicing, kept in sync for every desk in the gym.
          </p>
        </div>
        <p className="relative text-xs uppercase tracking-wide text-white/35">Ironclad Gym Management</p>
      </div>

      <div className="flex items-center justify-center px-6 py-16 lg:col-span-3">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded bg-primary-600 text-white">
                <Dumbbell size={17} strokeWidth={2.25} />
              </div>
              <span className="font-display text-lg font-semibold uppercase tracking-wide text-ink">Ironclad</span>
            </div>
          </div>

          <h1 className="font-display text-[26px] font-semibold uppercase tracking-wide text-ink">Sign in</h1>
          <p className="mt-1.5 text-sm text-ink-soft">Enter your gym account details to continue.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {justRegistered && !error && (
              <Alert tone="primary">Admin account created — sign in below.</Alert>
            )}
            {error && <Alert>{error}</Alert>}
            <Field label="Email">
              <Input
                type="email"
                required
                autoFocus
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@ironclad.gym"
              />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
              />
            </Field>
            <Button type="submit" size="lg" className="mt-2 w-full" disabled={loading}>
              {loading && <Spinner />}
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-[13px] text-ink-soft">
            Setting up the gym for the first time?{" "}
            <Link to="/register-admin" className="font-medium text-primary-600 hover:text-primary-700">
              Create the admin account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
