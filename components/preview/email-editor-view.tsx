'use client';

import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Input } from '@/components/ui';
import { apiFetch } from '@/lib/api-client';
import {
  FIELD,
  SaveButton,
  SettingsWindow,
  SuccessMessage,
} from './settings-window';

function EmailForm({
  initialEmail,
  onSuccess,
}: {
  initialEmail: string;
  onSuccess: (message: ReactNode) => void;
}) {
  const queryClient = useQueryClient();
  const [newEmail, setNewEmail] = useState('');
  const isValid = newEmail.includes('@') && newEmail !== initialEmail;

  const save = useMutation({
    mutationFn: () =>
      apiFetch<{ email: string }>(
        '/api/user/update-email',
        { method: 'POST', json: { newEmail } },
        'Failed to update your email'
      ),
    onSuccess: ({ email }) => {
      queryClient.invalidateQueries({ queryKey: ['authInfo'] });
      onSuccess(
        <SuccessMessage title="Email Changed">
          <p className="mb-4 text-center text-sm text-gray-600">
            From now on, log in with{' '}
            <span className="font-semibold">{email}</span>.
          </p>
        </SuccessMessage>
      );
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (isValid && !save.isPending) save.mutate();
      }}
    >
      <Input
        id="new-email"
        type="email"
        autoComplete="email"
        placeholder="New Email"
        value={newEmail}
        onChange={(e) => setNewEmail(e.target.value)}
        disabled={save.isPending}
        className={FIELD}
      />
      <SaveButton isSaving={save.isPending} disabled={!isValid}>
        Update My Email
      </SaveButton>
    </form>
  );
}

export default function EmailEditorView({
  initialEmail,
  isOpen,
  onClose,
}: {
  initialEmail: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <SettingsWindow
      isOpen={isOpen}
      onClose={onClose}
      title="Change Email"
      description="Change the email you use to log in to Bento."
    >
      {(succeed) => (
        <EmailForm initialEmail={initialEmail} onSuccess={succeed} />
      )}
    </SettingsWindow>
  );
}
