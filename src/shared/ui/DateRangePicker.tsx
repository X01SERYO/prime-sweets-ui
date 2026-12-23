import { useEffect, useRef } from 'react';
import { useLocale } from '@/shared/i18n/useLocale';

export function DateRangePicker({
  from,
  to,
  onChange
}: {
  from: string;
  to: string;
  onChange: (next: { from: string; to: string }) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="date-range">
      <DateField label={t('accountingFrom')} value={from} onCommit={next => onChange({ from: next, to })} />
      <DateField label={t('accountingTo')} value={to} onCommit={next => onChange({ from, to: next })} />
    </div>
  );
}

function DateField({
  label,
  value,
  onCommit
}: {
  label: string;
  value: string;
  onCommit: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const committedRef = useRef(value);
  const onCommitRef = useRef(onCommit);
  committedRef.current = value;
  onCommitRef.current = onCommit;

  useEffect(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    const commit = () => {
      const next = input.value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(next) && next !== committedRef.current) {
        committedRef.current = next;
        onCommitRef.current(next);
        return;
      }
      input.value = committedRef.current;
    };
    const revert = () => {
      input.value = committedRef.current;
    };
    input.addEventListener('change', commit);
    input.addEventListener('blur', revert);
    return () => {
      input.removeEventListener('change', commit);
      input.removeEventListener('blur', revert);
    };
  }, []);

  useEffect(() => {
    const input = inputRef.current;
    if (input && input.value !== value) {
      input.value = value;
    }
  }, [value]);

  return (
    <label>
      {label}
      <input ref={inputRef} type="date" defaultValue={value} />
    </label>
  );
}
