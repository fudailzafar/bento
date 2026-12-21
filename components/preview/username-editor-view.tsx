'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { usePageActions } from '@/hooks';
import { useDebounce } from '@/hooks/use-debounce';
import { getDomainUrl, MAX_USERNAME_LENGTH } from '@/lib';
import { DISPLAY_HOST } from '@/lib/site';
import { ConfettiButton } from '@/components/ui';
import { CheckmarkSmallIcon, CrossIcon, LoaderIcon } from '@/components/icons';
import { SaveButton, SettingsWindow, SuccessMessage } from './settings-window';

const PREFIX = `${DISPLAY_HOST}/`;

function NewUsernameMessage({ username }: { username: string }) {
  return (
    <SuccessMessage title="Your new username is">
      <div className="mb-4 mt-4 w-full select-all rounded-xl bg-[#f7f7f7] px-4 py-3 text-center text-sm font-normal text-gray-700">
        <span className="text-design-resume">{PREFIX}</span>
        <span className="text-black">{username}</span>
      </div>
      <div
        className="w-full"
        // The prefix is only for show; copy the address that opens the page.
        onClick={() => navigator.clipboard.writeText(getDomainUrl(username))}
      >
        <ConfettiButton className="flex w-full items-center justify-center gap-2 rounded-xl bg-design-success py-3 text-sm font-bold text-white transition-transform hover:bg-green-600 active:scale-95">
          Copy my Link
        </ConfettiButton>
      </div>
      <div className="mt-3 text-center text-xs font-normal text-design-resume">
        The link is ready for your bio!
      </div>
    </SuccessMessage>
  );
}

function UsernameForm({
  initialUsername,
  onSuccess,
}: {
  initialUsername: string;
  onSuccess: (message: ReactNode) => void;
}) {
  const [username, setUsername] = useState('');
  const settled = useDebounce(username, 500);
  const { updateUsernameMutation, checkUsernameMutation } = usePageActions();
  const { mutate: check, reset } = checkUsernameMutation;

  useEffect(() => {
    if (settled && settled !== initialUsername) check(settled);
  }, [settled, initialUsername, check]);

  const isNew = !!username && username !== initialUsername;
  // An answer only counts for the name it was asked about.
  const answer =
    checkUsernameMutation.variables === username
      ? checkUsernameMutation.data
      : undefined;
  const isChecking = isNew && !answer && !checkUsernameMutation.isError;
  const isFree = isNew && !!answer?.available;

  const save = async () => {
    try {
      await updateUsernameMutation.mutateAsync(username);
      onSuccess(<NewUsernameMessage username={username} />);
    } catch {
      toast.error('Failed to update username');
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (isFree && !updateUsernameMutation.isPending) save();
      }}
    >
      <div className="flex w-full items-center overflow-hidden rounded-xl border-[0.5px] border-[#f7f7f7] bg-[#f7f7f7]">
        <span className="select-none pl-3 pr-0.5 text-sm text-design-resume">
          {PREFIX}
        </span>
        <input
          id="new-username"
          aria-label="New username"
          type="text"
          value={username}
          onChange={(e) =>
            setUsername(
              e.target.value
                .replace(/[^a-zA-Z0-9-]/g, '')
                .slice(0, MAX_USERNAME_LENGTH)
            )
          }
          maxLength={MAX_USERNAME_LENGTH}
          className="min-w-0 flex-1 border-none bg-transparent py-3 pr-3 text-sm font-normal text-black outline-none focus:ring-0"
        />
        <div className="pr-3">
          {isChecking ? (
            <LoaderIcon />
          ) : isFree ? (
            <CheckmarkSmallIcon />
          ) : isNew ? (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => {
                setUsername('');
                reset();
              }}
            >
              <CrossIcon />
            </button>
          ) : null}
        </div>
      </div>

      {isNew && answer?.available === false ? (
        <p className="w-full py-1 text-start text-xs font-normal text-[#FF2222]">
          This username seems to be taken.
          <br />
          Maybe you have some other ideas?
        </p>
      ) : (
        <SaveButton
          isSaving={updateUsernameMutation.isPending}
          disabled={!isFree}
        >
          Update My Username
        </SaveButton>
      )}
    </form>
  );
}

export default function UsernameEditorView({
  initialUsername,
  isOpen,
  onClose,
}: {
  initialUsername: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <SettingsWindow
      isOpen={isOpen}
      onClose={onClose}
      title="Change Username"
      description="Choose a new username for your Bento."
    >
      {(succeed) => (
        <UsernameForm initialUsername={initialUsername} onSuccess={succeed} />
      )}
    </SettingsWindow>
  );
}
