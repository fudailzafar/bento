'use client';

import { useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Input } from '@/components/ui';
import { MIN_PASSWORD_LENGTH } from '@/lib';
import { apiFetch } from '@/lib/api-client';
import {
  FIELD,
  SaveButton,
  SettingsWindow,
  SuccessMessage,
} from './settings-window';

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  disabled: boolean;
}) {
  const [isShown, setIsShown] = useState(false);
  return (
    <div className="relative w-full">
      <Input
        id={id}
        aria-label={label}
        type={isShown ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`${FIELD} pr-[76px]`}
      />
      <button
        type="button"
        onClick={() => setIsShown(!isShown)}
        className="absolute right-2 top-1/2 flex h-8 w-[60px] -translate-y-1/2 items-center justify-center rounded bg-white text-xs font-semibold text-black shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-all hover:bg-gray-50 active:scale-95 active:bg-gray-200 active:shadow-none"
      >
        {isShown ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

function PasswordForm({
  onSuccess,
}: {
  onSuccess: (message: ReactNode) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const isLongEnough = newPassword.length >= MIN_PASSWORD_LENGTH;
  const isValid = !!currentPassword && isLongEnough;

  const save = useMutation({
    mutationFn: () =>
      apiFetch(
        '/api/user/update-password',
        { method: 'POST', json: { currentPassword, newPassword } },
        'Failed to update password'
      ),
    onSuccess: () =>
      onSuccess(
        <SuccessMessage title="Password Changed">
          <p className="mb-4 text-center text-sm text-gray-600">
            Your other devices have been logged out.
          </p>
        </SuccessMessage>
      ),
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
      <PasswordField
        id="current-password"
        label="Current Password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={setCurrentPassword}
        disabled={save.isPending}
      />
      <div className="flex flex-col gap-2">
        <PasswordField
          id="new-password"
          label="New Password"
          autoComplete="new-password"
          value={newPassword}
          onChange={setNewPassword}
          disabled={save.isPending}
        />
        {newPassword && !isLongEnough && (
          <p className="text-xs text-red-600">
            Password must be at least {MIN_PASSWORD_LENGTH} characters
          </p>
        )}
      </div>
      <SaveButton isSaving={save.isPending} disabled={!isValid}>
        Save Password
      </SaveButton>
    </form>
  );
}

export default function PasswordEditorView({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <SettingsWindow
      isOpen={isOpen}
      onClose={onClose}
      title="Change Password"
      description="Change the password you use to log in to Bento."
    >
      {(succeed) => <PasswordForm onSuccess={succeed} />}
    </SettingsWindow>
  );
}
