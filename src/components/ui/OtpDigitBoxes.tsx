'use client';

import React, { useRef, useState } from 'react';
import { Info } from 'lucide-react';

export function OtpDigitBoxes({
  value,
  onChange,
  length = 8,
  disabled = false,
}: {
  value: string;
  onChange: (val: string) => void;
  length?: number;
  disabled?: boolean;
}) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const [showSpamTip, setShowSpamTip] = useState(false);
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  const handleChange = (idx: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = digits.slice();
      next[idx] = '';
      onChange(next.join(''));
      return;
    }
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, length);
      onChange(pasted);
      const focusIdx = Math.min(pasted.length, length - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }
    const next = digits.slice();
    next[idx] = cleaned;
    onChange(next.join(''));
    if (idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-center gap-1 sm:gap-1.5">
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={length}
            disabled={disabled}
            value={digit}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            aria-label={`OTP digit ${idx + 1}`}
            className="w-8 h-10 sm:w-9 sm:h-11 border border-slate-200 focus:border-slate-900 rounded-xl text-center font-mono text-sm sm:text-base font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:bg-slate-50"
          />
        ))}
      </div>
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setShowSpamTip((prev) => !prev)}
          aria-label="OTP email help"
          title="If you are not seeing mail, check your spam or junk box"
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
            showSpamTip
              ? 'bg-blue-50 text-blue-600'
              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          <span>Not seeing the mail?</span>
        </button>
      </div>
      {showSpamTip && (
        <p className="text-[11px] text-slate-600 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 text-center leading-relaxed">
          If you are not seeing the mail, please check your <strong>Spam</strong> or <strong>Junk</strong> box.
        </p>
      )}
    </div>
  );
}
