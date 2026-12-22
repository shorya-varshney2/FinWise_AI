import { CheckCircle2, Mail, MapPin, Phone, Shield, User } from 'lucide-react';
import { useState } from 'react';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { usePlans } from '../context/PlansContext';
import { useSettings } from '../context/SettingsContext';
import { useFormatters } from '../hooks/useFormatters';

/**
 * User Profile page allowing edits to personal profile details and
 * displaying account overview metrics.
 */
export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { userProfile, updateProfile } = useSettings();
  const { transactions, goals } = useFinance();
  const { plans, activePlan } = usePlans();
  const { formatMoney, currency } = useFormatters();

  const [formState, setFormState] = useState(() => ({
    ...userProfile,
    name: user.name,
    email: user.email,
  }));
  const [saved, setSaved] = useState(false);
  const [profileError, setProfileError] = useState('');

  const initials = (user.name || 'FW')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  async function handleSubmit(event) {
    event.preventDefault();
    setProfileError('');
    try {
      await updateUser({
        name: formState.name,
        currency: 'INR',
      });
      updateProfile({
        ...formState,
        email: user.email,
        monthlySavingsTarget: Number(formState.monthlySavingsTarget) || 0,
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      setProfileError(
        error.response?.data?.message ||
          error.message ||
          'Unable to update profile.',
      );
    }
  }

  return (
    <div className="animate-fade-slide-up space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Identity Summary Card */}
        <Card className="space-y-5 lg:col-span-1">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#54152B] text-xl font-extrabold text-[#FFF8EC] shadow-md">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#241017]">
                {user.name}
              </h2>
              <p className="text-xs font-medium text-[#6E5660]">
                {userProfile.occupation || 'FinWise account'}
              </p>
              <Badge variant="burgundySoft" className="mt-1.5">
                Authenticated account
              </Badge>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#54152B]/10 pt-4 text-xs text-[#6E5660]">
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#7A1F3D]" />
              <span>{user.email}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#7A1F3D]" />
              <span>{userProfile.phone}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#7A1F3D]" />
              <span>{userProfile.city}</span>
            </p>
            <p className="flex items-center gap-2">
              <Shield className="h-3.5 w-3.5 text-[#7A1F3D]" />
              <span>PAN: {userProfile.panMasked}</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[#54152B]/10 pt-4 text-xs">
            <div className="rounded-xl bg-[#FFF8EC] p-3">
              <p className="text-[#6E5660]">Active Plan</p>
              <p className="mt-1 truncate font-bold text-[#54152B]">
                {activePlan?.name}
              </p>
            </div>
            <div className="rounded-xl bg-[#FFF8EC] p-3">
              <p className="text-[#6E5660]">Saved Plans</p>
              <p className="mt-1 font-bold text-[#54152B]">{plans.length}</p>
            </div>
            <div className="rounded-xl bg-[#FFF8EC] p-3">
              <p className="text-[#6E5660]">Transactions</p>
              <p className="mt-1 font-bold text-[#241017]">
                {transactions.length}
              </p>
            </div>
            <div className="rounded-xl bg-[#FFF8EC] p-3">
              <p className="text-[#6E5660]">Goals ({currency})</p>
              <p className="mt-1 font-bold text-[#241017]">{goals.length}</p>
            </div>
          </div>
        </Card>

        {/* Editable Profile Form */}
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-2.5 border-b border-[#54152B]/10 pb-4">
            <User className="h-5 w-5 text-[#54152B]" />
            <div>
              <h2 className="text-base font-bold text-[#241017]">
                Personal & Financial Profile
              </h2>
              <p className="text-xs text-[#6E5660]">
                Account name and email are read-only. Other profile details are
                stored locally in this browser.
              </p>
            </div>
          </div>

          {saved && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>Profile details updated successfully.</span>
            </div>
          )}
          {profileError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800"
            >
              {profileError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-xs font-semibold text-[#54152B]"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={formState.name}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                }
                maxLength={100}
                className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-semibold text-[#54152B]"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user.email}
                readOnly
                className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFF8EC] px-3 py-2 text-sm text-[#241017]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1.5 block text-xs font-semibold text-[#54152B]"
              >
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="text"
                value={formState.phone}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...prev,
                    phone: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-occupation"
                className="mb-1.5 block text-xs font-semibold text-[#54152B]"
              >
                Occupation
              </label>
              <input
                id="profile-occupation"
                type="text"
                value={formState.occupation}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...prev,
                    occupation: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="mb-1.5 block text-xs font-semibold text-[#54152B]"
              >
                City
              </label>
              <input
                id="profile-city"
                type="text"
                value={formState.city}
                onChange={(event) =>
                  setFormState((prev) => ({ ...prev, city: event.target.value }))
                }
                className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-target"
                className="mb-1.5 block text-xs font-semibold text-[#54152B]"
              >
                Monthly Savings Target ({formatMoney(formState.monthlySavingsTarget)})
              </label>
              <input
                id="profile-target"
                type="number"
                min="0"
                value={formState.monthlySavingsTarget}
                onChange={(event) =>
                  setFormState((prev) => ({
                    ...prev,
                    monthlySavingsTarget: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
              />
            </div>

            <div className="flex justify-end border-t border-[#54152B]/10 pt-4 sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-[#54152B] px-5 py-2.5 text-xs font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D]"
              >
                Save Profile
              </button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
