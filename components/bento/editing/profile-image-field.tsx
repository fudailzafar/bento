'use client';

import { Avatar, AvatarFallback, AvatarImage, Button } from '@/components/ui';
import { useState, useRef } from 'react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api-client';
import { CircleArrowUpIcon, LoaderIcon, TrashIcon } from '@/components/icons';

interface ProfileImageFieldProps {
  name: string;
  currentImage?: string;
  // Told once a new picture is stored or the old one removed.
  onImageChange?: () => Promise<unknown> | void;
  isPublicView?: boolean;
  showCopyButton?: boolean;
  onCopyLink?: () => void;
  isSaving?: boolean;
  viewMode?: 'desktop' | 'mobile';
}

export function ProfileImageField({
  name,
  currentImage,
  onImageChange,
  isPublicView = false,
  showCopyButton = false,
  onCopyLink,
  isSaving = false,
  viewMode = 'desktop',
}: ProfileImageFieldProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    // Profile pictures are uploaded as they are: no editing.
    await uploadAvatar(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Sends a change to the server, and shows the spinner until the new
  // picture is on screen.
  const change = async (request: () => Promise<unknown>) => {
    setIsUploading(true);
    try {
      await request();
      await onImageChange?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Something went wrong'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const uploadAvatar = (file: File) =>
    change(() => {
      const form = new FormData();
      form.append('file', file, file.name);
      return apiFetch(
        '/api/profile-image/upload',
        { method: 'POST', form },
        'Failed to upload image'
      );
    });

  const handleDelete = () =>
    change(() =>
      apiFetch(
        '/api/profile-image/delete',
        { method: 'DELETE' },
        'Failed to delete image'
      )
    );

  return (
    <>
      <div className="flex w-full justify-end">
        {showCopyButton && onCopyLink && (
          <Button
            onClick={onCopyLink}
            disabled={isSaving}
            className="flex h-[40px] w-[130px] items-center justify-center gap-2 rounded-lg bg-design-success font-semibold text-white shadow-[0px_2px_3px_rgba(0,0,0,0.06)] transition-all hover:bg-[#3dda69] active:scale-95 xl:hidden"
          >
            {isSaving ? (
              <>
                <LoaderIcon className="size-4" />
                <span>Saving...</span>
              </>
            ) : (
              'Copy Link'
            )}
          </Button>
        )}
      </div>
      <div
        className={`flex w-full flex-col items-start gap-3 ${viewMode === 'mobile' ? 'inline-block' : 'xl:inline-block'}`}
      >
        {/* Copy Link Button - Mobile Only - TOP RIGHT */}

        {/* Profile Image */}
        <div className="group relative inline-block">
          {/* Hidden File Input for Profile Picture */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/heic,image/gif,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          {currentImage ? (
            // Avatar with image
            <>
              <Avatar
                className={
                  viewMode === 'mobile'
                    ? 'size-32 border'
                    : 'size-32 border xl:size-48'
                }
              >
                <AvatarImage
                  src={currentImage}
                  alt={`${name}'s profile picture`}
                />
                <AvatarFallback>
                  {name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </AvatarFallback>
              </Avatar>

              {/* Action Buttons - Always visible on mobile, hover on desktop */}
              {!isUploading && !isPublicView && (
                <div
                  className={`absolute bottom-0 right-0 flex items-center justify-between px-3 transition-opacity ${viewMode === 'mobile' ? 'opacity-100' : 'xl:bottom-2 xl:left-0 xl:opacity-0 xl:group-hover:opacity-100'}`}
                >
                  {/* Upload - Desktop only */}
                  <button
                    onClick={handleUploadClick}
                    className={
                      viewMode === 'mobile'
                        ? 'hidden'
                        : 'hidden size-9 items-center justify-center rounded-full border border-neutral-300 bg-white shadow-lg backdrop-blur-sm transition-all hover:bg-white/90 xl:flex'
                    }
                  >
                    <CircleArrowUpIcon className="size-4 text-black" />
                  </button>

                  {/* Delete - Always visible on mobile, hover on desktop */}
                  <button
                    onClick={handleDelete}
                    className={`flex size-9 items-center justify-center rounded-full border border-neutral-300 bg-white shadow-lg backdrop-blur-sm transition-all hover:bg-white/90`}
                  >
                    <TrashIcon
                      className={
                        viewMode === 'mobile'
                          ? 'size-4 text-black'
                          : 'size-4 text-black xl:size-4'
                      }
                    />
                  </button>
                </div>
              )}
            </>
          ) : isPublicView ? (
            // Public view - Show placeholder
            <Avatar className="hidden size-32 border">
              <AvatarImage
                src="/user/placeholder.svg"
                alt={`${name}'s profile picture`}
              />
              <AvatarFallback>
                {name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </AvatarFallback>
            </Avatar>
          ) : (
            // Empty state - Upload Icon (Edit mode only)
            <button
              onClick={handleUploadClick}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-full border-2 border-dashed border-black/[0.08] bg-[#FAFAFA] transition-all duration-200 ease-in-out hover:bg-[#F6F6F6] active:scale-95 active:bg-[#F1F1F1] ${viewMode === 'mobile' ? 'size-28' : 'size-28 xl:size-48'}`}
            >
              <CircleArrowUpIcon className="mb-2 size-8 text-black/10" />
              <span
                className={
                  viewMode === 'mobile'
                    ? 'text-xs font-medium text-black/60'
                    : 'text-xs font-medium text-black/60 xl:text-sm xl:font-semibold'
                }
              >
                Add Avatar
              </span>
            </button>
          )}

          {/* Loader during Upload */}
          {isUploading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
              <LoaderIcon className="text-white" />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
