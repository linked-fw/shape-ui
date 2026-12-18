/**
 * The form order: the order in which a shape's properties are rendered as fields, rows and
 * columns.
 *
 * `sh:order` decides, ascending. A property without one comes after those with one, and
 * properties that tie (or declare nothing) keep the order they arrived in: the sort is stable,
 * so a shape that declares no order renders exactly as its catalog lists it.
 *
 * Inherited properties (marked `inheritedFrom`, see `shape/inheritance.ts`) come first, each
 * ancestor's in its own order, then the shape's own. A catalog lists a shape's own properties,
 * then its parent's, then its grandparent's; so ancestors are taken in the reverse of the order
 * they first appear in, which puts the root of the chain first.
 *
 * Pure and framework-free.
 */
import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import {inheritedFromId} from './shape/inheritance.js';

/** Something with an optional `sh:order`: a property shape, or a property group. */
interface Ordered {
  order?: number;
}

function orderOf(item: Ordered): number | undefined {
  const order = item.order;
  return typeof order === 'number' && Number.isFinite(order) ? order : undefined;
}

/** Stable: ordered ascending, then the unordered in their incoming order. */
function sortBlock<T>(items: T[], orderedOf: (item: T) => Ordered): T[] {
  return items
    .map((item, index) => ({item, index, order: orderOf(orderedOf(item))}))
    .sort((a, b) => {
      if (a.order !== undefined && b.order !== undefined && a.order !== b.order) return a.order - b.order;
      if (a.order !== undefined && b.order === undefined) return -1;
      if (a.order === undefined && b.order !== undefined) return 1;
      return a.index - b.index;
    })
    .map(({item}) => item);
}

/**
 * `items` in form order, where each item's property is `propertyOf(item)`. For a list of
 * things that carry a property (a column, a field with its node). Returns a new array.
 */
export function formOrderBy<T>(
  items: readonly T[],
  propertyOf: (item: T) => PropertyShapeWire,
): T[] {
  return inheritanceOrder(items, propertyOf, (item) => inheritedFromId(propertyOf(item)));
}

/**
 * `items` with the inherited first, the root ancestor's block first, then the own; each block
 * by `sh:order` (see the module comment). Shared by properties and property groups.
 */
export function inheritanceOrder<T>(
  items: readonly T[],
  orderedOf: (item: T) => Ordered,
  inheritedOf: (item: T) => string | undefined,
): T[] {
  const own: T[] = [];
  const inherited = new Map<string, T[]>();
  for (const item of items) {
    const from = inheritedOf(item);
    if (!from) {
      own.push(item);
      continue;
    }
    let block = inherited.get(from);
    if (!block) inherited.set(from, (block = []));
    block.push(item);
  }
  const ancestors = [...inherited.keys()].reverse();
  return [
    ...ancestors.flatMap((id) => sortBlock(inherited.get(id)!, orderedOf)),
    ...sortBlock(own, orderedOf),
  ];
}

/** `properties` in form order (see the module comment). Returns a new array. */
export function formOrder<T extends PropertyShapeWire>(properties: readonly T[]): T[] {
  return formOrderBy(properties, (property) => property);
}
