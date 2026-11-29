import { describe, expect, it } from 'vitest';
import { isValidTime, sortActivities } from '@/lib/agenda';

describe('agenda.sortActivities', () => {
  it('ordena por hora de inicio ascendente', () => {
    const acts = [
      { id: 'a', start_time: '15:00' },
      { id: 'b', start_time: '09:30' },
      { id: 'c', start_time: '12:00' }
    ];
    const sorted = sortActivities(acts);
    expect(sorted.map((a) => a.id)).toEqual(['b', 'c', 'a']);
  });

  it('no muta el array original', () => {
    const acts = [
      { id: 'a', start_time: '15:00' },
      { id: 'b', start_time: '09:30' }
    ];
    const copy = [...acts];
    sortActivities(acts);
    expect(acts).toEqual(copy);
  });

  it('orden estable con horas iguales', () => {
    const acts = [
      { id: 'a', start_time: '10:00' },
      { id: 'b', start_time: '10:00' },
      { id: 'c', start_time: '09:00' }
    ];
    const sorted = sortActivities(acts);
    expect(sorted.map((a) => a.id)).toEqual(['c', 'a', 'b']);
  });
});

describe('agenda.isValidTime', () => {
  it('acepta HH:MM válidos', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('09:30')).toBe(true);
    expect(isValidTime('12:00')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
  });

  it('rechaza horas/minutos inválidos', () => {
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('09:60')).toBe(false);
    expect(isValidTime('9:30')).toBe(false);
    expect(isValidTime('abc')).toBe(false);
    expect(isValidTime('')).toBe(false);
  });
});
