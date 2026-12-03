import { Candy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/shared/i18n/useLocale';
import { httpBusy } from '@/shared/ui/httpBusy';

const showAfterMs = 300;
const slowAfterMs = 4000;

export function LoadingOverlay() {
  const { t } = useLocale();
  const [pending, setPending] = useState(0);
  const [stalled, setStalled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(
    () =>
      httpBusy.subscribe(state => {
        setPending(state.pending);
        setStalled(state.stalled);
      }),
    []
  );

  useEffect(() => {
    if (stalled) {
      setVisible(true);
      return;
    }
    if (pending === 0) {
      setVisible(false);
      setSlow(false);
      return;
    }
    const show = window.setTimeout(() => setVisible(true), showAfterMs);
    const wake = window.setTimeout(() => setSlow(true), slowAfterMs);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(wake);
    };
  }, [pending, stalled]);

  if (!visible) {
    return null;
  }

  const copy = stalled ? t('loadingTimedOut') : slow ? t('loadingSlow') : t('loading');
  const breakAt = copy.indexOf('. ');
  const canBreak = breakAt > 0;

  return createPortal(
    <div className="loading-overlay" role="status">
      <Candy className={stalled ? 'loading-candy' : 'loading-candy loading-candy-spin'} aria-hidden="true" strokeWidth={1.8} />
      <div className="loading-copy">
        <p>
          {canBreak ? (
            <>
              <span className="loading-line">{copy.slice(0, breakAt + 1)}</span>
              <span className="loading-line">{copy.slice(breakAt + 2)}</span>
            </>
          ) : (
            copy
          )}
        </p>
        {stalled ? (
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            {t('loadingReload')}
          </button>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
