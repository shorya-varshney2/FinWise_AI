import { CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { usePlans } from '../context/PlansContext';
import { useSettings } from '../context/SettingsContext';
import { useFormatters } from '../hooks/useFormatters';
import {
  CURRENCY_CONFIGS,
  DATE_FORMAT_OPTIONS,
} from '../utils/formatters';

/**
 * Workspace Settings managing currency (INR default), date format (DD/MM/YYYY default),
 * theme preferences, notifications, and demo data reset controls.
 */
export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { preferences, updatePreferences, resetSettings } = useSettings();
  const { resetDemoPlans } = usePlans();
  const { formatMoney, formatDisplayDate } = useFormatters();

  const [savedToast, setSavedToast] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  function showSavedMessage(msg) {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 2500);
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      {savedToast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedToast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Currency & Date Localization */}
        <Card className="space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#241017]">
              Currency & Date Preferences
            </h2>
            <p className="mt-0.5 text-xs text-[#6E5660]">
              Default localization uses Indian Rupee (₹ / en-IN) and DD/MM/YYYY.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-currency"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Display Currency
            </label>
            <select
              id="settings-currency"
              value={preferences.currency}
              onChange={(event) => {
                void updateUser({ currency: 'INR' });
                updatePreferences({ currency: event.target.value });
                showSavedMessage('Currency preference updated.');
              }}
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2.5 text-sm font-semibold text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            >
              {Object.values(CURRENCY_CONFIGS).filter((cfg) => cfg.code === 'INR').map((cfg) => (
                <option key={cfg.code} value={cfg.code}>
                  {cfg.label} — {cfg.locale}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-[#6E5660]">
              Live preview:{' '}
              <strong className="text-[#54152B]">
                {formatMoney(100000)}
              </strong>{' '}
              and{' '}
              <strong className="text-[#54152B]">
                {formatMoney(10000000)}
              </strong>
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-date-format"
              className="mb-1.5 block text-xs font-semibold text-[#54152B]"
            >
              Date Format
            </label>
            <select
              id="settings-date-format"
              value={preferences.dateFormat}
              onChange={(event) => {
                void updateUser({ dateFormat: event.target.value });
                updatePreferences({ dateFormat: event.target.value });
                showSavedMessage('Date format preference updated.');
              }}
              className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2.5 text-sm font-semibold text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
            >
              {DATE_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-[#6E5660]">
              Date preview:{' '}
              <strong className="text-[#54152B]">
                {formatDisplayDate('2026-12-01')}
              </strong>
            </p>
          </div>
        </Card>

        {/* Theme & Notification Preferences */}
        <Card className="space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#241017]">
              Theme & Notification Preferences
            </h2>
            <p className="mt-0.5 text-xs text-[#6E5660]">
              Customize surface mood and alert toggles.
            </p>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#54152B]">
              Brand Surface Style
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                {
                  id: 'warm-cream',
                  label: 'Warm Cream',
                  swatch: '#FFF8EC',
                },
                {
                  id: 'burgundy-classic',
                  label: 'Burgundy Classic',
                  swatch: '#54152B',
                },
                {
                  id: 'soft-ivory',
                  label: 'Soft Ivory',
                  swatch: '#FDFBF7',
                },
              ].map((themeOpt) => (
                <button
                  key={themeOpt.id}
                  type="button"
                  onClick={() => {
                    updatePreferences({ theme: themeOpt.id });
                    showSavedMessage(`Theme set to ${themeOpt.label}.`);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-bold transition ${
                    preferences.theme === themeOpt.id
                      ? 'border-[#54152B] bg-[#FFF8EC] text-[#54152B] ring-1 ring-[#54152B]/20'
                      : 'border-[#54152B]/12 bg-white text-[#241017]'
                  }`}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-[#54152B]/20"
                    style={{ backgroundColor: themeOpt.swatch }}
                  />
                  <span>{themeOpt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#54152B]/10 pt-4">
            <p className="text-xs font-semibold text-[#54152B]">
              Platform Alerts
            </p>
            {[
              {
                key: 'budgetWarnings',
                label: 'Budget threshold warnings (75% & 100%)',
              },
              {
                key: 'aiInsights',
                label: 'AI financial insights & savings recommendations',
              },
              {
                key: 'weeklyDigest',
                label: 'Weekly cash-flow summary digest',
              },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/40 px-3.5 py-2.5 text-xs font-medium text-[#241017]"
              >
                <span>{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(preferences.notifications?.[toggle.key])}
                  onChange={(event) => {
                    updatePreferences({
                      notifications: { [toggle.key]: event.target.checked },
                    });
                    showSavedMessage('Notification preferences saved.');
                  }}
                  className="h-4 w-4 rounded accent-[#54152B]"
                />
              </label>
            ))}
          </div>
        </Card>

        {/* Account & Profile Shortcut */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#54152B]" />
            <div>
              <h2 className="text-base font-bold text-[#241017]">
                Account Settings
              </h2>
              <p className="text-xs text-[#6E5660]">
                Signed in as {user.name} ({user.email})
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#6E5660]">
            Your account is authenticated by the FinWise AI backend. You can
            update additional local profile details on the Profile page.
          </p>
          <Link
            to="/profile"
            className="inline-flex items-center rounded-xl bg-[#54152B] px-4 py-2 text-xs font-bold text-[#FFF8EC] transition hover:bg-[#7A1F3D]"
          >
            Edit User Profile
          </Link>
        </Card>

        {/* Demo Data Restore */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="h-5 w-5 text-[#7A1F3D]" />
            <div>
              <h2 className="text-base font-bold text-[#241017]">
                Workspace Local Data
              </h2>
              <p className="text-xs text-[#6E5660]">
                Restore hypothetical plans and preferences. MongoDB goals, budgets, and transactions remain unchanged.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800 transition hover:bg-rose-100"
          >
            Reload Local Preferences
          </button>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetSettings();
          resetDemoPlans();
          setConfirmResetOpen(false);
          showSavedMessage('Local settings restored and MongoDB plans reloaded.');
        }}
        title="Restore Local Defaults"
        message="This restores hypothetical financial plans and preferences. Your MongoDB goals, budgets, and transaction records will remain unchanged."
        confirmLabel="Restore Local Defaults"
      />
    </div>
  );
}
