/** Today on this device, `YYYY-MM-DD`. */
export function today(): string {
  return new Date().toLocaleDateString('sv');
}
