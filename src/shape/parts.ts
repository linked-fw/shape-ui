import type {NodeShapeWire, PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';

/**
 * Parts: the values of a `contains` property, which its owner owns (deleting the owner deletes
 * them). A form edits a part in place, in a form of the value's shape, and never links an existing
 * record into it.
 */

/** Whether a property's values are parts: it is `contains` and names its value shape. */
export function isPartsProperty(property: Pick<PropertyShapeWire, 'contains' | 'valueShape'>): boolean {
  return property.contains === true && !!property.valueShape?.id;
}

/** The value shape of a parts property, from the shapes a form knows; undefined when it is none of them. */
export function partShapeOf(
  property: Pick<PropertyShapeWire, 'contains' | 'valueShape'>,
  shapes: Record<string, NodeShapeWire> | undefined,
): NodeShapeWire | undefined {
  if (!isPartsProperty(property)) return undefined;
  return shapes?.[property.valueShape!.id];
}

/** The fields a part's form shows: the value shape's properties, except hidden ones and those that hold no value. */
export function partFieldsOf(shape: NodeShapeWire): PropertyShapeWire[] {
  return (shape.propertyShapes ?? []).filter(
    (p) => !!p.label && p.displayHidden !== true && p.maxCount !== 0,
  );
}

/**
 * Whether a part value holds its values, or only names an existing part: a record's read gives a
 * part as its `{id}` (with the `label` a read adds for display).
 */
export function isPartLoaded(part: Record<string, unknown>): boolean {
  if (typeof part.id !== 'string') return true;
  return Object.keys(part).some((key) => key !== 'id' && key !== 'label');
}

/** A part's values apart from its id: what an update of an existing part writes. */
export function partFields(part: Record<string, unknown>): Record<string, unknown> {
  const {id: _id, ...fields} = part;
  return fields;
}
