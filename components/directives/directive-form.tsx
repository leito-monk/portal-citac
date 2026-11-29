'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { BookOpenText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/components/api-client';

interface DirectiveFormProps {
  directive?: {
    id: string;
    title: string;
    titleZh: string | null;
    category: string;
    contentMd: string;
    contentMdZh: string | null;
    published: boolean;
  };
  onDone?: () => void;
}

const CATEGORIES = ['normativa', 'cultural', 'comercial', 'legal', 'idioma'] as const;

export function DirectiveForm({ directive, onDone }: DirectiveFormProps) {
  const t = useTranslations('directives');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const isEdit = Boolean(directive);

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState(directive?.title ?? '');
  const [titleZh, setTitleZh] = React.useState(directive?.titleZh ?? '');
  const [category, setCategory] = React.useState<string>(directive?.category ?? 'cultural');
  const [contentMd, setContentMd] = React.useState(directive?.contentMd ?? '');
  const [contentMdZh, setContentMdZh] = React.useState(directive?.contentMdZh ?? '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      title,
      titleZh: titleZh || null,
      category,
      contentMd,
      contentMdZh: contentMdZh || null
    };
    try {
      if (isEdit && directive) {
        await api(`/api/v1/directives/${directive.id}`, { method: 'PATCH', body });
      } else {
        await api('/api/v1/directives', { method: 'POST', body });
      }
      router.refresh();
      setOpen(false);
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setSaving(false);
    }
  }

  if (!open && !isEdit) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <BookOpenText className="h-4 w-4" aria-hidden />
        {t('createTitle')}
      </Button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-2xl space-y-3 rounded-lg border bg-card p-4"
    >
      <h2 className="text-sm font-semibold">{isEdit ? t('editTitle') : t('createTitle')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="d-title">{t('titleLabel')} *</Label>
          <Input id="d-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="d-title-zh">{t('titleZh')}</Label>
          <Input id="d-title-zh" value={titleZh} onChange={(e) => setTitleZh(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="d-category">{t('category.label')} *</Label>
        <select
          id="d-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`category.${c}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="d-content">{t('content')} *</Label>
        <Textarea
          id="d-content"
          rows={6}
          value={contentMd}
          onChange={(e) => setContentMd(e.target.value)}
          required
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="d-content-zh">{t('contentZh')}</Label>
        <Textarea
          id="d-content-zh"
          rows={4}
          value={contentMdZh}
          onChange={(e) => setContentMdZh(e.target.value)}
        />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? tCommon('loading') : tCommon('save')}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          {tCommon('cancel')}
        </Button>
      </div>
    </form>
  );
}
