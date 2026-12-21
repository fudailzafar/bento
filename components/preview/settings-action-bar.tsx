'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useIsMobile, usePageActions } from '@/hooks';
import { SettingsIcon } from '@/components/icons';
import { apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Separator,
} from '@/components/ui';
import EmailEditorView from './email-editor-view';
import PasswordEditorView from './password-editor-view';
import UsernameEditorView from './username-editor-view';

type Editor = 'username' | 'email' | 'password';

interface AuthInfo {
  email: string;
  provider: 'google' | 'credentials';
}

// One line of the menu. Without `onClick` it only tells.
function MenuItem({
  label,
  value,
  large,
  onClick,
}: {
  label: string;
  value: string;
  large: boolean;
  onClick?: () => void;
}) {
  const text = large ? 'text-sm' : 'text-xs';
  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      className={cn(
        'block w-full p-3 text-left',
        onClick &&
          (large
            ? 'rounded-lg transition-colors hover:bg-slate-50'
            : 'hover:rounded-xl hover:bg-slate-100')
      )}
    >
      <div
        className={cn(
          text,
          'font-normal',
          onClick ? 'text-design-black' : 'text-design-gray'
        )}
      >
        {label}
      </div>
      <div className={cn(text, 'text-gray-500')}>{value}</div>
    </button>
  );
}

export function SettingsActionBar() {
  const isMobile = useIsMobile();
  const router = useRouter();
  const { usernameQuery } = usePageActions();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [editor, setEditor] = useState<Editor>();
  const { data: authInfo } = useQuery({
    queryKey: ['authInfo'],
    staleTime: Infinity,
    queryFn: () => apiFetch<AuthInfo>('/api/user/auth-info'),
  });

  const username = usernameQuery.data?.username || '';
  const hasPassword = authInfo?.provider === 'credentials';
  const open = (next: Editor) => () => {
    setEditor(next);
    setIsMenuOpen(false);
  };
  const close = () => setEditor(undefined);

  const handleLogout = async () => {
    const { signOut } = await import('@/lib/auth-client');
    await signOut();
    if (username) router.push(`/${username}`);
    else window.location.href = '/';
  };

  const items = (
    <>
      <MenuItem
        label="Change Username"
        value={`/${username || 'username'}`}
        large={isMobile}
        onClick={open('username')}
      />
      <MenuItem
        label="Change Email"
        value={hasPassword ? authInfo.email : 'Signed in with Google'}
        large={isMobile}
        onClick={hasPassword ? open('email') : undefined}
      />
      <MenuItem
        label="Change Password"
        value={hasPassword ? '••••••••' : 'Signed in with Google'}
        large={isMobile}
        onClick={hasPassword ? open('password') : undefined}
      />
    </>
  );

  const trigger = (
    <Button
      variant="ghost"
      aria-label="Settings"
      className={cn(
        'group relative h-8 w-8 rounded-full transition-all active:!scale-95',
        isMenuOpen
          ? 'bg-slate-100 text-black'
          : 'text-design-gray hover:bg-slate-100 hover:text-design-gray'
      )}
    >
      <SettingsIcon />
      <div className="pointer-events-none absolute bottom-full left-1/2 z-[100] mb-3 hidden -translate-x-1/2 transform whitespace-nowrap rounded-md border border-slate-100 bg-white px-2.5 py-1.5 text-xs font-normal text-design-resume opacity-0 shadow-md transition-opacity delay-500 duration-200 group-hover:opacity-100 xl:block">
        Settings
      </div>
    </Button>
  );

  return (
    <div className="relative">
      {isMobile ? (
        <Drawer open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <DrawerTrigger asChild>{trigger}</DrawerTrigger>
          <DrawerContent
            showHandle={false}
            className="rounded-t-[32px] px-3 pb-20"
          >
            <DrawerHeader>
              <DrawerTitle className="text-right">
                <span className="sr-only">Settings</span>
                <DrawerClose asChild>
                  <Button className="rounded-xl bg-[#3dda69] p-6 text-lg font-bold text-white transition-all hover:bg-[#3dda69] active:scale-95">
                    Done
                  </Button>
                </DrawerClose>
              </DrawerTitle>
            </DrawerHeader>
            <div className="mt-10 flex flex-col space-y-1">{items}</div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-32 w-full rounded-lg p-3 text-center text-sm font-normal text-red-500"
            >
              Log Out
            </button>
          </DrawerContent>
        </Drawer>
      ) : (
        <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-56 rounded-2xl"
            align="start"
            side="top"
            sideOffset={8}
            alignOffset={-8}
            forceMount
          >
            <DropdownMenuLabel className="font-normal">
              {items}
              <Separator className="my-3" />
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full p-3 text-left text-xs font-normal text-red-500 hover:rounded-xl hover:bg-slate-100"
              >
                Log Out
              </button>
            </DropdownMenuLabel>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <UsernameEditorView
        initialUsername={username}
        isOpen={editor === 'username'}
        onClose={close}
      />
      <EmailEditorView
        initialEmail={authInfo?.email || ''}
        isOpen={editor === 'email'}
        onClose={close}
      />
      <PasswordEditorView isOpen={editor === 'password'} onClose={close} />
    </div>
  );
}
