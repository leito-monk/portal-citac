'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Pencil, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/components/api-client';
import { DirectiveForm } from '@/components/directives/directive-form';

interface DirectiveActionsProps {
  directive: {
    id: string;
    title: string;
    titleZh: string | null;
    category: string;
    contentMd: string;
    contentMdZh: string | null;
    published: boolean;
  };
}

export function DirectiveActions({ directive }: DirectiveActionsProps) {
  const t = useTranslations('directives');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return <DirectiveForm directive={directive} onDone={() => setEditing(false)} />;
  }

  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <Button size="sm" variant="ghost" onClick={() => setEditing(true)} disabled={busy}>
        <Pencil className="h-3.5 w-3.5" aria-hidden />
        {tCommon('edit')}
      </Button>
      {!directive.published ? (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => run(() => api(`/api/v1/directives/${directive.id}/publish`, { method: 'POST' }))}
        >
          <Send className="h-3.5 w-3.5" aria-hidden />
          {t('publish')}
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        disabled={busy}
        onClick={() => {
          if (!window.confirm(tCommon('confirmDelete'))) return;
          run(() => api(`/api/v1/directives/${directive.id}`, { method: 'DELETE' }));
        }}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        {tCommon('delete')}
      </Button>
    </div>
  );
}
