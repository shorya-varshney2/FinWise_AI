import { LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { useAuth } from '../context/AuthContext';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordHasLetterAndNumber = /(?=.*[A-Za-z])(?=.*\d)/;

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Unable to create your account. Please try again.'
  );
}

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Enter your name.');
      return;
    }
    if (!emailPattern.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72 ||
      !passwordHasLetterAndNumber.test(password)
    ) {
      setError('Use at least 8 characters with a letter and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signup({ name: name.trim(), email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up your secure account to access your financial workspace."
    >
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div>
          <label
            htmlFor="signup-name"
            className="mb-1.5 block text-sm font-semibold text-[#54152B]"
          >
            Full name
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A707A]" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              maxLength={100}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFFDF8] py-3 pr-3 pl-10 text-sm outline-none transition placeholder:text-[#AA98A0] focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/15"
              placeholder="Your name"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="mb-1.5 block text-sm font-semibold text-[#54152B]"
          >
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A707A]" />
            <input
              id="signup-email"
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
            htmlFor="signup-password"
            className="mb-1.5 block text-sm font-semibold text-[#54152B]"
          >
            Password
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A707A]" />
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              maxLength={72}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFFDF8] py-3 pr-3 pl-10 text-sm outline-none transition placeholder:text-[#AA98A0] focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/15"
              placeholder="At least 8 characters"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="signup-confirm-password"
            className="mb-1.5 block text-sm font-semibold text-[#54152B]"
          >
            Confirm password
          </label>
          <input
            id="signup-confirm-password"
            type="password"
            autoComplete="new-password"
            maxLength={72}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFFDF8] px-3.5 py-3 text-sm outline-none transition placeholder:text-[#AA98A0] focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/15"
            placeholder="Re-enter your password"
          />
        </div>

        <p className="text-xs leading-relaxed text-[#6E5660]">
          Passwords must contain a letter and a number. Your password is never
          saved in browser storage.
        </p>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#54152B] px-4 py-3 text-sm font-bold text-[#FFF8EC] shadow-sm transition hover:bg-[#7A1F3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1F3D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-[#6E5660]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-bold text-[#7A1F3D] underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
