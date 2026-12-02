import { useAppData } from '@onestrand/shell';
import { customersMessages, type CustomersMessages } from './messages';

/** The texts of the screens, from the catalogue of the edition (so a language lays over them). */
export function useTexts(): CustomersMessages['screens'] {
  const { catalogue } = useAppData();
  const screens = catalogue.screens;
  if (typeof screens === 'object' && 'customers.list' in screens) {
    return screens as unknown as CustomersMessages['screens'];
  }
  return customersMessages.screens;
}

export const LIST_PATH = '/kundschaft';
export const NEW_PATH = '/kundschaft/neu';
export const customerPath = (id: string): string => `/kundschaft/${id}`;
export const editPath = (id: string): string => `/kundschaft/${id}/bearbeiten`;

/** The name a person reads: «Vorname Nachname» for a private person, else the name. */
export function displayName(customer: { name: string; givenName?: string | undefined }): string {
  return customer.givenName === undefined
    ? customer.name
    : `${customer.givenName} ${customer.name}`;
}
