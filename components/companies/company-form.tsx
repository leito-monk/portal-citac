'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/components/api-client';

interface CompanyFormProps {
  company?: {
    id: string;
    name: string;
    nameZh: string | null;
    sector: string | null;
    description: string | null;
    descriptionZh: string | null;
    website: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    logoUrl: string | null;
    country: string;
  };
}

export function CompanyForm({ company }: CompanyFormProps) {
  const t = useTranslations('companies');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const isEdit = Boolean(company);

  const [open, setOpen] = React.useState(!isEdit);
  const [name, setName] = React.useState(company?.name ?? '');
  const [nameZh, setNameZh] = React.useState(company?.nameZh ?? '');
  const [sector, setSector] = React.useState(company?.sector ?? '');
  const [description, setDescription] = React.useState(company?.description ?? '');
  const [descriptionZh, setDescriptionZh] = React.useState(company?.descriptionZh ?? '');
  const [website, setWebsite] = React.useState(company?.website ?? '');
  const [contactEmail, setContactEmail] = React.useState(company?.contactEmail ?? '');
  const [contactPhone, setContactPhone] = React.useState(company?.contactPhone ?? '');
  const [logoUrl, setLogoUrl] = React.useState(company?.logoUrl ?? '');
  const [country, setCountry] = React.useState<'AR' | 'CN'>(
    company?.country === 'AR' ? 'AR' : 'CN'
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      name,
      nameZh: nameZh || null,
      sector: sector || null,
      description: description || null,
      descriptionZh: descriptionZh || null,
      website: website || null,
      contactEmail: contactEmail || null,
      contactPhone: contactPhone || null,
      logoUrl: logoUrl || null,
      country
    };
    try {
      if (isEdit && company) {
        await api(`/api/v1/companies/${company.id}`, { method: 'PATCH', body });
      } else {
        await api('/api/v1/companies', { method: 'POST', body });
      }
      router.refresh();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setSaving(false);
    }
  }

  if (!open && !isEdit) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Building2 className="h-4 w-4" aria-hidden />
        {t('createTitle')}
      </Button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-lg space-y-3 rounded-lg border bg-card p-4"
    >
      <h2 className="text-sm font-semibold">{isEdit ? t('editTitle') : t('createTitle')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="c-name">{t('name')} *</Label>
          <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="c-name-zh">{t('nameZh')}</Label>
          <Input id="c-name-zh" value={nameZh} onChange={(e) => setNameZh(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="c-country">{t('country')}</Label>
        <select
          id="c-country"
          value={country}
          onChange={(e) => setCountry(e.target.value === 'AR' ? 'AR' : 'CN')}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
        >
          <option value="AR">{t('countryAR')}</option>
          <option value="CN">{t('countryCN')}</option>
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="c-sector">{t('sector')}</Label>
        <Input id="c-sector" value={sector} onChange={(e) => setSector(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="c-desc">{t('description')}</Label>
        <Textarea id="c-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="c-desc-zh">{t('descriptionZh')}</Label>
        <Textarea id="c-desc-zh" rows={3} value={descriptionZh} onChange={(e) => setDescriptionZh(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="c-website">{t('website')}</Label>
          <Input id="c-website" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="c-email">{t('contactEmail')}</Label>
          <Input id="c-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="c-phone">{t('contactPhone')}</Label>
          <Input id="c-phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="c-logo">{t('logo')}</Label>
          <Input id="c-logo" type="url" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
        </div>
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? tCommon('loading') : tCommon('save')}
        </Button>
        {!isEdit ? (
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            {tCommon('cancel')}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
