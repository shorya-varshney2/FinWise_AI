import { Bell, Layers, LogOut, Menu } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePlans } from '../../context/PlansContext';
import { ALL_NAVIGATION_ITEMS } from '../../data/mockFinancialData';
import { useFormatters } from '../../hooks/useFormatters';

/**
 * Sticky top header displaying active route context, active plan switcher,
 * configured currency indicator, and user profile link.
 */
export default function Header({ onOpenMenu }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { plans, activePlan, setActivePlanId } = usePlans();
  const { currency, currencySymbol } = useFormatters();

  const activeRoute =
    ALL_NAVIGATION_ITEMS.find((item) => item.path === pathname) ||
    ALL_NAVIGATION_ITEMS[0];

  const initials = (user?.name || 'FW')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#54152B]/10 bg-[#FFF8EC]/92 backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile menu button + Page title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#54152B]/15 bg-white text-[#54152B] shadow-2xs transition hover:bg-[#54152B] hover:text-[#FFF8EC] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-[#241017] sm:text-xl">
              {activeRoute.label}
            </h1>
            <p className="hidden truncate text-xs text-[#6E5660] sm:block">
              {activeRoute.description}
            </p>
          </div>
        </div>

        {/* Right: Active plan switcher, currency badge, notifications, and account */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {activePlan && (
            <div className="hidden items-center gap-1.5 rounded-xl border border-[#54152B]/12 bg-white px-2.5 py-1.5 md:inline-flex">
              <Layers className="h-3.5 w-3.5 text-[#7A1F3D]" />
              <label htmlFor="header-plan-select" className="sr-only">
                Active financial plan
              </label>
              <select
                id="header-plan-select"
                value={activePlan.id}
                onChange={(event) => setActivePlanId(event.target.value)}
                className="max-w-44 cursor-pointer bg-transparent text-xs font-semibold text-[#54152B] focus:outline-none"
              >
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Link
            to="/settings"
            title="Currency & localization settings"
            className="hidden items-center gap-1 rounded-xl border border-[#54152B]/12 bg-white px-2.5 py-2 text-xs font-bold text-[#54152B] transition hover:border-[#7A1F3D]/40 sm:inline-flex"
          >
            <span>{currencySymbol}</span>
            <span>{currency}</span>
          </Link>

          <Link
            to="/budgets"
            aria-label="Budget alerts and notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#54152B]/12 bg-white text-[#54152B] transition hover:border-[#7A1F3D]/40 hover:bg-[#FFF8EC]"
          >
            <Bell className="h-4 w-4" />
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#7A1F3D] ring-2 ring-white"
            />
          </Link>

          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-xl border border-[#54152B]/12 bg-white py-1.5 pr-2.5 pl-1.5 transition hover:border-[#7A1F3D]/35"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#54152B] text-xs font-bold text-[#FFF8EC]">
              {initials}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-bold leading-none text-[#241017]">
                {user?.name}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-[#6E5660]">
                {user?.email}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#54152B]/12 bg-white px-2.5 text-xs font-semibold text-[#54152B] transition hover:border-[#7A1F3D]/40 hover:bg-[#FFF8EC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1F3D]"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
