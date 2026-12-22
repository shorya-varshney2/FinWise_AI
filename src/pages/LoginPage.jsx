import { LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { useAuth } from '../context/AuthContext';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Unable to sign in. Please try again.'
  );
}

export default function LoginPage() {
  const { authError, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!emailPattern.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue to your FinWise AI workspace."
    >
      {(error || authError || location.state?.message) && (
        <div
          role={error || authError ? 'alert' : 'status'}
          className={`mb-5 rounded-xl border px-3.5 py-3 text-sm ${
            error || authError
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {error || authError || location.state.message}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-semibold text-[#54152B]"
          >
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A707A]" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFFDF8] py-3 pr-3 pl-10 text-sm outline-none transition placeholder:text-[#AA98A0] focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/15"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-semibold text-[#54152B]"
          >
            Password
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A707A]" />
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFFDF8] py-3 pr-3 pl-10 text-sm outline-none transition placeholder:text-[#AA98A0] focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/15"
              placeholder="Enter your password"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#54152B] px-4 py-3 text-sm font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1F3D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#6E5660]">
        New to FinWise AI?{' '}
        <Link
          to="/signup"
          className="font-bold text-[#7A1F3D] underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
