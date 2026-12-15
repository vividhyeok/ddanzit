export function shouldReroll(dx: number, dy: number, cancelled = false) { return !cancelled && dy >= 75 && dy > Math.abs(dx) * 1.3; }
