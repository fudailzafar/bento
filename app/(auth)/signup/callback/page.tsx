'use server';

import SignupCallbackClient from '@/components/auth/sign-up-callback-client';
import React, { Suspense } from 'react';

export default async function SignupCallbackPage() {
  return (
    <Suspense>
      <SignupCallbackClient />
    </Suspense>
  );
}
