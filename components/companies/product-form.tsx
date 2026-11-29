'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Package, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/components/api-client';

interface ProductFormProps {
  companyId: string;
  product?: {
    id: string;
    name: string;
    nameZh: string | null;
    description: string | null;
    descriptionZh: string | null;
    category: string | null;
    imageUrl: string | null;
    datasheetUrl: string | null;
    priceRange: string | null;
  };
}

export function ProductForm({ companyId, product }: ProductFormProps) {
  const t = useTranslations('companies');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const isEdit = Boolean(product);

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState(product?.name ?? '');
  const [nameZh, setNameZh] = React.useState(product?.nameZh ?? '');
  const [description, setDescription] = React.useState(product?.description ?? '');
  const [descriptionZh, setDescriptionZh] = React.useState(product?.descriptionZh ?? '');
  const [category, setCategory] = React.useState(product?.category ?? '');
  const [imageUrl, setImageUrl] = React.useState(product?.imageUrl ?? '');
  const [datasheetUrl, setDatasheetUrl] = React.useState(product?.datasheetUrl ?? '');
  const [priceRange, setPriceRange] = React.useState(product?.priceRange ?? '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      name,
      nameZh: nameZh || null,
      description: description || null,
      descriptionZh: descriptionZh || null,
      category: category || null,
      imageUrl: imageUrl || null,
      datasheetUrl: datasheetUrl || null,
      priceRange: priceRange || null
    };
    try {
      if (isEdit && product) {
        await api(`/api/v1/companies/${companyId}/products/${product.id}`, {
          method: 'PATCH',
          body
        });
      } else {
        await api(`/api/v1/companies/${companyId}/products`, { method: 'POST', body });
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
        <Package className="h-4 w-4" aria-hidden />
        {t('addProduct')}
      </Button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full space-y-3 rounded-lg border bg-card p-4"
    >
      <h3 className="text-sm font-semibold">{isEdit ? t('editProduct') : t('addProduct')}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="p-name">{t('productName')} *</Label>
          <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-name-zh">{t('productNameZh')}</Label>
          <Input id="p-name-zh" value={nameZh} onChange={(e) => setNameZh(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="p-desc">{t('productDescription')}</Label>
        <Textarea id="p-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="p-desc-zh">{t('productDescriptionZh')}</Label>
        <Textarea id="p-desc-zh" rows={2} value={descriptionZh} onChange={(e) => setDescriptionZh(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="p-category">{t('category')}</Label>
          <Input id="p-category" value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-price">{t('priceRange')}</Label>
          <Input id="p-price" value={priceRange} onChange={(e) => setPriceRange(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="p-image">{t('imageUrl')}</Label>
          <Input id="p-image" type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-datasheet">{t('datasheet')}</Label>
          <Input id="p-datasheet" type="url" value={datasheetUrl} onChange={(e) => setDatasheetUrl(e.target.value)} />
        </div>
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? tCommon('loading') : tCommon('save')}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          {tCommon('cancel')}
        </Button>
      </div>
    </form>
  );
}
