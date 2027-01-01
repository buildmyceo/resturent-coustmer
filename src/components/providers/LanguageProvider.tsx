'use client';

import React, { createContext, useContext, useEffect, useCallback, useRef, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/lib/i18n/i18n';
import { AppLanguageCode, isValidLanguageCode } from '@/lib/i18n/languages';
import { getExactPhraseMap } from '@/lib/i18n/dictionaries';

const STORAGE_KEY = 'ceova_lang_order_self_v1';
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'SVG', 'PATH']);

interface LanguageContextType {
  lang: AppLanguageCode;
  setLanguage: (code: AppLanguageCode) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  setLanguage: async () => {},
});

function shouldSkip(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.getAttribute('data-no-translate') === 'true') return true;
    if (cur.getAttribute('contenteditable') === 'true') return true;
    cur = cur.parentElement;
  }
  return false;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<AppLanguageCode>('en');
  const originalTextRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const originalPlaceholderRef = useRef<WeakMap<Element, string>>(new WeakMap());
  const applyingRef = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isValidLanguageCode(saved)) setLang(saved);
    } catch {}
  }, []);

  const translateSubtree = useCallback((root: Node, code: AppLanguageCode) => {
    if (typeof document === 'undefined' || applyingRef.current) return;
    applyingRef.current = true;
    try {
      const phraseMap = getExactPhraseMap(code);
      const isEnglish = code === 'en';
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node: Node | null = walker.nextNode();
      while (node) {
        const textNode = node as Text;
        if (textNode.parentElement && !shouldSkip(textNode.parentElement)) {
          const cur = textNode.nodeValue || '';
          if (!originalTextRef.current.has(textNode)) originalTextRef.current.set(textNode, cur);
          const orig = originalTextRef.current.get(textNode) || '';
          const trimmed = orig.trim();
          if (trimmed.length > 0 && trimmed.length <= 64) {
            if (isEnglish) {
              if (cur !== orig) textNode.nodeValue = orig;
            } else {
              const rep = phraseMap[trimmed];
              if (rep) {
                const lead = orig.match(/^\s*/)?.[0] || '';
                const trail = orig.match(/\s*$/)?.[0] || '';
                const nextVal = `${lead}${rep}${trail}`;
                if (cur !== nextVal) textNode.nodeValue = nextVal;
              }
            }
          }
        }
        node = walker.nextNode();
      }
      if (root instanceof Element || root === document.body) {
        const scope = root instanceof Element ? root : document.body;
        scope.querySelectorAll('input[placeholder]').forEach((el) => {
          if (shouldSkip(el) || !(el instanceof HTMLInputElement) || !el.placeholder) return;
          if (!originalPlaceholderRef.current.has(el)) originalPlaceholderRef.current.set(el, el.placeholder);
          const origPh = originalPlaceholderRef.current.get(el) || '';
          el.placeholder = isEnglish ? origPh : phraseMap[origPh.trim()] || origPh;
        });
      }
    } finally {
      applyingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    void i18n.changeLanguage(lang);
    const run = () => translateSubtree(document.body, lang);
    const raf = requestAnimationFrame(run);
    const delayed = setTimeout(run, 180);
    if (lang === 'en') {
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(delayed);
      };
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new MutationObserver(() => {
      if (applyingRef.current) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => translateSubtree(document.body, lang), 90);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(delayed);
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [lang, translateSubtree]);

  const setLanguage = useCallback(
    async (code: AppLanguageCode) => {
      setLang(code);
      try {
        localStorage.setItem(STORAGE_KEY, code);
      } catch {}
      await i18n.changeLanguage(code);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = code;
        translateSubtree(document.body, code);
      }
    },
    [translateSubtree]
  );

  return (
    <I18nextProvider i18n={i18n}>
      <LanguageContext.Provider value={{ lang, setLanguage }}>
        {children}
      </LanguageContext.Provider>
    </I18nextProvider>
  );
}

export function useAppLanguage() {
  return useContext(LanguageContext);
}
