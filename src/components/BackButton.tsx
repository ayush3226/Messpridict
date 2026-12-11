import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';

interface BackButtonProps {
  fallbackTo?: string;
  label?: string;
  className?: string;
  variant?: 'default' | 'dark';
}

export function BackButton({
  fallbackTo = '/',
  label,
  className = '',
  variant = 'default',
}: BackButtonProps) {
  const navigate = useNavigate();
  const { t } = useLanguage();

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  }

  const baseCls =
    variant === 'dark'
      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900';

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${baseCls} ${className}`}
    >
      <ArrowLeft className="w-4 h-4 shrink-0" />
      <span>{label || t('Back', 'वापस')}</span>
    </button>
  );
}
