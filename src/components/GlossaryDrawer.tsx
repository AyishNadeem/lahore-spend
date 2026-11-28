import { useEffect } from 'react';
import { X } from 'lucide-react';
import { GLOSSARY_TERMS, Lang } from '../i18n/translations';

interface GlossaryDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}

export function GlossaryDrawer({ open, onClose, lang }: GlossaryDrawerProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-title"
      className="no-print fixed inset-0 z-[1000] flex justify-end bg-[#1C1917]/45"
      onClick={onClose}
    >
      <div
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
        className="h-full w-full max-w-lg overflow-y-auto border-l border-[#E5E2DC] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4">
          <div>
            <p className="text-xs font-medium text-[#14532D]">
              {lang === 'ur'
                ? 'شہریوں کے لیے رہنمائی'
                : 'Citizen Reading Guide'}
            </p>
            <h2
              id="glossary-title"
              className={`mt-1 font-serif text-xl font-semibold text-[#1C1917] ${
                lang === 'ur' ? 'font-urdu' : ''
              }`}
            >
              {lang === 'ur'
                ? 'بجٹ اور ٹینڈرز کی اصطلاحات (سادہ زبان میں)'
                : 'Plain-Language Budget & Tender Glossary'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close glossary"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[#E5E2DC] text-[#57534E] hover:bg-[#FAF9F6] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#57534E]">
          {lang === 'ur'
            ? 'حکومتِ پنجاب کے سرکاری پی ڈی ایف ریکارڈز میں استعمال ہونے والی عام اصطلاحات کا آسان مطلب:'
            : 'Short plain-language explanations for technical terms printed inside Punjab ADP budget books and procurement notices.'}
        </p>

        <dl className="mt-5 divide-y divide-[#F1EFEA]">
          {GLOSSARY_TERMS.map((item) => (
            <div key={item.termEn} className="py-4">
              <dt className="text-sm font-semibold text-[#1C1917]">
                {item.termEn}
              </dt>
              <dd className="mt-2 text-xs leading-relaxed text-[#44403C]">
                {item.plainEn}
              </dd>
              <p className="mt-1.5 font-mono text-[11px] text-[#14532D]">
                {item.exampleEn}
              </p>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
