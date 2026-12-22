'use client';

import { useState, useRef, useEffect } from 'react';
import { BlurFadeText } from '@/components/magicui';
import { useProfileEntrance } from './profile-entrance';
import { ProfileImageField } from '@/components/bento/editing';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import { getDomainUrl } from '@/lib/utils';
import {
  plainRich,
  renderRichInto,
  richHtmlFromPaste,
  serializeRich,
  truncateRich,
} from '@/lib/rich-text';
import { RichText } from '@/components/bento/rich-text';

const ABOUT_MAX = 280;

// Visible characters in the bio's editing surface, line breaks included.
const aboutLength = (el: HTMLElement) => plainRich(serializeRich(el)).length;

interface HeaderData {
  name?: string | null;
  headline?: string | null;
}

interface HeaderProps {
  header: HeaderData;
  picture?: string;
  isEditMode?: boolean;
  onChangeHeader?: (newHeader: HeaderData) => void;
  onImageChange?: () => Promise<unknown> | void;
  username?: string;
  viewMode?: 'desktop' | 'mobile';
  // An autosave is on its way.
  isSaving?: boolean;
}

// Header component displaying personal information and contact details
export function Header({
  header,
  picture,
  isEditMode = false,
  onChangeHeader,
  onImageChange,
  username,
  viewMode = 'desktop',
  isSaving = false,
}: HeaderProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingAbout, setIsEditingAbout] = useState(false);
  const [nameCharCount, setNameCharCount] = useState(0);
  const [aboutCharCount, setAboutCharCount] = useState(0);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const aboutRef = useRef<HTMLParagraphElement>(null);

  // The bio keeps **bold** and *italic*, so its surface is drawn from the
  // saved text rather than typed over by React. Not while it's being edited.
  useEffect(() => {
    if (aboutRef.current && !isEditingAbout) {
      renderRichInto(aboutRef.current, header.headline || '');
    }
  }, [header.headline, isEditingAbout, isEditMode]);

  const BLUR_FADE_DELAY = 0.04;
  const { column, avatar } = useProfileEntrance();

  const handleCopyLink = async () => {
    if (!username) return;
    try {
      await navigator.clipboard.writeText(getDomainUrl(username));
      // Trigger confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleNameBlur = () => {
    if (nameRef.current && onChangeHeader) {
      const newContent = nameRef.current.textContent || '';
      if (newContent !== (header.name || '')) {
        onChangeHeader({ ...header, name: newContent });
      }
    }
    setIsEditingName(false);
    setNameCharCount(0);
  };

  const handleAboutBlur = () => {
    if (aboutRef.current && onChangeHeader) {
      // Bold, italic and line breaks are kept as marks.
      const newContent = serializeRich(aboutRef.current);
      if (newContent !== (header.headline || '')) {
        onChangeHeader({ ...header, headline: newContent });
      }
    }
    setIsEditingAbout(false);
    setAboutCharCount(0);
  };

  const handleKeyDown = (field: 'name' | 'about', e: React.KeyboardEvent) => {
    // The bio takes line breaks: Enter starts a new line, and Cmd/Ctrl+Enter
    // or Esc finishes. The name stays on one line, so Enter finishes it.
    if (field === 'about' && e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      document.execCommand('insertLineBreak');
    } else if (
      e.key === 'Enter' &&
      (field === 'name' || e.metaKey || e.ctrlKey) &&
      !e.shiftKey
    ) {
      e.preventDefault();
      if (field === 'name') {
        nameRef.current?.blur();
      } else {
        aboutRef.current?.blur();
      }
    } else if (e.key === 'Escape') {
      if (field === 'name') {
        nameRef.current?.blur();
      } else {
        aboutRef.current?.blur();
      }
    }
  };

  const enableNameEditing = () => {
    if (isEditMode && !isEditingName) {
      setIsEditingName(true);
      setTimeout(() => {
        if (nameRef.current) {
          setNameCharCount(nameRef.current.textContent?.length || 0);
          nameRef.current.focus();
          const range = document.createRange();
          range.selectNodeContents(nameRef.current);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      }, 0);
    }
  };

  const enableAboutEditing = () => {
    if (isEditMode && !isEditingAbout) {
      setIsEditingAbout(true);
      setTimeout(() => {
        if (aboutRef.current) {
          setAboutCharCount(aboutLength(aboutRef.current));
          aboutRef.current.focus();
          const range = document.createRange();
          range.selectNodeContents(aboutRef.current);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      }, 0);
    }
  };

  return (
    <header
      ref={column}
      style={{ opacity: 0 }}
      className={`flex flex-col-reverse gap-2 ${viewMode === 'mobile' ? 'items-start px-4' : 'xl:items-start xl:px-4'}`}
    >
      <div className="flex-1 space-y-1.5">
        {/* Name Field */}
        {isEditMode && onChangeHeader ? (
          <div className="group relative">
            <h1
              ref={nameRef}
              contentEditable={true}
              suppressContentEditableWarning={true}
              className={
                viewMode === 'mobile'
                  ? 'p-2 text-[32px] font-bold tracking-tighter outline-none empty:before:text-black/30 empty:before:content-[attr(data-placeholder)]'
                  : 'p-2 text-[32px] font-bold tracking-tighter outline-none empty:before:text-black/30 empty:before:content-[attr(data-placeholder)] xl:text-5xl'
              }
              data-placeholder="Your name"
              onClick={enableNameEditing}
              onFocus={() => {
                setIsEditingName(true);
                setNameCharCount(nameRef.current?.textContent?.length || 0);
              }}
              onBlur={handleNameBlur}
              onKeyDown={(e) => handleKeyDown('name', e)}
              onInput={(e) => {
                const target = e.currentTarget;
                const currentLength = target.textContent?.length || 0;
                setNameCharCount(currentLength);
              }}
            >
              {header.name || ''}
            </h1>
          </div>
        ) : (
          <BlurFadeText
            delay={BLUR_FADE_DELAY}
            className={
              viewMode === 'mobile'
                ? 'p-2 text-[32px] font-bold tracking-tighter outline-none'
                : 'p-2 text-[32px] font-bold tracking-tighter outline-none xl:text-5xl'
            }
            yOffset={8}
            text={header.name || ''}
          />
        )}

        {/* Short About Field */}
        {isEditMode && onChangeHeader ? (
          <div className="group relative">
            <p
              ref={aboutRef}
              contentEditable={true}
              suppressContentEditableWarning={true}
              className={
                viewMode === 'mobile'
                  ? 'max-w-[600px] whitespace-pre-wrap p-2 text-base text-[#565656] outline-none empty:before:text-gray-300 empty:before:content-[attr(data-placeholder)]'
                  : 'max-w-[600px] whitespace-pre-wrap p-2 text-base text-[#565656] outline-none empty:before:text-gray-300 empty:before:content-[attr(data-placeholder)] xl:text-xl'
              }
              data-placeholder="Your bio..."
              onClick={enableAboutEditing}
              onFocus={() => {
                setIsEditingAbout(true);
                if (aboutRef.current) {
                  setAboutCharCount(aboutLength(aboutRef.current));
                }
              }}
              onBlur={handleAboutBlur}
              onKeyDown={(e) => handleKeyDown('about', e)}
              onInput={(e) => {
                const target = e.currentTarget;
                const source = serializeRich(target);
                if (plainRich(source).length > ABOUT_MAX) {
                  // Over the limit: keep the first 280 characters, formatting
                  // and all, and put the caret at the end.
                  renderRichInto(target, truncateRich(source, ABOUT_MAX));
                  const range = document.createRange();
                  const selection = window.getSelection();
                  range.selectNodeContents(target);
                  range.collapse(false);
                  selection?.removeAllRanges();
                  selection?.addRange(range);
                }
                setAboutCharCount(aboutLength(target));
              }}
              onPaste={(e) => {
                e.preventDefault();
                // Bold and italic survive a paste; links, colours and the
                // rest are dropped.
                const html = e.clipboardData.getData('text/html');
                const rich = html ? richHtmlFromPaste(html) : null;
                if (rich) {
                  document.execCommand('insertHTML', false, rich);
                } else {
                  document.execCommand(
                    'insertText',
                    false,
                    e.clipboardData.getData('text/plain')
                  );
                }
              }}
            />
            {aboutCharCount >= 225 && (
              <div
                className="mt-1 p-2 text-xs font-semibold transition-colors duration-200"
                style={{
                  color: `rgb(${Math.max(160, 191 - (aboutCharCount - 225) * 0.8)}, ${Math.max(160, 191 - (aboutCharCount - 225) * 0.8)}, ${Math.max(160, 191 - (aboutCharCount - 225) * 0.8)})`,
                }}
              >
                {aboutCharCount}/{ABOUT_MAX} characters
              </div>
            )}
          </div>
        ) : (
          <BlurFadeText
            className={
              viewMode === 'mobile'
                ? 'max-w-[600px] whitespace-pre-wrap p-2 text-base text-[#565656] outline-none'
                : 'max-w-[600px] whitespace-pre-wrap p-2 text-base text-[#565656] outline-none xl:text-xl'
            }
            delay={BLUR_FADE_DELAY}
            text={header.headline || ''}
          >
            <RichText text={header.headline || ''} />
          </BlurFadeText>
        )}
      </div>
      <div
        ref={avatar}
        // Full width on phones so Copy Link can sit at the right edge; the
        // avatar still turns about its own centre.
        className="w-full origin-[64px_50%] xl:w-fit xl:origin-center"
      >
        <ProfileImageField
          name={header.name || 'Your Name'}
          currentImage={picture}
          onImageChange={onImageChange}
          isPublicView={!isEditMode}
          showCopyButton={isEditMode && !!username}
          onCopyLink={handleCopyLink}
          isSaving={isSaving}
          viewMode={viewMode}
        />
      </div>
    </header>
  );
}
