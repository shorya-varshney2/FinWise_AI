/**
 * Reusable surface container matching FinWise AI's warm SaaS aesthetic.
 */
export default function Card({ children, className = '', padding = 'p-5 sm:p-6' }) {
  return (
    <section
      className={`rounded-2xl border border-[#54152B]/10 bg-white shadow-[0_6px_24px_-8px_rgba(84,21,43,0.08)] transition-all duration-200 ${padding} ${className}`}
    >
      {children}
    </section>
  );
}
