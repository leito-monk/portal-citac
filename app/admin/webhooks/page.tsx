import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/server';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { WebhookForm } from '@/components/admin/webhook-form';

export default async function AdminWebhooksPage() {
  const user = await requireAdmin();
  const t = await getTranslations('admin');

  const webhooks = await prisma.webhook.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      url: true,
      events: true,
      active: true,
      createdAt: true
    }
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/admin/webhooks" />
      <main id="main" className="container flex-1 py-6">
        <PageHeader title={t('webhooksTitle')}>
          <WebhookForm />
        </PageHeader>

        <Card>
          <CardContent className="p-0">
            {webhooks.length === 0 ? (
              <EmptyState title={t('webhooks')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                      <th className="px-4 py-3 font-medium">{t('webhookUrl')}</th>
                      <th className="px-4 py-3 font-medium">{t('webhookEvents')}</th>
                      <th className="px-4 py-3 font-medium">{t('active')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {webhooks.map((w) => (
                      <tr key={w.id} className="border-b last:border-0">
                        <td className="px-4 py-3 font-mono text-xs">{w.url}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {w.events.map((ev) => (
                              <Badge key={ev} variant="secondary">
                                {ev}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={w.active ? 'default' : 'outline'}>
                            {w.active ? t('active') : t('inactive')}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
