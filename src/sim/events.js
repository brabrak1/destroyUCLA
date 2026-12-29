// A tiny event bus. The simulation announces what happened; drawing, HUD, feed and stats listen.
export function createEvents() {
  const all = new Map();
  return {
    on(type, fn) { if (!all.has(type)) all.set(type, []); all.get(type).push(fn); },
    emit(type, data) { for (const fn of all.get(type) ?? []) fn(data); },
  };
}
