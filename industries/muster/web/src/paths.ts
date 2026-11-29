/** The addresses of `muster`: every one begins with the id of the industry. */
export const LIST_PATH = '/muster/eintraege';
export const NEW_PATH = '/muster/eintraege/neu';
export const entryPath = (id: string): string => `${LIST_PATH}/${id}`;
