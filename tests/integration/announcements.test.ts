import { beforeAll, describe, expect, it } from 'vitest';
import {
  api,
  bearer,
  createMission,
  createUser,
  expectApiError,
  expectPage,
  resetDb
} from './helpers';

const announcementPayload = (suffix: string) => ({
  title: `Anuncio ${suffix}`,
  titleZh: `公告 ${suffix}`,
  content: 'Se ha publicado la agenda definitiva.',
  contentZh: '最终议程已发布。'
});

describe('API v1 — anuncios (14.8)', () => {
  beforeAll(resetDb);

  it('GET /announcements → paginado y visible para todos los roles', async () => {
    const admin = await createUser('admin');
    const viewer = await createUser('viewer');
    await api()
      .post('/api/v1/announcements')
      .set('Authorization', bearer(admin.token))
      .send(announcementPayload('visible'));

    const res = await api()
      .get('/api/v1/announcements?limit=5')
      .set('Authorization', bearer(viewer.token));
    expectPage(res);
    expect(res.body.data.some((a: { title: string }) => a.title === 'Anuncio visible')).toBe(true);
  });

  it('POST /announcements → solo admin, 201', async () => {
    const viewer = await createUser('viewer');
    const denied = await api()
      .post('/api/v1/announcements')
      .set('Authorization', bearer(viewer.token))
      .send(announcementPayload('denied'));
    expectApiError(denied, 403, 'FORBIDDEN');

    const admin = await createUser('admin');
    const res = await api()
      .post('/api/v1/announcements')
      .set('Authorization', bearer(admin.token))
      .send(announcementPayload('ok'));
    expect(res.status).toBe(201);
    expect(res.body.announcement).toMatchObject({
      title: 'Anuncio ok',
      titleZh: '公告 ok',
      contentZh: '最终议程已发布。'
    });
  });

  it('POST /announcements con misión inexistente → 404', async () => {
    const admin = await createUser('admin');
    const res = await api()
      .post('/api/v1/announcements')
      .set('Authorization', bearer(admin.token))
      .send({ ...announcementPayload('bad'), missionId: 'mision-inexistente' });
    expectApiError(res, 404, 'NOT_FOUND');
  });

  it('POST /announcements con misión válida incluye la relación en GET', async () => {
    const admin = await createUser('admin');
    const mission = await createMission(admin.id);
    const created = await api()
      .post('/api/v1/announcements')
      .set('Authorization', bearer(admin.token))
      .send({ ...announcementPayload('mission'), missionId: mission.id });
    expect(created.status).toBe(201);

    const res = await api()
      .get(`/api/v1/announcements/${created.body.announcement.id}`)
      .set('Authorization', bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.announcement.mission).toMatchObject({ id: mission.id, name: mission.name });
  });

  it('GET /announcements/:id inexistente → 404', async () => {
    const admin = await createUser('admin');
    const res = await api()
      .get('/api/v1/announcements/no-existe')
      .set('Authorization', bearer(admin.token));
    expectApiError(res, 404, 'NOT_FOUND');
  });

  it('DELETE /announcements/:id → {deleted:true} (admin)', async () => {
    const admin = await createUser('admin');
    const created = await api()
      .post('/api/v1/announcements')
      .set('Authorization', bearer(admin.token))
      .send(announcementPayload('delete'));
    const res = await api()
      .delete(`/api/v1/announcements/${created.body.announcement.id}`)
      .set('Authorization', bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deleted: true });

    const denied = await api()
      .delete(`/api/v1/announcements/${created.body.announcement.id}`)
      .set('Authorization', bearer(admin.token));
    expectApiError(denied, 404, 'NOT_FOUND');
  });
});
