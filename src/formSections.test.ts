import {describe, expect, test} from '@jest/globals';
import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import {type FormGroup, formGroupOrder, formSections, groupIsSection} from './formSections.js';

const S = 'https://example.org/shape/S';
const g = (key: string, order: number, extra: Partial<FormGroup> = {}): FormGroup => ({id: `${S}/group/${key}`, label: key, order, ...extra});
const p = (label: string, extra: Record<string, unknown> = {}) =>
  ({id: `${S}/${label}`, label, path: {id: `https://example.org/v#${label}`}, ...extra}) as unknown as PropertyShapeWire;
const inGroup = (key: string, order: number, extra: Record<string, unknown> = {}) => ({group: {id: `${S}/group/${key}`}, order, ...extra});
const view = (sections: ReturnType<typeof formSections>) =>
  sections.map((s) => `${s.group?.label ?? '-'}: ${s.items.map((x) => x.label).join(' ')}`);

describe('formSections', () => {
  test('a shape without groups is one section without a group, in sh:order', () => {
    expect(view(formSections([p('b', {order: 2}), p('a', {order: 1})], undefined))).toEqual(['-: a b']);
    expect(view(formSections([p('b', {order: 2}), p('a', {order: 1})], []))).toEqual(['-: a b']);
    expect(formSections([], undefined)).toEqual([]);
  });

  test('groups in their order, properties in sh:order inside each', () => {
    const groups = [g('details', 2), g('basics', 1)];
    const props = [p('d2', inGroup('details', 4)), p('b2', inGroup('basics', 2)), p('d1', inGroup('details', 2.5)), p('b1', inGroup('basics', 1))];
    expect(view(formSections(props, groups))).toEqual(['basics: b1 b2', 'details: d1 d2']);
  });

  test('ungrouped properties (and a group the shape does not list) come first, without a group', () => {
    const props = [p('d', inGroup('details', 3)), p('loose', {order: 9}), p('stray', inGroup('unknown', 1))];
    expect(view(formSections(props, [g('details', 1)]))).toEqual(['-: stray loose', 'details: d']);
  });

  test('a group without shown properties is left out', () => {
    expect(view(formSections([p('a', inGroup('one', 1))], [g('one', 1), g('two', 2)]))).toEqual(['one: a']);
  });

  test('inherited groups first, the root ancestor first, each by sh:order', () => {
    const parent = {id: 'https://example.org/shape/Parent'};
    const root = {id: 'https://example.org/shape/Root'};
    // As a catalog lists them: the shape's own, then its parent's, then its grandparent's.
    const groups = [g('own', 1), g('parentB', 2, {inheritedFrom: parent}), g('parentA', 1, {inheritedFrom: parent}), g('root', 5, {inheritedFrom: root})];
    expect(formGroupOrder(groups).map((x) => x.label)).toEqual(['root', 'parentA', 'parentB', 'own']);
    const props = [
      p('o', inGroup('own', 1)),
      p('pa', {...inGroup('parentA', 1), inheritedFrom: parent}),
      p('pb', {...inGroup('parentB', 2), inheritedFrom: parent}),
      p('r', {...inGroup('root', 1), inheritedFrom: root}),
    ];
    expect(view(formSections(props, groups))).toEqual(['root: r', 'parentA: pa', 'parentB: pb', 'own: o']);
  });

  test('a displayHidden group is a group without a section', () => {
    expect(groupIsSection(g('a', 1))).toBe(true);
    expect(groupIsSection(g('a', 1, {displayHidden: true}))).toBe(false);
    expect(groupIsSection(undefined)).toBe(false);
  });
});
