import {
  ArrowLeftRight,
  BarChart3,
  Layers,
  LayoutDashboard,
  PieChart,
  Receipt,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  UserCircle,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { NAVIGATION_SECTIONS } from '../../data/mockFinancialData';

const ICON_MAP = {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  Receipt,
  PieChart,
  Layers,
  Target,
  Sparkles,
  BarChart3,
  Settings,
  UserCircle,
};

/**
 * Responsive brand sidebar with grouped sections:
 * DASHBOARD, MY FINANCES, PLANNING, INTELLIGENCE, ACCOUNT.
 */
export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#241017]/50 backdrop-blur-xs transition-opacity lg:hidden"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col bg-gradient-to-b from-[#54152B] via-[#54152B] to-[#3E0E1F] text-[#FFF8EC] shadow-2xl transition-transform duration-300 ease-out print:hidden lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-4">
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 focus:outline-none"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF8EC] text-[#54152B] shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-white">
                FinWise <span className="text-[#F5C6AA]">AI</span>
              </span>
              <span className="block text-[11px] font-medium tracking-wide text-[#FFF8EC]/65">
                Wealth Intelligence
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#FFF8EC]/80 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Grouped Navigation Links */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-4">
          {NAVIGATION_SECTIONS.map((group) => (
            <div key={group.section} className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-[#FFF8EC]/45">
                {group.section}
              </p>

              {group.items.map((item) => {
                const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group flex items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-[#7A1F3D] text-white shadow-sm ring-1 ring-white/15'
                          : 'text-[#FFF8EC]/78 hover:bg-white/8 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3">
                          <Icon
                            className={`h-[17px] w-[17px] transition-transform duration-150 group-hover:scale-105 ${
                              isActive ? 'text-[#FFF8EC]' : 'text-[#FFF8EC]/70'
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>

                        {item.badge && (
                          <span className="rounded-full bg-[#FFF8EC]/18 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#FFF8EC]">
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom AI Highlight Card */}
        <div className="shrink-0 border-t border-white/10 p-3.5">
          <div className="rounded-2xl border border-white/12 bg-[#7A1F3D]/55 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5C6AA]">
              <Sparkles className="h-4 w-4" />
              <span>AI Assistant Preview</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#FFF8EC]/80">
              Ask plan-aware questions using your real financial records and active plan.
            </p>
            <NavLink
              to="/ai-assistant"
              onClick={onClose}
              className="mt-2.5 inline-flex w-full items-center justify-center rounded-xl bg-[#FFF8EC] px-3 py-1.5 text-xs font-bold text-[#54152B] transition hover:bg-white"
            >
              Open AI Assistant
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
}
