import { useGameStore } from '../store/gameStore';
import { useT } from './useT';
import { Icon } from './Icon';
import { toastText } from './noteText';

export function NoticeLog() {
  const t = useT();
  const open = useGameStore((s) => s.noticeLogOpen);
  const notices = useGameStore((s) => s.notices);
  const toggle = useGameStore((s) => s.toggleNoticeLog);
  const clear = useGameStore((s) => s.clearNotices);
  if (!open) return null;
  return (
    <aside className="notice-log panel" role="dialog" aria-label={t('notices.title')}>
      <header className="notice-log-head">
        <h3>{t('notices.title')}</h3>
        <div className="row">
          {notices.length > 0 && (
            <button className="link-btn" onClick={clear}>
              {t('notices.clear')}
            </button>
          )}
          <button className="icon-btn" onClick={() => toggle(false)} aria-label={t('common.close')}>
            <Icon name="close" size={14} />
          </button>
        </div>
      </header>
      <ul className="notice-list">
        {notices.length === 0 && <li className="notice-empty">{t('notices.empty')}</li>}
        {notices.map((n) => (
          <li key={n.id} className={`notice-item tone-${n.tone}`}>
            <Icon name={n.tone === 'bad' ? 'warning' : n.tone === 'good' ? 'check' : 'info'} size={14} />
            <span>{toastText(n, t)}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function Toasts() {
  const t = useT();
  const toasts = useGameStore((s) => s.toasts);
  const dismiss = useGameStore((s) => s.dismissToast);
  return (
    <div className="toasts" aria-live="polite" aria-atomic="true">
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
