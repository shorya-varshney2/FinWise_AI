const VARIANT_CLASSES = {
  neutral: 'bg-[#FFF8EC] text-[#54152B] border-[#54152B]/15',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  danger: 'bg-rose-50 text-rose-700 border-rose-200/80',
  warning: 'bg-amber-50 text-amber-800 border-amber-200/80',
  brand: 'bg-[#54152B] text-[#FFF8EC] border-[#54152B]',
  burgundySoft: 'bg-[#7A1F3D]/10 text-[#7A1F3D] border-[#7A1F3D]/20',
};

/**
 * Compact pill badge for status, deltas, and AI labels.
 */
export default function Badge({ children, variant = 'neutral', className = '' }) {
  const style = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${style} ${className}`}
    >
      {children}
    </span>
  );
}
