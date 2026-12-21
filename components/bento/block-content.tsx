'use client';

import type { Block } from '@/lib';
import { ImageWidget } from './widgets/image-widget';
import { LinkWidget } from './widgets/link-widget';
import { MapWidget } from './widgets/map-widget';
import { SectionTitleWidget } from './widgets/section-title-widget';
import { TextWidget } from './widgets/text-widget';
import type { BlockEditing } from './widgets/types';

export type { BlockEditing };

// What is inside a tile, whatever kind of widget it is.
export function BlockContent({
  block,
  interactive = false,
  edit,
  scrollTitle = false,
}: {
  block: Block;
  interactive?: boolean;
  edit?: BlockEditing;
  // A section title stays on one line and scrolls when it is too long (the
  // phone layout, where it would otherwise wrap out of its 60px box).
  scrollTitle?: boolean;
}) {
  const live = edit && edit.inline !== false ? edit : undefined;
  const props = { block, interactive, edit, live };
  switch (block.type) {
    case 'LINK':
      return <LinkWidget {...props} />;
    case 'IMAGE':
      return <ImageWidget {...props} />;
    case 'TEXT':
      return <TextWidget {...props} />;
    case 'MAP':
      return <MapWidget {...props} />;
    case 'SECTION_TITLE':
      return <SectionTitleWidget {...props} scrollTitle={scrollTitle} />;
  }
}
