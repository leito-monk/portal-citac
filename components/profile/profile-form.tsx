'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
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

interface ProfileFormProps {
  initial: {
    name: string;
    orgName: string;
    orgType: string;
    country: string;
  };
  email: string | null;
  role: string;
}

export function ProfileForm({ initial, email, role }: ProfileFormProps) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const tDash = useTranslations('dashboard');
  const router = useRouter();

  const [name, setName] = useState(initial.name);
  const [orgName, setOrgName] = useState(initial.orgName);
  const [orgType, setOrgType] = useState(initial.orgType);
  const [country, setCountry] = useState(initial.country);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);
    try {
      await api('/api/v1/auth/me', {
        method: 'PATCH',
        body: {
          name,
          orgName: orgName || null,
          orgType: orgType || null,
          country
        }
      });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5 rounded-md bg-muted/50 p-3">
        <Label>{t('email')}</Label>
        <p className="text-sm text-muted-foreground">{email ?? t('emailNone')}</p>
        <p className="text-xs text-muted-foreground">{t('emailHint')}</p>
      </div>

      <div className="space-y-1.5">
        <Label>{t('role')}</Label>
        <p className="text-sm text-muted-foreground">{tDash(`role.${role}`)}</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="name">
          {tOnboarding('name')} <span aria-hidden className="text-destructive">*</span>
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
        <Label htmlFor="orgName">{tOnboarding('orgName')}</Label>
        <Input
          id="orgName"
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          maxLength={160}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="orgType">{tOnboarding('orgType.label')}</Label>
        <Select value={orgType} onValueChange={setOrgType}>
          <SelectTrigger id="orgType" className="w-full">
            <SelectValue placeholder={tCommon('optional')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="empresa">{tOnboarding('orgType.empresa')}</SelectItem>
            <SelectItem value="universidad">{tOnboarding('orgType.universidad')}</SelectItem>
            <SelectItem value="organismo">{tOnboarding('orgType.organismo')}</SelectItem>
            <SelectItem value="centro_investigacion">
              {tOnboarding('orgType.centro_investigacion')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="country">
          {tOnboarding('country.label')} <span aria-hidden className="text-destructive">*</span>
        </Label>
        <Select value={country} onValueChange={setCountry}>
          <SelectTrigger id="country" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="AR">{tOnboarding('country.AR')}</SelectItem>
            <SelectItem value="CN">{tOnboarding('country.CN')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {saved ? (
        <p className="text-sm text-green-600" role="status">
          {t('saved')}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={loading}>
        {t('save')}
      </Button>
    </form>
  );
}
