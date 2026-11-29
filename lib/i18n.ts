export type Locale = 'es' | 'zh-CN';

export const LOCALES: Locale[] = ['es', 'zh-CN'];

/**
 * Resuelve un campo bilingüe según el locale activo.
 * Si el campo ZH no existe (o está vacío) y el locale es zh-CN,
 * hace fallback al campo ES.
 *
 * @param content objeto con campos `field` y `fieldZh`
 * @param locale 'es' | 'zh-CN'
 * @param field nombre del campo base (default: 'title')
 */
export function resolveContent(
  content: Record<string, unknown>,
  locale: string,
  field = 'title'
): string | null {
  return resolveField(content, locale, field);
}

export function resolveField(
  obj: Record<string, unknown>,
  locale: string,
  field: string
): string | null {
  const esValue = obj[field];
  const zhValue = obj[`${field}Zh`];

  if (locale === 'zh-CN') {
    if (typeof zhValue === 'string' && zhValue.trim() !== '') return zhValue;
  }
  return typeof esValue === 'string' ? esValue : null;
}

/** Ciudades con nombre bilingüe. */
export const CITY_NAMES: Record<string, { es: string; zh: string }> = {
  Shanghai: { es: 'Shanghai', zh: '上海' },
  Beijing: { es: 'Beijing', zh: '北京' },
  Shenzhen: { es: 'Shenzhen', zh: '深圳' },
  'Buenos Aires': { es: 'Buenos Aires', zh: '布宜诺斯艾利斯' },
  Frankfurt: { es: 'Frankfurt', zh: '法兰克福' }
};

export function cityName(city: string, locale: string): string {
  const entry = CITY_NAMES[city];
  if (!entry) return city;
  return locale === 'zh-CN' ? entry.zh : entry.es;
}
