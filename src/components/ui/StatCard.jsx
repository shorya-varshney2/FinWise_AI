import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useFormatters } from '../../hooks/useFormatters';
import { formatPercentageDelta } from '../../utils/formatters';
import Badge from './Badge';
import Card from './Card';

/**
 * Reusable KPI overview card supporting currency amounts and percentage/text values.
 */
export default function StatCard({
  title,
  amount,
  formattedValue,
  delta,
  deltaLabel,
  trend = 'up',
  isPositiveGood = true,
  subtitle,
  icon: Icon,
  highlight = false,
}) {
  const { formatMoney } = useFormatters();

  const isFavorable =
    (trend === 'up' && isPositiveGood) || (trend === 'down' && !isPositiveGood);

  const badgeVariant = highlight
    ? 'neutral'
    : isFavorable
      ? 'success'
      : 'danger';

  const TrendIcon = trend === 'down' ? ArrowDownRight : ArrowUpRight;
  const displayValue =
    formattedValue !== undefined ? formattedValue : formatMoney(amount);

  return (
    <Card
      className={`group relative overflow-hidden hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_rgba(84,21,43,0.16)] ${
        highlight
          ? 'border-[#54152B] bg-gradient-to-br from-[#54152B] to-[#7A1F3D] text-[#FFF8EC]'
          : 'bg-white text-[#241017]'
      }`}
    >
      {highlight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#FFF8EC]/10 blur-xl"
        />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-xs font-semibold uppercase tracking-wider ${
              highlight ? 'text-[#FFF8EC]/80' : 'text-[#6E5660]'
            }`}
          >
            {title}
          </p>
          <p
            className={`mt-2.5 truncate text-2xl font-bold tracking-tight sm:text-[1.6rem] ${
              highlight ? 'text-white' : 'text-[#241017]'
            }`}
          >
            {displayValue}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
            highlight
              ? 'bg-white/15 text-[#FFF8EC]'
              : 'bg-[#FFF8EC] text-[#54152B] ring-1 ring-[#54152B]/10'
          }`}
        >
          {Icon && <Icon className="h-5 w-5" />}
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2">
        {(delta !== undefined || deltaLabel) && (
          <Badge
            variant={badgeVariant}
            className={
              highlight
                ? 'border-white/20 bg-white/15 text-[#FFF8EC]'
                : undefined
            }
          >
            <TrendIcon className="h-3.5 w-3.5" />
            <span>{deltaLabel || formatPercentageDelta(delta)}</span>
          </Badge>
        )}
        <span
          className={`text-xs ${
            highlight ? 'text-[#FFF8EC]/80' : 'text-[#6E5660]'
          }`}
        >
          {subtitle}
        </span>
      </div>
    </Card>
  );
}
