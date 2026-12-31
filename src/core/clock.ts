/** All code reads the time from here, so that time rules can be tested. */
let read = () => new Date();

export const now = () => read();

export function setClock(next: (() => Date) | null) {
  read = next ?? (() => new Date());
}
