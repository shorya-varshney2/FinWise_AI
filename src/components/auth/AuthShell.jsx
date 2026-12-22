import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AuthShell({ children, subtitle, title }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FFF8EC] px-4 py-10 text-[#241017] sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-[#F5C6AA]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -left-24 h-96 w-96 rounded-full bg-[#7A1F3D]/10 blur-3xl"
      />

      <div className="relative w-full max-w-md">
        <Link
          to="/login"
          className="mb-7 flex items-center justify-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A1F3D]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#54152B] text-[#FFF8EC] shadow-md">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-[#54152B]">
            FinWise <span className="text-[#7A1F3D]">AI</span>
          </span>
        </Link>

        <section className="rounded-3xl border border-[#54152B]/10 bg-white/95 p-6 shadow-xl shadow-[#54152B]/10 sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7A1F3D]">
              Wealth Intelligence
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#241017]">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6E5660]">
              {subtitle}
            </p>
          </div>
          {children}
        </section>

        <p className="mt-5 text-center text-xs text-[#6E5660]">
          Your financial workspace, designed around you.
        </p>
      </div>
    </main>
  );
}
