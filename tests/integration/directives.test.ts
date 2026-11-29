import { beforeAll, describe, expect, it } from 'vitest';
import { api, bearer, createUser, expectApiError, expectPage, resetDb } from './helpers';
import { prisma } from '@/lib/prisma';

const directivePayload = (suffix: string) => ({
  title: `Directiva cultural ${suffix}`,
  titleZh: `文化指引 ${suffix}`,
  category: 'cultural' as const,
  contentMd: '# Normas de cortesía en reuniones chinas',
  contentMdZh: '# 中国商务礼仪'
});

describe('API v1 — directivas (14.7)', () => {
  beforeAll(resetDb);

  it('POST /directives → solo admin', async () => {
    const viewer = await createUser('viewer');
    const denied = await api()
      .post('/api/v1/directives')
      .set('Authorization', bearer(viewer.token))
      .send(directivePayload('denied'));
    expectApiError(denied, 403, 'FORBIDDEN');

    const admin = await createUser('admin');
    const res = await api()
      .post('/api/v1/directives')
      .set('Authorization', bearer(admin.token))
      .send(directivePayload('ok'));
    expect(res.status).toBe(201);
    expect(res.body.directive).toMatchObject({
      title: 'Directiva cultural ok',
      titleZh: '文化指引 ok',
      category: 'cultural',
      published: false
    });
  });

  it('POST /directives valida categoría → 400', async () => {
    const admin = await createUser('admin');
    const res = await api()
      .post('/api/v1/directives')
      .set('Authorization', bearer(admin.token))
      .send({ ...directivePayload('bad'), category: 'inexistente' });
    expectApiError(res, 400, 'VALIDATION');
  });

  it('GET /directives → no-admin solo publicadas; admin todas', async () => {
    const admin = await createUser('admin');
    const viewer = await createUser('viewer');
    const published = await prisma.directive.create({
      data: {
        ...directivePayload('published'),
        published: true,
        publishedAt: new Date(),
        createdBy: admin.id
      }
    });
    const draft = await prisma.directive.create({
      data: { ...directivePayload('draft'), createdBy: admin.id }
    });

    const asViewer = await api()
      .get('/api/v1/directives?limit=100')
      .set('Authorization', bearer(viewer.token));
    expectPage(asViewer);
    const viewerIds = asViewer.body.data.map((d: { id: string }) => d.id);
    expect(viewerIds).toContain(published.id);
    expect(viewerIds).not.toContain(draft.id);

    const asAdmin = await api()
      .get('/api/v1/directives?limit=100')
      .set('Authorization', bearer(admin.token));
    expectPage(asAdmin);
    expect(asAdmin.body.data.map((d: { id: string }) => d.id)).toContain(draft.id);
  });

  it('GET /directives/:id → 403 en borrador para no-admin', async () => {
    const admin = await createUser('admin');
    const viewer = await createUser('viewer');
    const draft = await prisma.directive.create({
      data: { ...directivePayload('detail'), createdBy: admin.id }
    });
    const denied = await api()
      .get(`/api/v1/directives/${draft.id}`)
      .set('Authorization', bearer(viewer.token));
    expectApiError(denied, 403, 'FORBIDDEN');
    const ok = await api()
      .get(`/api/v1/directives/${draft.id}`)
      .set('Authorization', bearer(admin.token));
    expect(ok.status).toBe(200);
    expect(ok.body.directive.id).toBe(draft.id);
  });

  it('POST /directives/:id/publish → publica con publishedAt', async () => {
    const admin = await createUser('admin');
    const draft = await prisma.directive.create({
      data: { ...directivePayload('publish'), createdBy: admin.id }
    });
    const res = await api()
      .post(`/api/v1/directives/${draft.id}/publish`)
      .set('Authorization', bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.directive.published).toBe(true);
    expect(res.body.directive.publishedAt).toBeTruthy();
  });

  it('PATCH /directives/:id → actualiza campos bilingües (admin)', async () => {
    const admin = await createUser('admin');
    const created = await api()
      .post('/api/v1/directives')
      .set('Authorization', bearer(admin.token))
      .send(directivePayload('patch'));
    const res = await api()
      .patch(`/api/v1/directives/${created.body.directive.id}`)
      .set('Authorization', bearer(admin.token))
      .send({ titleZh: '文化更新', category: 'legal' });
    expect(res.status).toBe(200);
    expect(res.body.directive).toMatchObject({ titleZh: '文化更新', category: 'legal' });
  });

  it('DELETE /directives/:id → {deleted:true} (admin)', async () => {
    const admin = await createUser('admin');
    const created = await api()
      .post('/api/v1/directives')
      .set('Authorization', bearer(admin.token))
      .send(directivePayload('delete'));
    const res = await api()
      .delete(`/api/v1/directives/${created.body.directive.id}`)
      .set('Authorization', bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deleted: true });
  });
});
