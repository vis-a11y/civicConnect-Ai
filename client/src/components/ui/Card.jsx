export function Card({ className = '', children, hoverEffect = false, ...props }) {
  return (
    <div
      className={`rounded-xl border border-white/10 bg-surface/60 backdrop-blur-xl shadow-2xl p-6 ${hoverEffect ? 'transition-transform duration-200 hover:-translate-y-1' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
