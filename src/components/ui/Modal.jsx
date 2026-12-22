import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const MAX_WIDTH_CLASSES = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
};

/**
 * Accessible reusable modal dialog container with Escape-to-close support.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'lg',
  children,
}) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (panelRef.current) {
      panelRef.current.scrollTop = 0;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[100] bg-[#241017]/55 backdrop-blur-xs transition-opacity"
      />
      <div
        ref={panelRef}
        className={`relative z-[101] w-full ${MAX_WIDTH_CLASSES[size] || MAX_WIDTH_CLASSES.lg} max-h-[calc(100vh-32px)] overflow-y-auto overscroll-contain rounded-2xl border border-[#54152B]/15 bg-white p-5 shadow-2xl sm:p-6`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#54152B]/10 pb-4">
          <div>
            <h2
              id="modal-title"
              className="text-lg font-bold tracking-tight text-[#241017]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs text-[#6E5660]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-[#6E5660] transition hover:bg-[#FFF8EC] hover:text-[#54152B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
