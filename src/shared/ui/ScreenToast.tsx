import { useEffect, useRef } from 'react';
import { AppToast } from '@/shared/ui/AppToast';

export function ScreenToast({
  tone,
  title,
  message,
  durationMs,
  onDone
}: {
  tone: 'error' | 'warning' | 'info' | 'success';
  title?: string;
  message: string;
  durationMs?: number;
  onDone: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    try {
      node.showPopover();
    } catch {
      node.removeAttribute('popover');
    }
    if (!node.matches(':popover-open')) {
      node.removeAttribute('popover');
    }
    return () => {
      if (node.matches(':popover-open') && typeof node.hidePopover === 'function') {
        node.hidePopover();
      }
    };
  }, []);

  return (
    <div ref={ref} popover="manual" className="screen-toast-popover">
      <AppToast tone={tone} message={message} durationMs={durationMs} onDone={onDone}>
        {title ? (
          <>
            <strong>{title}: </strong>
            {message}
          </>
        ) : (
          message
        )}
      </AppToast>
    </div>
  );
}
