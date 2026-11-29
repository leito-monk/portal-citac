'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/components/api-client';

interface AnnouncementActionsProps {
  announcement: {
    id: string;
    title: string;
    titleZh: string | null;
    content: string;
    contentZh: string | null;
    missionId: string | null;
  };
}

export function AnnouncementActions({ announcement }: AnnouncementActionsProps) {
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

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

  return (
    <div className="flex gap-2 pt-1">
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
