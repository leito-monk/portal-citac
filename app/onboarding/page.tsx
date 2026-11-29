'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { api } from '@/components/api-client';

export default function OnboardingPage() {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('');
  const [country, setCountry] = useState('AR');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api('/api/v1/auth/onboarding', {
        method: 'POST',
        body: {
          name,
          orgName: orgName || null,
          orgType: orgType || null,
          country
        }
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle className="text-xl">{t('title')}</CardTitle>
            <CardDescription>{t('subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="name">
                  {t('name')} <span aria-hidden className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="orgName">{t('orgName')}</Label>
                <Input
                  id="orgName"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  maxLength={160}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="orgType">{t('orgType.label')}</Label>
                <Select value={orgType} onValueChange={setOrgType}>
                  <SelectTrigger id="orgType" className="w-full">
                    <SelectValue placeholder={tCommon('optional')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="empresa">{t('orgType.empresa')}</SelectItem>
                    <SelectItem value="universidad">{t('orgType.universidad')}</SelectItem>
                    <SelectItem value="organismo">{t('orgType.organismo')}</SelectItem>
                    <SelectItem value="centro_investigacion">
                      {t('orgType.centro_investigacion')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="country">
                  {t('country.label')} <span aria-hidden className="text-destructive">*</span>
                </Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger id="country" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AR">{t('country.AR')}</SelectItem>
                    <SelectItem value="CN">{t('country.CN')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}

              <Button type="submit" className="w-full" disabled={loading}>
                {t('submit')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
