'use client';

import { BentoButton } from '../bento-ui';

export const TITLE = 'text-[28px] font-bold leading-[34px] text-black';

// Next and Skip, under every step.
export function Actions({
  onNext,
  onSkip,
  loading,
}: {
  onNext: () => void;
  onSkip: () => void;
  loading?: boolean;
}) {
  return (
    <div className="mt-10 flex items-center gap-8">
      <BentoButton
        className="h-[42px] w-[194px] !rounded-lg"
        loading={loading}
        onClick={onNext}
      >
        Next
      </BentoButton>
      <button
        type="button"
        onClick={onSkip}
        disabled={loading}
        className="text-[15px] font-semibold text-black active:scale-95"
      >
        Skip
      </button>
    </div>
  );
}
