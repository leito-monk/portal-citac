'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type DevAccountKey = 'admin' | 'ar' | 'cn' | 'viewer';

const DEV_ACCOUNT_LABELS: Record<DevAccountKey, string> = {
  admin: 'devAdmin',
  ar: 'devAr',
  cn: 'devCn',
  viewer: 'devViewer'
};

function GoogleIcon() {
  return (
    <svg aria-hidden className="h-5 w-5" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23-1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function WeChatIcon() {
  return (
    <svg aria-hidden className="h-5 w-5" viewBox="0 0 24 24" fill="#07C160">
      <path d="M8.69 4C4.99 4 2 6.58 2 9.77c0 1.84 1 3.46 2.56 4.52l-.64 1.94 2.24-1.12c.8.22 1.65.35 2.53.35h.27a5.4 5.4 0 0 1-.23-1.55c0-3.05 2.93-5.52 6.55-5.52h.25C15.06 5.85 12.16 4 8.69 4zM6.5 8.05a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8zm4.4 0a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8z" />
      <path d="M22 13.9c0-2.68-2.62-4.85-5.86-4.85s-5.86 2.17-5.86 4.85 2.62 4.85 5.86 4.85c.73 0 1.43-.11 2.07-.31l1.9.95-.53-1.62C20.9 16.9 22 15.5 22 13.9zm-7.78-.85a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5zm3.85 0a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5z" />
    </svg>
  );
}

function DevLogin({ from }: { from: string }) {
  const t = useTranslations('login');
  const locale = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<DevAccountKey | null>(null);

  async function enter(account: DevAccountKey) {
    setError(null);
    setBusy(account);
    try {
      const res = await fetch('/api/v1/auth/dev-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account, from, locale })
      });
      if (!res.ok) throw new Error('dev login failed');
      const data = (await res.json()) as { redirect?: string };
      window.location.assign(data.redirect || '/dashboard');
    } catch {
      setError(t('devError'));
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <div className="text-center">
        <p className="text-sm font-medium">{t('devTitle')}</p>
        <p className="text-xs text-muted-foreground">{t('devSubtitle')}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(DEV_ACCOUNT_LABELS) as DevAccountKey[]).map((key) => (
          <Button
            key={key}
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy !== null}
            onClick={() => void enter(key)}
          >
            {t(DEV_ACCOUNT_LABELS[key])}
          </Button>
        ))}
      </div>
      {error ? (
        <p className="text-center text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function LoginForm({ devLogin }: { devLogin: boolean }) {
  const t = useTranslations('login');
  const searchParams = useSearchParams();
  const from = searchParams.get('from') || '/dashboard';
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    try {
      await signIn('google', { callbackUrl: from });
    } catch {
      setError(t('error'));
      setLoading(false);
    }
  }

  async function handleWeChat() {
    setError(null);
    setLoading(true);
    try {
      await signIn('wechat', { callbackUrl: from });
    } catch {
      setError(t('error'));
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">{t('title')}</CardTitle>
            <CardDescription>{t('subtitle')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              className="w-full"
              variant="outline"
              size="lg"
              onClick={handleGoogle}
              disabled={loading}
            >
              <GoogleIcon />
              {t('googleButton')}
            </Button>
            <Button
              className="w-full"
              variant="outline"
              size="lg"
              onClick={handleWeChat}
              disabled={loading}
            >
              <WeChatIcon />
              {t('wechatButton')}
            </Button>
            {devLogin ? <DevLogin from={from} /> : null}
            {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
            <p className="text-center text-xs text-muted-foreground">{t('newUser')}</p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
