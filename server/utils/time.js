export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const SLOT_RE = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function isRealDate(value) {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isFutureDate(value) {
  return isRealDate(value) && value >= todayISO();
}
