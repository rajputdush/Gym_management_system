import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Dumbbell, ShieldCheck } from "lucide-react";
import { registerAdmin } from "../api/endpoints";
import { Button, Field, Input, Alert, Spinner } from "../components/ui";

export default function RegisterAdmin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password should be at least 8 characters.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords don't match.");
      return;
    }

    setSaving(true);
    try {
      await registerAdmin({ name: form.name, email: form.email, password: form.password });
      navigate("/login", { state: { justRegistered: true } });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Couldn't create the admin account. It may already exist."
      );
    } finally {
      setSaving(false);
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
            Set up the account that runs the gym.
          </p>
          <p className="mt-4 max-w-sm text-[15px] text-white/65">
            This is a one-time step — the first admin account. From here you'll add trainers,
            members, and plans.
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

          <div className="mb-1.5 flex items-center gap-2 text-primary-600">
            <ShieldCheck size={16} strokeWidth={2.25} />
            <span className="text-[13px] font-medium">First-time setup</span>
          </div>
          <h1 className="font-display text-[26px] font-semibold uppercase tracking-wide text-ink">
            Create the admin account
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            This only works once — the backend refuses it if an admin already exists.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {error && <Alert>{error}</Alert>}
            <Field label="Full name">
              <Input
                required
                autoFocus
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@ironclad.gym"
              />
            </Field>
            <Field label="Password" hint="At least 8 characters.">
              <Input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
              />
            </Field>
            <Field label="Confirm password">
              <Input
                type="password"
                required
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                placeholder="••••••••"
              />
            </Field>
            <Button type="submit" size="lg" className="mt-2 w-full" disabled={saving}>
              {saving && <Spinner />} Create admin account
            </Button>
          </form>

          <p className="mt-6 text-center text-[13px] text-ink-soft">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-primary-600 hover:text-primary-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
