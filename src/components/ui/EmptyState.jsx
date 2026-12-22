/**
 * Consistent empty state block used across tables, charts, and filtered views.
 */
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#54152B]/18 bg-[#FFF8EC]/55 px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#54152B] shadow-2xs ring-1 ring-[#54152B]/10">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p className="text-sm font-bold text-[#241017]">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-xs text-[#6E5660]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
