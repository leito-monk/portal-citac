import { describe, expect, it } from 'vitest';
import { cityName, resolveContent, resolveField } from '@/lib/i18n';

describe('i18n.resolveContent / resolveField', () => {
  const obj = {
    title: 'Reunión B2B',
    titleZh: '商务会议',
    name: 'StepFun',
    nameZh: '阶跃星辰'
  };

  it('locale es → campo base', () => {
    expect(resolveContent(obj, 'es')).toBe('Reunión B2B');
    expect(resolveContent(obj, 'es', 'name')).toBe('StepFun');
  });

  it('locale zh-CN → campo Zh', () => {
    expect(resolveContent(obj, 'zh-CN')).toBe('商务会议');
    expect(resolveContent(obj, 'zh-CN', 'name')).toBe('阶跃星辰');
  });

  it('zh-CN con campo Zh vacío → fallback a ES', () => {
    expect(resolveField({ title: 'Foro', titleZh: '' }, 'zh-CN', 'title')).toBe('Foro');
    expect(resolveField({ title: 'Foro', titleZh: '   ' }, 'zh-CN', 'title')).toBe('Foro');
    expect(resolveField({ title: 'Foro' }, 'zh-CN', 'title')).toBe('Foro');
  });

  it('es con campo Zh ausente → campo base', () => {
    expect(resolveField({ title: 'Foro' }, 'es', 'title')).toBe('Foro');
  });

  it('campo ausente → null', () => {
    expect(resolveField({}, 'es', 'title')).toBeNull();
    expect(resolveField({}, 'zh-CN', 'title')).toBeNull();
  });
});

describe('i18n.cityName', () => {
  it('traduce ciudades conocidas', () => {
    expect(cityName('Shanghai', 'es')).toBe('Shanghai');
    expect(cityName('Shanghai', 'zh-CN')).toBe('上海');
    expect(cityName('Beijing', 'zh-CN')).toBe('北京');
    expect(cityName('Shenzhen', 'zh-CN')).toBe('深圳');
    expect(cityName('Buenos Aires', 'zh-CN')).toBe('布宜诺斯艾利斯');
  });

  it('ciudad desconocida → se devuelve tal cual', () => {
    expect(cityName('Mendoza', 'zh-CN')).toBe('Mendoza');
  });
});
