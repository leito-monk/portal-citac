import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ProfileForm } from '@/components/profile/profile-form';

export default async function ProfilePage() {
  const session = await requireUser();
  const t = await getTranslations('profile');

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      email: true,
      name: true,
      role: true,
      orgName: true,
      orgType: true,
      country: true
    }
  });
  if (!user) redirect('/login');

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={session} pathname="/profile" />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle className="text-xl">{t('title')}</CardTitle>
            <CardDescription>{t('subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm
              initial={{
                name: user.name ?? '',
                orgName: user.orgName ?? '',
                orgType: user.orgType ?? '',
                country: user.country
              }}
              email={user.email}
              role={user.role}
            />
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
