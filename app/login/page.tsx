import { Suspense } from 'react';
import { LoginForm } from '@/components/login/login-form';
import { isDevLoginEnabled } from '@/lib/dev-login';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm devLogin={isDevLoginEnabled()} />
    </Suspense>
  );
}
