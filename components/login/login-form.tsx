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
