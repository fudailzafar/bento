'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useIsMobile } from '@/hooks';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/components/ui';
import { CheckmarkLargeIcon, LoaderIcon } from '@/components/icons';

// What every settings window is built from: a dialog on a computer, a drawer
// on a phone, with a form inside that gives way to a success message.

interface SettingsWindowProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  // The form. It calls `succeed` with the message to show in its place.
  children: (succeed: (message: ReactNode) => void) => ReactNode;
}

export function SettingsWindow({
  isOpen,
  onClose,
  title,
  description,
  children,
}: SettingsWindowProps) {
  const isMobile = useIsMobile();
  const [success, setSuccess] = useState<ReactNode>(null);

  // Opened again, it starts over.
  useEffect(() => {
    if (isOpen) setSuccess(null);
  }, [isOpen]);

  const onOpenChange = (open: boolean) => {
    if (!open) onClose();
  };

  if (!isMobile) {
    return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent
          className={success ? 'max-w-xs rounded-2xl p-6' : 'sm:max-w-[400px]'}
        >
          <DialogHeader className={success ? 'sr-only' : undefined}>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {success ?? children(setSuccess)}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={isOpen} onOpenChange={onOpenChange}>
      <DrawerContent
        showHandle={false}
        className={`rounded-t-[32px] p-3 ${success ? 'pb-7' : 'pb-72'}`}
      >
        <div className="mb-4 flex items-center justify-end">
          <DrawerClose asChild>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl bg-[#3dda69] p-6 text-lg font-bold text-white transition-all hover:bg-[#3dda69] active:scale-95"
            >
              Done
            </Button>
          </DrawerClose>
        </div>
        <div className={success ? 'sr-only' : undefined}>
          <DrawerTitle className="text-xl font-semibold">{title}</DrawerTitle>
          <DrawerDescription className="mb-4 mt-2">
            {description}
          </DrawerDescription>
        </div>
        {success ?? children(setSuccess)}
      </DrawerContent>
    </Drawer>
  );
}

export function SuccessMessage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col items-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full">
        <span className="rounded-full shadow-[0px_1px_2px_rgba(0,0,0,0.12)]">
          <CheckmarkLargeIcon />
        </span>
      </div>
      <h3 className="mb-4 text-center text-lg font-semibold">{title}</h3>
      {children}
    </div>
  );
}

export const FIELD =
  'h-12 w-full rounded-lg border-0 bg-[#F5F5F5] px-4 text-base outline-none placeholder:text-gray-400 focus-visible:ring-0 focus-visible:ring-offset-0';

export function SaveButton({
  isSaving,
  disabled,
  children,
}: {
  isSaving: boolean;
  disabled: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="submit"
      disabled={disabled || isSaving}
      className="w-full rounded-lg bg-design-primary py-4 hover:bg-design-primaryDark"
    >
      {isSaving ? <LoaderIcon /> : children}
    </Button>
  );
}
