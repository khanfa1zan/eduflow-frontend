import type Lenis from "lenis";

let activeLenis: Lenis | null = null;
let stopCount = 0;

export function setLenisInstance(instance: Lenis | null): void {
  activeLenis = instance;
  if (activeLenis && stopCount > 0) {
    activeLenis.stop();
  }
}

export function getLenisInstance(): Lenis | null {
  return activeLenis;
}

export function pauseLenis(): void {
  stopCount += 1;
  if (stopCount === 1 && activeLenis) {
    activeLenis.stop();
  }
}

export function resumeLenis(): void {
  stopCount = Math.max(0, stopCount - 1);
  if (stopCount === 0 && activeLenis) {
    activeLenis.start();
  }
}
