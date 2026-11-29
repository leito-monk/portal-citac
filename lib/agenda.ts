export interface SortableActivity {
  id: string;
  start_time: string;
}

/**
 * Ordena actividades por hora de inicio (HH:MM) ascendente.
 * El orden es estable: si dos actividades comparten hora,
 * se conserva el orden original.
 */
export function sortActivities<T extends SortableActivity>(activities: T[]): T[] {
  return [...activities].sort((a, b) => {
    const cmp = a.start_time.localeCompare(b.start_time);
    if (cmp !== 0) return cmp;
    return 0;
  });
}

/** Valida formato HH:MM (24h). */
export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
