import { Languages } from 'lucide-react';
import { AppLang, useLanguage } from '../lib/i18n';

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark';
}

export function LanguageSwitcher({ variant = 'light' }: LanguageSwitcherProps) {
  const { lang, setLang } = useLanguage();

  const containerCls =
    variant === 'dark'
      ? 'bg-white/10 border-white/20 text-white'
      : 'bg-slate-100 border-slate-200 text-slate-700';

  const activeCls =
    variant === 'dark'
      ? 'bg-white text-indigo-950 shadow-sm'
      : 'bg-white text-slate-900 shadow-sm';

  const inactiveCls =
    variant === 'dark'
      ? 'text-indigo-100 hover:text-white'
      : 'text-slate-600 hover:text-slate-900';

  const options: { value: AppLang; label: string }[] = [
    { value: 'en', label: 'EN' },
    { value: 'hi', label: 'हिंदी' },
  ];

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center gap-1 p-0.5 rounded-lg border ${containerCls} shrink-0`}
    >
      <Languages className="w-3.5 h-3.5 ml-1.5 mr-0.5 opacity-75 shrink-0" />
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => setLang(opt.value)}
          className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            lang === opt.value ? activeCls : inactiveCls
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
