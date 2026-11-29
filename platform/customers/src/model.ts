import {
  CountryCodeSchema,
  IdSchema,
  IsoDateTimeSchema,
  LocalDateSchema,
  nameSchema,
  syncFields,
} from '@onestrand/core';
import { defineTable } from '@onestrand/storage';
import { z } from 'zod';

/**
 * The customers of a business (P-22; suite ADR-0005, point 1; S-29, point 2), contract «alpha»
 * of order W1-00. Three tables, each row belonging to one business through `businessId`:
 *
 * - `customers`: a private person, a company, a property management or a public body, with
 *   address, language of its documents and one next step with a calendar day.
 * - `customer_contacts`: the people to talk to at a customer.
 * - `customer_notes`: what was said or done, with the moment it happened. A note is never
 *   changed: a correction is a new note (the history of a customer is evidence for the business).
 *
 * The history a person sees on a customer (created, note, offer, report, invoice, payment) is read
 * from the events, never written twice (S-29, point 2). Names of tables never change once an
 * edition has shipped them.
 */

/**
 * The kinds of customers: a private person, a company, a property management (it orders for the
 * owners of the buildings it manages), a public body (municipality, school, canton).
 */
export const CUSTOMER_KINDS = ['private', 'company', 'management', 'public'] as const;
export type CustomerKind = (typeof CUSTOMER_KINDS)[number];

/**
 * The language documents for a customer are written in (offer, invoice, report). Which of these
 * the suite fills with texts is open (S-07); the field is there from the first day so no row has
 * to change later.
 */
export const DOCUMENT_LANGUAGES = ['de', 'fr', 'it', 'en'] as const;
export type DocumentLanguage = (typeof DOCUMENT_LANGUAGES)[number];

/** How a note came about: written down, a call, a meeting, an e-mail, a visit on site. */
export const NOTE_KINDS = ['note', 'call', 'meeting', 'email', 'visit'] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

/** A postal address in Switzerland or abroad; every part is optional while it is being collected. */
export const PostalAddressSchema = z.object({
  street: nameSchema(120).optional(),
  postalCode: nameSchema(10).optional(),
  city: nameSchema(80).optional(),
  country: CountryCodeSchema.optional(),
});
export type PostalAddress = z.infer<typeof PostalAddressSchema>;

/** What happens next with a customer and on which calendar day (Europe/Zurich); shown in «Heute». */
export const NextStepSchema = z.object({
  title: nameSchema(200),
  due: LocalDateSchema,
});
export type NextStep = z.infer<typeof NextStepSchema>;

const PhoneSchema = nameSchema(40);
const EmailSchema = z.email().max(120);

/**
 * What a person enters for a customer: everything of the row but the fields the package keeps
 * (`id`, `businessId`, times, the next step and the archive mark).
 *
 * `name` is the name of the company or body, or the family name of a private person; `givenName`
 * is only for a private person. `reference` is the number of the customer the business uses
 * itself, typed by hand (numbers given by the app come with invoices in wave 2). `sector` is what
 * the customer does, in the words of the business.
 */
export const CustomerDraftSchema = z
  .object({
    kind: z.enum(CUSTOMER_KINDS),
    name: nameSchema(200),
    givenName: nameSchema(120).optional(),
    reference: nameSchema(40).optional(),
    sector: nameSchema(120).optional(),
    address: PostalAddressSchema.optional(),
    billingAddress: PostalAddressSchema.optional(),
    phone: PhoneSchema.optional(),
    email: EmailSchema.optional(),
    documentLanguage: z.enum(DOCUMENT_LANGUAGES),
  })
  .refine((draft) => draft.kind === 'private' || draft.givenName === undefined, {
    message: 'Only a private person has a given name',
    path: ['givenName'],
  });
export type CustomerDraft = z.infer<typeof CustomerDraftSchema>;

export const CustomerSchema = z.object({
  ...syncFields,
  kind: z.enum(CUSTOMER_KINDS),
  name: nameSchema(200),
  givenName: nameSchema(120).optional(),
  reference: nameSchema(40).optional(),
  sector: nameSchema(120).optional(),
  address: PostalAddressSchema.optional(),
  billingAddress: PostalAddressSchema.optional(),
  phone: PhoneSchema.optional(),
  email: EmailSchema.optional(),
  documentLanguage: z.enum(DOCUMENT_LANGUAGES),
  nextStep: NextStepSchema.optional(),
  /** Set when the business no longer works with the customer; the row and its history stay. */
  archivedAt: IsoDateTimeSchema.optional(),
});
export type Customer = z.infer<typeof CustomerSchema>;

/** A person to talk to at a customer. At most one contact of a customer is `primary`. */
export const ContactDraftSchema = z.object({
  givenName: nameSchema(120).optional(),
  familyName: nameSchema(120),
  /** The function of the person at the customer, in the words of the business. */
  position: nameSchema(120).optional(),
  phone: PhoneSchema.optional(),
  mobile: PhoneSchema.optional(),
  email: EmailSchema.optional(),
  primary: z.boolean(),
});
export type ContactDraft = z.infer<typeof ContactDraftSchema>;

export const ContactSchema = z.object({
  ...syncFields,
  customerId: IdSchema,
  givenName: nameSchema(120).optional(),
  familyName: nameSchema(120),
  position: nameSchema(120).optional(),
  phone: PhoneSchema.optional(),
  mobile: PhoneSchema.optional(),
  email: EmailSchema.optional(),
  primary: z.boolean(),
});
export type Contact = z.infer<typeof ContactSchema>;

export const NoteSchema = z.object({
  ...syncFields,
  customerId: IdSchema,
  kind: z.enum(NOTE_KINDS),
  /** The moment the call, meeting or visit happened (ISO-UTC), not the moment it was written. */
  at: IsoDateTimeSchema,
  text: nameSchema(4000),
  /** The person of the business who wrote the note. */
  authorId: IdSchema,
});
export type Note = z.infer<typeof NoteSchema>;

/**
 * Contact data of customers is `internal`: the people of the business see it, nothing goes to a
 * third party. Written by one device at a time; the office device is the writer once devices are
 * coupled (wave 3, ADR-0006).
 */
export const customersTable = defineTable({
  name: 'customers',
  schema: CustomerSchema,
  indexes: ['name'],
  sensitivity: 'internal',
  sync: 'single_writer',
});

export const contactsTable = defineTable({
  name: 'customer_contacts',
  schema: ContactSchema,
  indexes: ['customerId'],
  sensitivity: 'internal',
  sync: 'single_writer',
});

/** Notes are only appended: a note is never changed, a correction is a new note. */
export const notesTable = defineTable({
  name: 'customer_notes',
  schema: NoteSchema,
  indexes: ['customerId', 'at'],
  sensitivity: 'internal',
  sync: 'ledger',
  appendOnly: true,
});

export const customersTables = [customersTable, contactsTable, notesTable] as const;
