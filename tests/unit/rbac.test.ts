import { describe, expect, it } from 'vitest';
import { canAccess, canCreateMeeting, canManageCompany } from '@/lib/rbac';

describe('rbac.canAccess', () => {
  it('solo admin puede entrar a /admin/*', () => {
    expect(canAccess('admin', '/admin/users')).toBe(true);
    expect(canAccess('participante_ar', '/admin/users')).toBe(false);
    expect(canAccess('participante_cn', '/admin')).toBe(false);
    expect(canAccess('viewer', '/admin')).toBe(false);
  });

  it('viewer solo accede a rutas de lectura pública', () => {
    expect(canAccess('viewer', '/')).toBe(true);
    expect(canAccess('viewer', '/companies')).toBe(true);
    expect(canAccess('viewer', '/companies/abc')).toBe(true);
    expect(canAccess('viewer', '/directives')).toBe(true);
    expect(canAccess('viewer', '/announcements')).toBe(true);
    expect(canAccess('viewer', '/missions')).toBe(true);
    expect(canAccess('viewer', '/meetings')).toBe(true);
    expect(canAccess('viewer', '/contacts')).toBe(false);
    expect(canAccess('viewer', '/chat')).toBe(false);
    expect(canAccess('viewer', '/dashboard')).toBe(false);
  });

  it('participantes AR y CN acceden a todo lo no-admin', () => {
    expect(canAccess('participante_ar', '/dashboard')).toBe(true);
    expect(canAccess('participante_ar', '/contacts')).toBe(true);
    expect(canAccess('participante_ar', '/chat')).toBe(true);
    expect(canAccess('participante_cn', '/dashboard')).toBe(true);
    expect(canAccess('participante_cn', '/contacts')).toBe(true);
  });

  it('deniega edición de recursos ajenos (ownerId)', () => {
    expect(canAccess('participante_ar', '/companies/x', { userId: 'u1', ownerId: 'u2' })).toBe(false);
    expect(canAccess('participante_ar', '/companies/x', { userId: 'u1', ownerId: 'u1' })).toBe(true);
    expect(canAccess('admin', '/companies/x', { userId: 'u1', ownerId: 'u2' })).toBe(true);
  });
});

describe('rbac.canCreateMeeting', () => {
  it('admin y participante_ar pueden crear reuniones', () => {
    expect(canCreateMeeting('admin')).toBe(true);
    expect(canCreateMeeting('participante_ar')).toBe(true);
    expect(canCreateMeeting('participante_cn')).toBe(false);
    expect(canCreateMeeting('viewer')).toBe(false);
  });
});

describe('rbac.canManageCompany', () => {
  it('admin siempre puede; participante_cn solo su empresa', () => {
    expect(canManageCompany('admin', 'owner1', 'anyone')).toBe(true);
    expect(canManageCompany('participante_cn', 'owner1', 'owner1')).toBe(true);
    expect(canManageCompany('participante_cn', 'owner1', 'other')).toBe(false);
    expect(canManageCompany('participante_ar', 'owner1', 'owner1')).toBe(false);
    expect(canManageCompany('viewer', null, 'u1')).toBe(false);
  });
});
