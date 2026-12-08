import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function NavigationHistory({ children }: { children: ReactNode }) {
  return children;
}

export function ScreenTitle({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="screen-title">
      <h1 className={Icon ? 'screen-title-with-icon' : undefined}>
        {Icon ? <Icon className="screen-title-icon" aria-hidden="true" strokeWidth={2} /> : null}
        {children}
      </h1>
    </div>
  );
}
