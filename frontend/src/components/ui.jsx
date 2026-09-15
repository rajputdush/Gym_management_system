export function Button({ variant = "primary", size = "md", className = "", ...props }) {
  const sizes = {
    sm: "h-8 px-3 text-[13px]",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-[15px]",
  };
  const variants = {
    primary: "bg-primary-600 text-white hover:bg-primary-700 disabled:bg-primary-300",
    secondary: "bg-white text-ink border border-line hover:border-iron-500",
    ghost: "text-ink-soft hover:text-ink hover:bg-black/[0.04]",
    danger: "bg-danger-500 text-white hover:bg-danger-600",
    dark: "bg-iron-900 text-white hover:bg-iron-800",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded font-semibold tracking-[0.01em] transition-colors disabled:cursor-not-allowed ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-danger-500">{error}</span>}
    </label>
  );
}

export function Input(props) {
  return (
    <input
      className="h-10 w-full rounded border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-faint focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
      {...props}
    />
  );
}

export function Select({ children, ...props }) {
  return (
    <select
      className="h-10 w-full rounded border border-line bg-white px-3 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
      {...props}
    >
      {children}
    </select>
  );
}

export function Card({ className = "", children }) {
  return (
    <div className={`rounded border border-line bg-white ${className}`}>
      {children}
    </div>
  );
}

export function Badge({ tone = "neutral", children }) {
  const tones = {
    neutral: "bg-black/[0.05] text-ink-soft",
    primary: "bg-primary-50 text-primary-700",
    success: "bg-success-50 text-success-600",
    steel: "bg-steel-50 text-steel-600",
    danger: "bg-danger-100 text-danger-600",
  };
  return (
    <span className={`inline-flex items-center rounded px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function PageHeader({ eyebrow, title, action }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 border-b-2 border-iron-900 pb-5">
      <div>
        {eyebrow && (
          <p className="mb-1 flex items-center gap-2 text-[13px] font-medium text-primary-600">
            <span className="h-[3px] w-4 bg-primary-600" />
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[32px] font-semibold uppercase leading-none tracking-wide text-ink">
          {title}
        </h1>
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, sub, tone = "ink" }) {
  const toneClass = tone === "primary" ? "text-primary-600" : "text-ink";
  return (
    <div className="rounded border border-line bg-white p-5">
      <p className="text-[12px] font-medium uppercase tracking-wide text-ink-faint">{label}</p>
      <p className={`mt-2 font-display text-[36px] font-semibold leading-none ${toneClass}`}>{value}</p>
      {sub && <p className="mt-2 border-t border-line pt-2 text-xs text-ink-faint">{sub}</p>}
    </div>
  );
}

export function EmptyState({ title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded border border-dashed border-line px-6 py-16 text-center">
      <p className="font-display text-lg font-semibold uppercase text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-sm text-ink-soft">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = "max-w-lg" }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-iron-900/60 px-4 py-10 backdrop-blur-[1px]">
      <div className={`w-full ${width} rounded border border-line bg-white shadow-panel`}>
        <div className="flex items-center justify-between border-b-2 border-iron-900 px-6 py-4">
          <h2 className="font-display text-lg font-semibold uppercase tracking-wide text-ink">{title}</h2>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded text-ink-soft hover:bg-black/[0.05] hover:text-ink"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function Alert({ tone = "danger", children }) {
  const tones = {
    danger: "bg-danger-100 text-danger-600 border-danger-500/30",
    primary: "bg-success-50 text-success-600 border-success-500/30",
  };
  return (
    <div className={`rounded border px-3 py-2.5 text-[13px] ${tones[tone]}`}>{children}</div>
  );
}

export function Spinner({ className = "" }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}
