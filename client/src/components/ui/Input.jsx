export function Input({ className = '', type = 'text', error, ...props }) {
  return (
    <div className="w-full">
      <input
        type={type}
        className={`flex h-12 w-full rounded-lg border bg-black/20 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
          error
            ? 'border-danger focus:ring-danger/50'
            : 'border-white/10 focus:ring-primary/50 focus:border-transparent'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger">{error.message || error}</p>}
    </div>
  );
}
