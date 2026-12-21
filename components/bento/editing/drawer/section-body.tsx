'use client';

import { dataOf, type Block } from '@/lib';
import type { BlockEditing } from '../../widgets/types';
import { Label, TextField } from './fields';

export function SectionBody({
  block,
  edit,
}: {
  block: Block;
  edit: BlockEditing;
}) {
  const title = dataOf<'SECTION_TITLE'>(block).title ?? '';
  return (
    <>
      <Label>Title</Label>
      <TextField
        autoFocus
        value={title}
        placeholder="Add a title..."
        onChange={(value) => edit.onPatch({ title: value })}
      />
    </>
  );
}
