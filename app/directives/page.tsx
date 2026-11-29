import { getLocale, getTranslations } from 'next-intl/server';
import { BookOpenText } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { DirectiveForm } from '@/components/directives/directive-form';
import { DirectiveActions } from '@/components/directives/directive-actions';
import { Markdown } from '@/components/markdown';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export default async function DirectivesPage() {
  const user = await requireUser();
  const t = await getTranslations('directives');
  const locale = await getLocale();
  const isAdmin = user.role === 'admin';

  const directives = await prisma.directive.findMany({
    where: isAdmin ? {} : { published: true },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/directives" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader title={t('title')} subtitle={t('subtitle')}>
          {isAdmin ? <DirectiveForm /> : null}
        </PageHeader>

        {directives.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <div className="space-y-4">
            {directives.map((d) => (
              <Card key={d.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{t(`category.${d.category}`)}</Badge>
                    <h2 className="text-base font-semibold">
                      {resolveContent(d, locale, 'title') || d.title}
                    </h2>
                    {d.published ? (
                      <Badge variant="outline">{t('published')}</Badge>
                    ) : (
                      <Badge variant="accent">{t('draft')}</Badge>
                    )}
                  </div>
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <Markdown>
                      {resolveContent(d, locale, 'contentMd') || d.contentMd}
                    </Markdown>
                  </div>
                  {d.publishedAt ? (
                    <p className="text-xs text-muted-foreground">
                      {t('publishedAt', { date: formatDate(d.publishedAt, locale) })}
                    </p>
                  ) : null}
                  {isAdmin ? (
                    <DirectiveActions
                      directive={{
                        id: d.id,
                        title: d.title,
                        titleZh: d.titleZh,
                        category: d.category,
                        contentMd: d.contentMd,
                        contentMdZh: d.contentMdZh,
                        published: d.published
                      }}
                    />
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
