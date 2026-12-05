import { useEffect, useRef } from 'react';
import { AppToast } from '@/shared/ui/AppToast';

export function CustomerToast({ title, message, onDone }: { title: string; message: string; onDone: () => void }) {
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
      <AppToast tone="warning" message={message} onDone={onDone}>
        <strong>{title}: </strong>
        {message}
      </AppToast>
    </div>
  );
}
