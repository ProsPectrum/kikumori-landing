export default function AgeGateModal({ open, onAdult, onMinor, onCancel }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#16141c] p-6 text-left shadow-2xl">
        <p className="text-xs uppercase tracking-[0.2em] text-[#e8b4b8]">
          Sensitive content
        </p>
        <h2 id="age-gate-title" className="mt-2 text-2xl font-semibold text-[#f7f3ea]">
          Age confirmation
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#cfc6b8]">
          Exclusive content is for adults. Please confirm your age to continue.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onAdult}
            className="rounded-full bg-[#f7f3ea] px-5 py-3 text-sm font-semibold text-[#16141c]"
          >
            I am 18 or older
          </button>
          <button
            type="button"
            onClick={onMinor}
            className="rounded-full border border-white/15 px-5 py-3 text-sm text-[#cfc6b8]"
          >
            I am under 18
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-white/15 px-5 py-3 text-sm text-[#cfc6b8]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
