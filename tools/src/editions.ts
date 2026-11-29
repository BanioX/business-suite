// The editions of the repository (suite ADR-0004, 2; order W0-03, step 7): every directory
// `editions/<id>` with an `edition.ts` is an edition. That file exports its manifest, made by
// `defineEdition`, and the name of the envelope around a password-protected backup
// (`envelopeFormat`). The guards read both from here, so a new edition is read the moment its
// directory is there, without a line in a guard.
//
// Reading an edition means running its code: the guards do it (Vitest runs the TypeScript as it
// is), the plain Node scripts of the tools do not.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { EditionShape } from './names.ts';

/** Where the editions live, from the root of the repository. */
export const EDITIONS_DIR = 'editions';

/** An edition as the tools read it. */
export interface LoadedEdition {
  /** The id of the edition: the name of its directory. */
  readonly id: string;
  /** Its file, relative to the root: `editions/<id>/edition.ts`. */
  readonly entry: string;
  readonly edition: EditionShape;
  readonly envelopeFormat: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The editions of the repository, by id: every `editions/<id>` with an `edition.ts`. */
export function editionIds(root: string): string[] {
  const base = join(root, EDITIONS_DIR);
  if (!existsSync(base)) {
    return [];
  }
  return readdirSync(base, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .filter((id) => existsSync(join(base, id, 'edition.ts')))
    .sort();
}

/**
 * The manifest and the envelope name an `edition.ts` exports. Throws when there is not exactly
 * one manifest with the id of the directory or no envelope name in the form `<id>-encrypted`, so
 * a guard never reads nothing.
 */
export function editionOf(exports: unknown, id: string, entry: string): LoadedEdition {
  const found = isRecord(exports)
    ? Object.values(exports).filter(
        (value) => isRecord(value) && value.kind === 'edition' && value.id === id,
      )
    : [];
  const [edition, ...more] = found;
  if (edition === undefined || more.length > 0) {
    throw new Error(
      `${entry} must export exactly one manifest made by defineEdition with the id "${id}", found ${String(found.length)}`,
    );
  }
  const envelope = isRecord(exports) ? exports.envelopeFormat : undefined;
  if (typeof envelope !== 'string' || envelope !== `${id}-encrypted`) {
    throw new Error(`${entry} must export envelopeFormat = "${id}-encrypted"`);
  }
  return { id, entry, edition: edition as unknown as EditionShape, envelopeFormat: envelope };
}

/** Loads every edition of the repository, by running its `edition.ts`. */
export async function loadEditions(root: string): Promise<LoadedEdition[]> {
  const loaded: LoadedEdition[] = [];
  for (const id of editionIds(root)) {
    const entry = `${EDITIONS_DIR}/${id}/edition.ts`;
    const exports: unknown = await import(pathToFileURL(join(root, entry)).href);
    loaded.push(editionOf(exports, id, entry));
  }
  return loaded;
}
