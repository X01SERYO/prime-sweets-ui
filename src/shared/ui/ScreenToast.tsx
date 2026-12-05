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
    node?.showPopover();
    return () => {
      if (node?.matches(':popover-open')) {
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
