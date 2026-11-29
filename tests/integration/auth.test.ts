import { beforeAll, describe, expect, it } from 'vitest';
import { api, bearer, createUser, expectApiError, refreshTokenFor, resetDb } from './helpers';
import { verifyToken } from '@/lib/jwt';

describe('API v1 — autenticación y permisos (14.2)', () => {
  beforeAll(resetDb);

  it('GET /auth/me sin token → 401 con shape de error', async () => {
    const res = await api().get('/api/v1/auth/me');
    expectApiError(res, 401, 'UNAUTHORIZED');
  });

  it('GET /auth/me con Bearer token → datos del usuario', async () => {
    const user = await createUser('participante_ar', { name: 'Ana Participante' });
    const res = await api().get('/api/v1/auth/me').set('Authorization', bearer(user.token));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: user.id,
      email: user.email,
      name: 'Ana Participante',
      role: 'participante_ar'
    });
  });

  it('GET /auth/me con token inválido → 401', async () => {
    const res = await api().get('/api/v1/auth/me').set('Authorization', 'Bearer token-malformed');
    expectApiError(res, 401, 'UNAUTHORIZED');
  });

  it('POST /auth/onboarding actualiza perfil y devuelve el usuario', async () => {
    const user = await createUser('participante_cn');
    const res = await api()
      .post('/api/v1/auth/onboarding')
      .set('Authorization', bearer(user.token))
      .send({ name: 'Li Wei', orgName: 'StepFun', orgType: 'empresa', country: 'CN' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      name: 'Li Wei',
      orgName: 'StepFun',
      orgType: 'empresa',
      country: 'CN'
    });
  });

  it('POST /auth/onboarding con payload inválido → 400 VALIDATION', async () => {
    const user = await createUser('viewer');
    const res = await api()
      .post('/api/v1/auth/onboarding')
      .set('Authorization', bearer(user.token))
      .send({ name: 'A', country: 'XX' });
    expectApiError(res, 400, 'VALIDATION');
    expect(res.body.error.details).toBeDefined();
  });

  it('PATCH /auth/me edita el perfil propio y persiste los cambios', async () => {
    const user = await createUser('participante_ar', { name: 'Nombre Original' });
    const res = await api()
      .patch('/api/v1/auth/me')
      .set('Authorization', bearer(user.token))
      .send({
        name: 'Nombre Editado',
        orgName: 'Organización Editada',
        orgType: 'empresa',
        country: 'AR'
      });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: user.id,
      email: user.email,
      name: 'Nombre Editado',
      orgName: 'Organización Editada',
      orgType: 'empresa',
      country: 'AR'
    });

    const me = await api().get('/api/v1/auth/me').set('Authorization', bearer(user.token));
    expect(me.body.user.name).toBe('Nombre Editado');
  });

  it('PATCH /auth/me sin sesión → 401 y con datos inválidos → 400', async () => {
    const denied = await api()
      .patch('/api/v1/auth/me')
      .send({ name: 'Sin sesión', country: 'AR' });
    expectApiError(denied, 401, 'UNAUTHORIZED');

    const user = await createUser('viewer');
    const invalid = await api()
      .patch('/api/v1/auth/me')
      .set('Authorization', bearer(user.token))
      .send({ name: 'A', country: 'XX' });
    expectApiError(invalid, 400, 'VALIDATION');
  });

  it('POST /auth/refresh rota access + refresh y devuelve el usuario', async () => {
    const user = await createUser('participante_ar');
    const refresh = await refreshTokenFor(user.id, user.email);
    const res = await api().post('/api/v1/auth/refresh').send({ refreshToken: refresh });
    expect(res.status).toBe(200);
    expect(res.body.expiresIn).toBe(3600);
    expect(res.body.user.id).toBe(user.id);
    const access = await verifyToken(res.body.accessToken);
    expect(access).toMatchObject({ type: 'access', sub: user.id });
    const newRefresh = await verifyToken(res.body.refreshToken);
    expect(newRefresh).toMatchObject({ type: 'refresh', sub: user.id });
  });

  it('POST /auth/refresh con access token (tipo incorrecto) → 401', async () => {
    const user = await createUser('viewer');
    const res = await api().post('/api/v1/auth/refresh').send({ refreshToken: user.token });
    expectApiError(res, 401, 'UNAUTHORIZED');
  });

  it('POST /auth/token emite access JWT con header de rate limit', async () => {
    const user = await createUser('admin');
    const res = await api().post('/api/v1/auth/token').set('Authorization', bearer(user.token));
    expect(res.status).toBe(200);
    expect(res.body.expiresIn).toBe(3600);
    expect(res.headers['x-ratelimit-remaining']).toBeDefined();
    const payload = await verifyToken(res.body.accessToken);
    expect(payload).toMatchObject({ type: 'access', sub: user.id, role: 'admin' });
  });

  describe('admin + webhooks (RBAC)', () => {
    it('GET /admin/metrics → solo admin', async () => {
      const viewer = await createUser('viewer');
      const denied = await api().get('/api/v1/admin/metrics').set('Authorization', bearer(viewer.token));
      expectApiError(denied, 403, 'FORBIDDEN');

      const admin = await createUser('admin');
      const ok = await api().get('/api/v1/admin/metrics').set('Authorization', bearer(admin.token));
      expect(ok.status).toBe(200);
      expect(ok.body.metrics).toMatchObject({
        users: expect.any(Number),
        missions: expect.any(Number),
        publishedMissions: expect.any(Number),
        participants: expect.any(Number),
        confirmedParticipants: expect.any(Number),
        companies: expect.any(Number),
        products: expect.any(Number),
        interactions: expect.any(Number),
        meetings: expect.any(Number),
        completedMeetings: expect.any(Number),
        channels: expect.any(Number),
        messages: expect.any(Number),
        directives: expect.any(Number),
        publishedDirectives: expect.any(Number),
        announcements: expect.any(Number)
      });
    });

    it('GET /admin/users pagina y oculta password', async () => {
      const admin = await createUser('admin');
      const res = await api()
        .get('/api/v1/admin/users?limit=5')
        .set('Authorization', bearer(admin.token));
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.total).toBeGreaterThan(0);
      expect(res.body.data[0]).not.toHaveProperty('password');
    });

    it('PATCH /admin/users/:id cambia el rol', async () => {
      const admin = await createUser('admin');
      const target = await createUser('viewer');
      const res = await api()
        .patch(`/api/v1/admin/users/${target.id}`)
        .set('Authorization', bearer(admin.token))
        .send({ role: 'participante_ar' });
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('participante_ar');
    });

    it('DELETE /admin/users/:id impide borrar la propia cuenta', async () => {
      const admin = await createUser('admin');
      const res = await api()
        .delete(`/api/v1/admin/users/${admin.id}`)
        .set('Authorization', bearer(admin.token));
      expectApiError(res, 400, 'VALIDATION');
    });

    it('POST /webhooks crea y lista webhooks (admin)', async () => {
      const admin = await createUser('admin');
      const viewer = await createUser('viewer');
      const denied = await api()
        .post('/api/v1/webhooks')
        .set('Authorization', bearer(viewer.token))
        .send({ url: 'https://example.com/hook', events: ['interaction.created'] });
      expectApiError(denied, 403, 'FORBIDDEN');

      const created = await api()
        .post('/api/v1/webhooks')
        .set('Authorization', bearer(admin.token))
        .send({ url: 'https://example.com/hook', events: ['interaction.created'], secret: 's3cr3t' });
      expect(created.status).toBe(201);
      expect(created.body.webhook.events).toContain('interaction.created');

      const list = await api().get('/api/v1/webhooks').set('Authorization', bearer(admin.token));
      expect(list.status).toBe(200);
      expect(list.body.data.find((w: { id: string }) => w.id === created.body.webhook.id)).toBeTruthy();
      expect(list.body.data[0]).not.toHaveProperty('secret');
    });
  });
});
