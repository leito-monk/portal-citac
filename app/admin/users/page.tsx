import { getLocale, getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/server';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { UserRowActions } from '@/components/admin/user-row-actions';

export default async function AdminUsersPage() {
  const user = await requireAdmin();
  const t = await getTranslations('admin');
  const locale = await getLocale();

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      orgName: true,
      country: true,
      createdAt: true
    }
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/admin/users" />
      <main id="main" className="container flex-1 py-6">
        <PageHeader title={t('usersTitle')} />

        <Card>
          <CardContent className="p-0">
            {users.length === 0 ? (
              <EmptyState title={t('users')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                      <th className="px-4 py-3 font-medium">{t('email')}</th>
                      <th className="px-4 py-3 font-medium">{t('name')}</th>
                      <th className="px-4 py-3 font-medium">{t('role')}</th>
                      <th className="px-4 py-3 font-medium">{t('org')}</th>
                      <th className="px-4 py-3 font-medium">{t('country.label')}</th>
                      <th className="px-4 py-3 font-medium">{t('changeRole')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b last:border-0">
                        <td className="px-4 py-3">{u.email || '—'}</td>
                        <td className="px-4 py-3">{u.name || '—'}</td>
                        <td className="px-4 py-3">
                          <Badge variant={u.role === 'admin' ? 'accent' : 'secondary'}>{u.role}</Badge>
                        </td>
                        <td className="px-4 py-3">{u.orgName || '—'}</td>
                        <td className="px-4 py-3">
                          {u.country ? t(`country.${u.country}`) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <UserRowActions user={u} currentUserId={user.id} />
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
