import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import {isRelation} from '@_linked/core/shapes/relationShape';

/**
 * The starting values of a new record's form: each property's `sh:defaultValue`, in the form a
 * field writes it, keyed by the property's label. A person can change or clear any of them.
 *
 * - A relation's default is a node: `{id}`, or a list of one when the property takes several.
 * - A literal default is used as it is.
 * - A property the shape hides (`displayHidden`) gets none: nobody would see what is saved.
 *
 * Pure and framework-free.
 */
export function formDefaults(properties: readonly PropertyShapeWire[]): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const property of properties) {
    const value = fieldDefault(property);
    if (value !== undefined) values[property.label] = value;
  }
  return values;
}

function fieldDefault(property: PropertyShapeWire): unknown {
  const value = property.defaultValue;
  if (value === undefined || value === null) return undefined;
  if ((property as {displayHidden?: boolean}).displayHidden === true) return undefined;
  if (isRelation(property)) {
    const id =
      typeof value === 'string'
        ? value
        : typeof value === 'object' && typeof (value as {id?: unknown}).id === 'string'
          ? (value as {id: string}).id
          : undefined;
    if (!id) return undefined;
    return property.maxCount === 1 ? {id} : [{id}];
  }
  return value;
}
