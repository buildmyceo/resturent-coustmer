'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Globe, AlertTriangle, Check, ArrowRight, Flag, X } from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  AppLanguageCode,
  getLanguageMeta,
} from '@/lib/i18n/languages';
import { useAppLanguage } from '@/components/providers/LanguageProvider';

const TOTAL_SEGMENTS = 20;
const PROGRESS_STEPS = ['Saving', 'Loading', 'Updating', 'Complete'];

export function LanguageSwitcherCard({
  title = 'Language',
  description = 'Choose your own preferred language for this app. Other users and apps are not affected.',
  reportHref = 'mailto:support@ceovaai.com?subject=Translation%20Issue%20Report',
}: {
  title?: string;
  description?: string;
  reportHref?: string;
}) {
  const { lang, setLanguage } = useAppLanguage();
  const [draft, setDraft] = useState<AppLanguageCode>(lang);
  const [pending, setPending] = useState<{ from: AppLanguageCode; to: AppLanguageCode } | null>(null);

  const [progressOpen, setProgressOpen] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [done, setDone] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    setDraft(lang);
  }, [lang]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const currentMeta = getLanguageMeta(lang);
  const isDirty = draft !== lang;
  const filledSegments = Math.round((progressPct / 100) * TOTAL_SEGMENTS);

  const handleConfirm = async () => {
    if (!pending) return;
    const target = pending.to;
    setPending(null);
    setProgressOpen(true);
    setDone(false);
    setProgressPct(10);
    setStepIdx(0);

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    timersRef.current.push(
      setTimeout(() => {
        setProgressPct(30);
        setStepIdx(0);
      }, 160),
      setTimeout(() => {
        setProgressPct(60);
        setStepIdx(1);
      }, 460)
    );

    await setLanguage(target);

    timersRef.current.push(
      setTimeout(() => {
        setProgressPct(88);
        setStepIdx(2);
      }, 780),
      setTimeout(() => {
        setProgressPct(100);
        setStepIdx(3);
        setDone(true);
      }, 1100),
      setTimeout(() => {
        setProgressOpen(false);
      }, 1650)
    );
  };

  const handleCancel = () => {
    setDraft(lang);
    setPending(null);
  };

  return (
    <div
      className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
      data-no-translate="true"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl border border-zinc-200 bg-zinc-50 flex items-center justify-center text-zinc-900 shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-950">{title}</h3>
            <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
          </div>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-zinc-900 bg-zinc-100 border border-zinc-200 px-2.5 py-1 rounded-md">
          {currentMeta.name}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <select
          aria-label={title}
          value={draft}
          onChange={(e) => setDraft(e.target.value as AppLanguageCode)}
          className="flex-1 h-10 px-3 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-900 focus:outline-none focus:border-zinc-950 transition-colors cursor-pointer"
        >
          {SUPPORTED_LANGUAGES.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.name}
              {opt.nativeName !== opt.name ? ` — ${opt.nativeName}` : ''}
              {opt.isDefault ? ' (Default)' : ''}
              {opt.note ? ` · ${opt.note}` : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!isDirty}
          onClick={() => isDirty && setPending({ from: lang, to: draft })}
          className={`h-10 px-4 rounded-lg text-xs font-bold transition-colors shrink-0 ${
            isDirty
              ? 'bg-zinc-950 text-white hover:bg-zinc-800 cursor-pointer'
              : 'bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed'
          }`}
        >
          Apply
        </button>
      </div>

      {/* Confirmation Modal */}
      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-zinc-950 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-zinc-950">Confirm Language Change</h4>
              <button
                type="button"
                onClick={handleCancel}
                className="p-1 text-zinc-500 hover:text-zinc-950 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg flex items-center gap-2 text-xs font-semibold text-zinc-950 flex-wrap">
              <span className="px-2 py-1 bg-white border border-zinc-200 rounded">
                {getLanguageMeta(pending.from).name}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="px-2 py-1 bg-zinc-950 text-white rounded">
                {getLanguageMeta(pending.to).name}
                {getLanguageMeta(pending.to).nativeName !== getLanguageMeta(pending.to).name
                  ? ` (${getLanguageMeta(pending.to).nativeName})`
                  : ''}
              </span>
            </div>

            <div className="p-3 bg-white border-2 border-zinc-950 rounded-lg flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-zinc-950 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed text-zinc-700">
                <p className="font-bold text-zinc-950 mb-1">Important warning</p>
                <p>
                  By changing the language, some words may have a different meaning than intended. Please be careful and report it to us if you find any mistake.
                </p>
                <a
                  href={reportHref}
                  className="inline-flex items-center gap-1 mt-2 font-semibold text-zinc-950 underline underline-offset-2"
                >
                  <Flag className="w-3 h-3" />
                  <span>Report a translation issue</span>
                </a>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3.5 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirm()}
                className="px-4 py-2 rounded-lg bg-zinc-950 text-white text-xs font-bold hover:bg-zinc-800 cursor-pointer"
              >
                Confirm &amp; Change
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimalist Monochrome Segmented Progress Bar (Zero Gradients) */}
      {progressOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-[2px] p-4"
          role="status"
          aria-live="polite"
        >
          <div className="w-full max-w-sm bg-white border border-zinc-950 rounded-xl p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                  {done ? 'Language Applied' : 'Applying Language'}
                </div>
                <div className="text-sm font-bold text-zinc-950 mt-0.5">
                  {getLanguageMeta(lang).name} ({getLanguageMeta(lang).nativeName})
                </div>
              </div>
              <div className="font-mono text-xl font-bold tabular-nums text-zinc-950 leading-none">
                {progressPct}%
              </div>
            </div>

            <div
              className="grid gap-1 mb-3"
              style={{ gridTemplateColumns: `repeat(${TOTAL_SEGMENTS}, minmax(0, 1fr))` }}
              aria-hidden="true"
            >
              {Array.from({ length: TOTAL_SEGMENTS }).map((_, i) => (
                <div
                  key={i}
                  className={`h-2.5 rounded-[2px] transition-colors duration-150 ${
                    i < filledSegments ? 'bg-zinc-950' : 'bg-zinc-200'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-2.5 border-t border-zinc-200">
              {PROGRESS_STEPS.map((label, idx) => {
                const isCompleted = idx < stepIdx || done;
                const isActive = idx === stepIdx && !done;
                return (
                  <div key={label} className="flex items-center gap-1">
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border shrink-0 ${
                        isCompleted
                          ? 'bg-zinc-950 border-zinc-950 text-white'
                          : isActive
                          ? 'border-zinc-950 bg-white'
                          : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      ) : isActive ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-950" />
                      ) : null}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        isCompleted || isActive ? 'text-zinc-950' : 'text-zinc-400'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
