import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';

/**
 * Duplicates a financial plan with a new unique ID and user-chosen name,
 * keeping its baseline and values strictly independent from the source.
 */
export default function DuplicatePlanModal({
  isOpen,
  onClose,
  sourcePlan,
  onDuplicate,
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && sourcePlan) {
      setName(`${sourcePlan.name} (Copy)`);
      setError('');
    }
  }, [isOpen, sourcePlan]);

  if (!sourcePlan) return null;

  function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Please enter a name for the duplicated plan.');
      return;
    }
    onDuplicate(sourcePlan.id, name.trim());
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Duplicate Financial Plan"
      subtitle={`Creates an independent copy of "${sourcePlan.name}" with all assumptions and a fresh saved baseline.`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="duplicate-plan-name"
            className="mb-1.5 block text-xs font-semibold text-[#54152B]"
          >
            New Plan Name
          </label>
          <input
            id="duplicate-plan-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Car Purchase Plan — Hybrid Option"
            className="w-full rounded-xl border border-[#54152B]/15 bg-white px-3 py-2 text-sm text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
          />
          {error && <p className="mt-1 text-xs text-rose-700">{error}</p>}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-[#54152B]/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#54152B]/15 bg-white px-4 py-2 text-xs font-semibold text-[#54152B]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#54152B] px-5 py-2 text-xs font-bold text-[#FFF8EC] hover:bg-[#7A1F3D]"
          >
            Create Duplicate
          </button>
        </div>
      </form>
    </Modal>
  );
}
