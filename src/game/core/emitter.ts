export type Listener<T> = (e: T) => void;

/** Emissor de eventos tipado e minimalista. */
export class Emitter<T> {
  private ls = new Set<Listener<T>>();
  on(l: Listener<T>) {
    this.ls.add(l);
    return () => {
      this.ls.delete(l);
    };
  }
  emit(e: T) {
    for (const l of this.ls) l(e);
  }
  clear() {
    this.ls.clear();
  }
}
