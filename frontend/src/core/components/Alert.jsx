// CORE – success / error / info message used by every module
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  error: ['border-rose-200 bg-rose-50 text-rose-800', AlertCircle],
  success: ['border-emerald-200 bg-emerald-50 text-emerald-800', CheckCircle2],
  info: ['border-indigo-200 bg-indigo-50 text-indigo-800', Info],
};

export default function Alert({ type = 'info', title, children, onClose }) {
  if (!children) return null;
  const [cls, Icon] = STYLES[type] || STYLES.info;
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`mb-4 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${cls}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        {title && <div className="font-semibold">{title}</div>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button onClick={onClose} aria-label="Dismiss" className="opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>
      )}
    </div>
  );
}
