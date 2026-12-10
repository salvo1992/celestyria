/** Tiny event bus between the UI/store and the Phaser scene. */
export type FxEvent =
  | { kind: 'upgrade'; buildingId?: string; x?: number; y?: number }
  | { kind: 'build'; buildingId?: string }
  | { kind: 'celebrate' }
  | { kind: 'reward' }
  | { kind: 'focus'; x: number; y: number };

const listeners = new Set<(fx: FxEvent) => void>();

export function onFx(listener: (fx: FxEvent) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitFx(fx: FxEvent): void {
  listeners.forEach((l) => {
    try {
      l(fx);
    } catch {
      /* the scene may be shut down */
    }
  });
}
