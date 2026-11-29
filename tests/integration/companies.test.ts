import { beforeAll, describe, expect, it } from 'vitest';
import {
  api,
  bearer,
  createCompany,
  createUser,
  expectApiError,
  expectPage,
  resetDb
} from './helpers';
import { prisma } from '@/lib/prisma';

const companyPayload = (suffix: string) => ({
  name: `China Corp ${suffix}`,
  nameZh: `中国公司 ${suffix}`,
  sector: 'Inteligencia Artificial',
  description: 'Empresa de tecnología',
  descriptionZh: '科技公司',
  website: 'https://example.com',
  contactEmail: `contacto-${suffix}@example.com`
});

describe('API v1 — empresas y productos (14.5)', () => {
  beforeAll(resetDb);

  it('GET /companies → paginación con {data,next_cursor,total}', async () => {
    const user = await createUser('viewer');
    await createCompany(user.id);
    const res = await api().get('/api/v1/companies?limit=5').set('Authorization', bearer(user.token));
    expectPage(res);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('POST /companies → 403 para participante_ar', async () => {
    const participant = await createUser('participante_ar');
    const res = await api()
      .post('/api/v1/companies')
      .set('Authorization', bearer(participant.token))
      .send(companyPayload('denied'));
    expectApiError(res, 403, 'FORBIDDEN');
  });

  it('POST /companies → 201 para participante_cn y admin', async () => {
    const cn = await createUser('participante_cn', { country: 'CN' });
    const payload = companyPayload('cn');
    const res = await api()
      .post('/api/v1/companies')
      .set('Authorization', bearer(cn.token))
      .send(payload);
    expect(res.status).toBe(201);
    expect(res.body.company).toMatchObject({ name: payload.name, nameZh: payload.nameZh });
    expect(res.body.company.createdBy).toBe(cn.id);
  });

  it('POST/PATCH /companies gestiona el país (AR explícito, CN por defecto)', async () => {
    const admin = await createUser('admin');
    const ar = await api()
      .post('/api/v1/companies')
      .set('Authorization', bearer(admin.token))
      .send({ ...companyPayload('ar'), country: 'AR' });
    expect(ar.status).toBe(201);
    expect(ar.body.company.country).toBe('AR');

    const cn = await api()
      .post('/api/v1/companies')
      .set('Authorization', bearer(admin.token))
      .send(companyPayload('default-cn'));
    expect(cn.body.company.country).toBe('CN');

    const patched = await api()
      .patch(`/api/v1/companies/${cn.body.company.id}`)
      .set('Authorization', bearer(admin.token))
      .send({ country: 'AR' });
    expect(patched.status).toBe(200);
    expect(patched.body.company.country).toBe('AR');
  });

  it('POST /companies valida website inválido → 400', async () => {
    const admin = await createUser('admin');
    const res = await api()
      .post('/api/v1/companies')
      .set('Authorization', bearer(admin.token))
      .send({ ...companyPayload('bad'), website: 'not-a-url' });
    expectApiError(res, 400, 'VALIDATION');
  });

  it('GET /companies/:id incluye productos', async () => {
    const admin = await createUser('admin');
    const company = await createCompany(admin.id);
    await prisma.product.create({
      data: { companyId: company.id, name: 'Producto A', nameZh: '产品A', category: 'IA' }
    });
    const res = await api()
      .get(`/api/v1/companies/${company.id}`)
      .set('Authorization', bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.company.products.map((p: { name: string }) => p.name)).toContain('Producto A');
  });

  it('PATCH /companies/:id → participante_cn solo gestiona su empresa', async () => {
    const cn = await createUser('participante_cn', { country: 'CN' });
    const admin = await createUser('admin');
    const own = await createCompany(cn.id);
    const other = await createCompany(admin.id);

    const ok = await api()
      .patch(`/api/v1/companies/${own.id}`)
      .set('Authorization', bearer(cn.token))
      .send({ sector: 'Robótica' });
    expect(ok.status).toBe(200);
    expect(ok.body.company.sector).toBe('Robótica');

    const denied = await api()
      .patch(`/api/v1/companies/${other.id}`)
      .set('Authorization', bearer(cn.token))
      .send({ sector: 'Robótica' });
    expectApiError(denied, 403, 'FORBIDDEN');
  });

  it('CRUD de productos: crear, actualizar y eliminar', async () => {
    const admin = await createUser('admin');
    const company = await createCompany(admin.id);

    const created = await api()
      .post(`/api/v1/companies/${company.id}/products`)
      .set('Authorization', bearer(admin.token))
      .send({ name: 'Modelo X', nameZh: '型号X', category: 'Hardware', priceRange: 'USD 100-200' });
    expect(created.status).toBe(201);
    const productId = created.body.product.id;

    const updated = await api()
      .patch(`/api/v1/companies/${company.id}/products/${productId}`)
      .set('Authorization', bearer(admin.token))
      .send({ name: 'Modelo X Pro' });
    expect(updated.status).toBe(200);
    expect(updated.body.product.name).toBe('Modelo X Pro');

    const removed = await api()
      .delete(`/api/v1/companies/${company.id}/products/${productId}`)
      .set('Authorization', bearer(admin.token));
    expect(removed.status).toBe(200);
    expect(removed.body).toEqual({ deleted: true });
    expect(await prisma.product.findUnique({ where: { id: productId } })).toBeNull();
  });
});
