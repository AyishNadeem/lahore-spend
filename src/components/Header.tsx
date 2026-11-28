import { BookOpen, Download, Printer } from 'lucide-react';
import { Lang, UI_COPY } from '../i18n/translations';

interface HeaderProps {
  onDownloadCsv: () => void;
  onNavigate?: (sectionId: string) => void;
  onOpenGlossary: () => void;
  recordCount: number;
  lang: Lang;
}

export function Header({
  onDownloadCsv,
  onNavigate,
  onOpenGlossary,
  recordCount,
  lang,
}: HeaderProps) {
  const copy = UI_COPY[lang];

  const navLinks = [
    { href: '#overview', id: 'overview', label: copy.nav.overview },
    { href: '#visual-explorer', id: 'visual-explorer', label: copy.nav.explore },
    { href: '#workspace-filters', id: 'workspace-filters', label: copy.nav.records },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E8E4DC] bg-[#F7F6F2]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <a
          href="#overview"
          className="font-serif text-lg font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 sm:text-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D]"
        >
          {copy.brand}
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden items-center gap-6 text-sm text-[#57534E] md:flex"
        >
          {navLinks.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate(item.id);
                }
              }}
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1917] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenGlossary}
            title={copy.glossaryBtn}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#44403C] hover:bg-white/80 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{copy.glossaryBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            title={copy.printBtn}
            className="hidden min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#44403C] hover:bg-white/80 cursor-pointer sm:inline-flex"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDownloadCsv}
            title={`Download ${recordCount} records as CSV`}
            className="inline-flex min-h-[36px] items-center gap-2 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#114224] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{copy.downloadCsv}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
