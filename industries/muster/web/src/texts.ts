import { useAppData } from '@onestrand/shell';
import { musterMessages, type MusterMessages } from '../messages';

/** The texts of the screens of `muster`, from the catalogue of the edition (so a language lays over them). */
export function useTexts(): MusterMessages['screens'] {
  const { catalogue } = useAppData();
  const own = catalogue.screens;
  return typeof own === 'object' ? (own as MusterMessages['screens']) : musterMessages.screens;
}
