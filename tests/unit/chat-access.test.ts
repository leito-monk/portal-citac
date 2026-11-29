import { describe, expect, it } from 'vitest';
import { canAccessChannel } from '@/lib/chat-access';

describe('chat-access.canAccessChannel', () => {
  it('admin siempre accede', () => {
    expect(
      canAccessChannel({
        userRole: 'admin',
        missionStatus: null,
        channelType: 'company'
      })
    ).toBe(true);
  });

  it('sin confirmación de misión → denegado', () => {
    expect(
      canAccessChannel({
        userRole: 'participante_ar',
        missionStatus: 'pending',
        channelType: 'general'
      })
    ).toBe(false);
    expect(
      canAccessChannel({
        userRole: 'participante_ar',
        missionStatus: null,
        channelType: 'general'
      })
    ).toBe(false);
  });

  it('participante confirmado → general y sector', () => {
    expect(
      canAccessChannel({
        userRole: 'participante_ar',
        missionStatus: 'confirmed',
        channelType: 'general'
      })
    ).toBe(true);
    expect(
      canAccessChannel({
        userRole: 'participante_cn',
        missionStatus: 'confirmed',
        channelType: 'sector'
      })
    ).toBe(true);
  });

  it('canal company: dueño CN o AR con interacción', () => {
    // CN dueño → sí
    expect(
      canAccessChannel({
        userRole: 'participante_cn',
        missionStatus: 'confirmed',
        channelType: 'company',
        isChannelOwner: true
      })
    ).toBe(true);
    // CN no dueño → no
    expect(
      canAccessChannel({
        userRole: 'participante_cn',
        missionStatus: 'confirmed',
        channelType: 'company',
        isChannelOwner: false
      })
    ).toBe(false);
    // AR con interacción → sí
    expect(
      canAccessChannel({
        userRole: 'participante_ar',
        missionStatus: 'confirmed',
        channelType: 'company',
        hasInteractionWithCompany: true
      })
    ).toBe(true);
    // AR sin interacción → no
    expect(
      canAccessChannel({
        userRole: 'participante_ar',
        missionStatus: 'confirmed',
        channelType: 'company',
        hasInteractionWithCompany: false
      })
    ).toBe(false);
  });

  it('canal dm → permitido (la membresía se valida aparte)', () => {
    expect(
      canAccessChannel({
        userRole: 'participante_ar',
        missionStatus: 'confirmed',
        channelType: 'dm'
      })
    ).toBe(true);
  });

  it('tipo desconocido → denegado', () => {
    expect(
      canAccessChannel({
        userRole: 'participante_ar',
        missionStatus: 'confirmed',
        channelType: 'misterioso'
      })
    ).toBe(false);
  });
});
