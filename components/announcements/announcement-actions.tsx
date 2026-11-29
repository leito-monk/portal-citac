'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/components/api-client';
import { AnnouncementForm, type AnnouncementFormData } from '@/components/announcements/announcement-form';

interface AnnouncementActionsProps {
  announcement: AnnouncementFormData;
  missions?: Array<{ id: string; name: string; nameZh: string | null }>;
}

export function AnnouncementActions({ announcement, missions = [] }: AnnouncementActionsProps) {
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [editing, setEditing] = React.useState(false);

  async function handleDelete() {
    if (!window.confirm(tCommon('confirmDelete'))) return;
    setBusy(true);
    try {
      await api(`/api/v1/announcements/${announcement.id}`, { method: 'DELETE' });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <AnnouncementForm
        announcement={announcement}
        missions={missions}
        onDone={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="flex gap-2 pt-1">
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setEditing(true)}>
        <Pencil className="h-3.5 w-3.5" aria-hidden />
        {tCommon('edit')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        disabled={busy}
        onClick={handleDelete}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        {tCommon('delete')}
      </Button>
    </div>
  );
}
