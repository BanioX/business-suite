import { IdSchema, nameSchema, syncFields } from '@onestrand/core';
import {
  CommandError,
  command,
  commandBase,
  createCommandKit,
  query,
  queryBase,
  type ContractFragment,
  type UseCasesOf,
} from '@onestrand/contract';
import { createTableRegistry, defineTable } from '@onestrand/storage';
import { createTestContext } from '@onestrand/testing';
import { z } from 'zod';

/** A small contract in the shape of an industry: two segments and three, a command and a query. */
const NoteSchema = z.object({ ...syncFields, text: nameSchema(500) });

export const notesTable = defineTable({
  name: 'notes',
  schema: NoteSchema,
  indexes: ['updatedAt'],
  sensitivity: 'internal',
  sync: 'single_writer',
});

export const notesContract = {
  'notes.add': command({
    name: 'notes.add',
    summary: 'Adds a note to the business.',
    access: { feature: 'notes', level: 'operate' },
    input: z.object({ ...commandBase, text: nameSchema(500) }),
    output: z.object({ note: NoteSchema }),
  }),
  'notes.get': query({
    name: 'notes.get',
    summary: 'Reads one note of the business.',
    access: { feature: 'notes', level: 'view' },
    input: z.object({ ...queryBase, noteId: IdSchema }),
    output: z.object({ note: NoteSchema }),
  }),
  'notes.pins.add': command({
    name: 'notes.pins.add',
    summary: 'Pins a note.',
    access: { feature: 'notes', level: 'operate' },
    input: z.object({ ...commandBase, noteId: IdSchema }),
    output: z.object({}),
  }),
} as const satisfies ContractFragment;

export async function setup() {
  const t = await createTestContext({ registry: createTableRegistry([notesTable]) });
  const { emit, runCommand, stamps } = createCommandKit(t.ctx);
  const notes = t.storage.table(notesTable);
  const useCases: UseCasesOf<typeof notesContract> = {
    'notes.add': async (raw) => {
      const operation = notesContract['notes.add'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const note = {
          id: t.ctx.ids.next(),
          businessId: input.businessId,
          text: input.text,
          ...stamps(),
        };
        await notes.add(note);
        await emit(input.businessId, 'note.added', { noteId: note.id });
        return { note };
      });
    },
    'notes.get': async (raw) => {
      const input = notesContract['notes.get'].input.parse(raw);
      const note = await notes.get(input.noteId);
      if (note?.businessId !== input.businessId) {
        throw new CommandError('not_found', `Note ${input.noteId} not found`);
      }
      return { note };
    },
    'notes.pins.add': async (raw) => {
      const operation = notesContract['notes.pins.add'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        await emit(input.businessId, 'note.pinned', { noteId: input.noteId });
        return {};
      });
    },
  };
  return { t, useCases, notes };
}
