/**
 * Fields a host renders itself inside a shape's form (a field the generic editors cannot
 * edit, such as one whose path has several steps), placed among the form's own fields by
 * their property's form order.
 */
import type {ReactNode} from 'react';
import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import {formOrderBy} from '../formOrder.js';

/** One host-rendered field: the property it stands for, and what to render in its place. */
export interface HostField {
  property: PropertyShapeWire;
  node: ReactNode;
}

/** A row of the form: one of its own fields, or a host's. */
export type FormEntry =
  | {kind: 'own'; property: PropertyShapeWire}
  | {kind: 'host'; property: PropertyShapeWire; node: ReactNode};

/**
 * The form's own fields and the host's, in form order. Where nothing orders them apart, the
 * host's come first, in the order given, then the form's own.
 */
export function formEntries(
  own: readonly PropertyShapeWire[],
  host: readonly HostField[] = [],
): FormEntry[] {
  const entries: FormEntry[] = [
    ...host.map((field): FormEntry => ({kind: 'host', property: field.property, node: field.node})),
    ...own.map((property): FormEntry => ({kind: 'own', property})),
  ];
  return formOrderBy(entries, (entry) => entry.property);
}
