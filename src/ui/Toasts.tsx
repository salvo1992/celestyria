import { useGameStore } from '../store/gameStore';
import { useT } from './useT';
import { Icon } from './Icon';
import { toastText } from './noteText';

export function Toasts() {
  const t = useT();
  const toasts = useGameStore((s) => s.toasts);
  const dismiss = useGameStore((s) => s.dismissToast);
  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast tone-${toast.tone}`} role="status">
          <span className="toast-icon">
            <Icon name={toast.tone === 'bad' ? 'warning' : toast.tone === 'good' ? 'check' : 'info'} size={15} />
          </span>
          <span className="toast-text">{toastText(toast, t)}</span>
          <button className="toast-close" onClick={() => dismiss(toast.id)} aria-label={t('common.close')}>
            <Icon name="close" size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
