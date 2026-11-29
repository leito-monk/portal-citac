'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/components/api-client';
import { InteractionForm } from '@/components/contacts/interaction-form';

interface InteractionActionsProps {
  interaction: {
    id: string;
    companyId: string;
    type: string;
    date: string;
    summary: string;
    summaryZh: string | null;
    followUpNeeded: boolean;
    followUpDate: string | null;
    notes: string | null;
    missionId: string | null;
  };
}

export function InteractionActions({ interaction }: InteractionActionsProps) {
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  async function handleDelete() {
    if (!window.confirm(tCommon('confirmDelete'))) return;
    setDeleting(true);
    try {
      await api(`/api/v1/contacts/${interaction.id}`, { method: 'DELETE' });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setDeleting(false);
    }
  }

  if (editing) {
    return <InteractionForm interaction={interaction} onDone={() => setEditing(false)} />;
  }

  return (
    <div className="flex gap-2 pt-1">
      <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
        <Pencil className="h-3.5 w-3.5" aria-hidden />
        {tCommon('edit')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        onClick={handleDelete}
        disabled={deleting}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        {deleting ? tCommon('loading') : tCommon('delete')}
      </Button>
    </div>
  );
}
