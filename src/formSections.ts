/**
 * The sections of a shape's form: its properties split by the property group (`sh:group`)
 * each one names, the groups in order, the properties in form order inside each.
 *
 * - A shape that declares no groups is one section without a group: the form renders as a flat
 *   list, as it always has.
 * - Groups come in the same order as properties (see `formOrder.ts`): those inherited from an
 *   ancestor (marked `inheritedFrom`, as a catalog marks inherited property shapes) first, the
 *   root ancestor's first, each ancestor's by `sh:order`; then the shape's own by `sh:order`.
 * - A property that names no group, or a group the shape's groups do not list, goes in a leading
 *   section without a group (rendered first, without a heading).
 * - A group no shown property is in is left out.
 *
 * Whether a section shows a heading and a frame is the renderer's call: see `groupIsSection`.
 *
 * Pure and framework-free.
 */
import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import type {PropertyGroupData} from '@_linked/core/shapes/nodeShapeData';
import {formOrderBy, inheritanceOrder} from './formOrder.js';

/** A property group as a catalog may list it: the shape's own, or inherited from an ancestor. */
export type FormGroup = PropertyGroupData & {inheritedFrom?: {id?: unknown}};

/** One section of a form: the group (absent for ungrouped properties) and its items, in order. */
export interface FormSection<T> {
  group?: FormGroup;
  items: T[];
}

function groupInheritedFrom(group: FormGroup): string | undefined {
  const id = group.inheritedFrom?.id;
  return typeof id === 'string' && id ? id : undefined;
}

/** `groups` in form order: the inherited first (root ancestor's first), then the own, each by `sh:order`. */
export function formGroupOrder(groups: readonly FormGroup[]): FormGroup[] {
  return inheritanceOrder(groups, (group) => group, groupInheritedFrom);
}

/**
 * True when a group renders as a section, with a heading and a frame. A group marked
 * `displayHidden` is a group without a section: its fields render inline.
 */
export function groupIsSection(group: FormGroup | undefined): group is FormGroup {
  return !!group && group.displayHidden !== true;
}

/**
 * `items` (each carrying a property, `propertyOf(item)`) split into the form's sections, given
 * the groups the shape's form uses (`shape.groups`). See the module comment.
 */
export function formSectionsBy<T>(
  items: readonly T[],
  propertyOf: (item: T) => PropertyShapeWire,
  groups: readonly FormGroup[] | undefined,
): FormSection<T>[] {
  const ordered = formOrderBy(items, propertyOf);
  if (!groups || groups.length === 0) return ordered.length ? [{items: ordered}] : [];
  const byGroup = new Map<string, T[]>();
  const ungrouped: T[] = [];
  const known = new Set(groups.map((group) => group.id));
  for (const item of ordered) {
    const id = propertyOf(item).group?.id;
    if (typeof id !== 'string' || !known.has(id)) {
      ungrouped.push(item);
      continue;
    }
    let block = byGroup.get(id);
    if (!block) byGroup.set(id, (block = []));
    block.push(item);
  }
  const sections: FormSection<T>[] = ungrouped.length ? [{items: ungrouped}] : [];
  for (const group of formGroupOrder(groups)) {
    const block = byGroup.get(group.id);
    if (block?.length) sections.push({group, items: block});
  }
  return sections;
}

/** `properties` split into the form's sections (see `formSectionsBy`). */
export function formSections<T extends PropertyShapeWire>(
  properties: readonly T[],
  groups: readonly FormGroup[] | undefined,
): FormSection<T>[] {
  return formSectionsBy(properties, (property) => property, groups);
}
