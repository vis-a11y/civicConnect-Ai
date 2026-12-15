const VARIANTS = {
  default: 'bg-white/10 text-gray-200 border-white/20',
  success: 'bg-success/20 text-success border-success/30',
  warning: 'bg-warning/20 text-warning border-warning/30',
  danger: 'bg-danger/20 text-danger border-danger/30',
  ai: 'bg-ai/20 text-indigo-400 border-ai/30',
  primary: 'bg-primary/20 text-primaryFocus border-primary/30',
};

export function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${VARIANTS[variant] || VARIANTS.default} ${className}`}
    >
      {children}
    </span>
  );
}
