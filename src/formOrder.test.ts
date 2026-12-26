import {describe, expect, test} from '@jest/globals';
import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import {formOrder, formOrderBy} from './formOrder.js';

const p = (label: string, extra: Record<string, unknown> = {}) =>
  ({id: `https://example.org/shape/S/${label}`, label, path: {id: `https://example.org/v#${label}`}, ...extra}) as unknown as PropertyShapeWire;
const labels = (list: PropertyShapeWire[]) => list.map((x) => x.label);

describe('formOrder', () => {
  test('sorts by sh:order ascending', () => {
    expect(labels(formOrder([p('c', {order: 3}), p('a', {order: 1}), p('b', {order: 2})]))).toEqual(['a', 'b', 'c']);
  });

  test('puts unordered properties after ordered ones, in their incoming order', () => {
    expect(labels(formOrder([p('x'), p('b', {order: 2}), p('y'), p('a', {order: 1}), p('z')]))).toEqual(['a', 'b', 'x', 'y', 'z']);
  });

  test('is stable for ties and keeps a shape without order as it is', () => {
    expect(labels(formOrder([p('b', {order: 1}), p('a', {order: 1})]))).toEqual(['b', 'a']);
    expect(labels(formOrder([p('q'), p('p'), p('r')]))).toEqual(['q', 'p', 'r']);
  });

  test('takes decimal orders', () => {
    expect(labels(formOrder([p('b', {order: 1.5}), p('a', {order: 1}), p('c', {order: 2})]))).toEqual(['a', 'b', 'c']);
  });

  test('puts inherited properties first, the root ancestor first, each in its own order', () => {
    const parent = {id: 'https://example.org/shape/Parent'};
    const root = {id: 'https://example.org/shape/Root'};
    const list = [
      p('own2', {order: 2}),
      p('own1', {order: 1}),
      p('parent2', {order: 2, inheritedFrom: parent}),
      p('parent1', {order: 1, inheritedFrom: parent}),
      p('root', {inheritedFrom: root}),
    ];
    expect(labels(formOrder(list))).toEqual(['root', 'parent1', 'parent2', 'own1', 'own2']);
  });

  test('does not change its input', () => {
    const list = [p('b', {order: 2}), p('a', {order: 1})];
    formOrder(list);
    expect(labels(list)).toEqual(['b', 'a']);
  });
});

describe('formOrderBy', () => {
  test('orders items by the property each carries', () => {
    const items = [{key: 'c', property: p('c', {order: 3})}, {key: 'a', property: p('a', {order: 1})}];
    expect(formOrderBy(items, (item) => item.property).map((item) => item.key)).toEqual(['a', 'c']);
  });
});
