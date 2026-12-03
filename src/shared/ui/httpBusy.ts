export interface HttpBusyState {
  pending: number;
  stalled: boolean;
}

type Listener = (state: HttpBusyState) => void;

let pending = 0;
let stalled = false;
const listeners = new Set<Listener>();

function publish(): void {
  const state = { pending, stalled };
  listeners.forEach(listener => listener(state));
}

export const httpBusy = {
  begin(): void {
    pending += 1;
    publish();
  },
  end(): void {
    pending = Math.max(0, pending - 1);
    publish();
  },
  stall(): void {
    stalled = true;
    publish();
  },
  reset(): void {
    pending = 0;
    stalled = false;
    publish();
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    listener({ pending, stalled });
    return () => listeners.delete(listener);
  }
};
