import {describe, expect, test} from '@jest/globals';
import {renderToStaticMarkup} from 'react-dom/server';
import type {NodeShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import AddInstanceForms from './AddInstanceForms.js';

/**
 * The add form starts from the shape's defaults, and a deactivated property is a free field of
 * its kind that keeps its place and is not marked required.
 */

const base = 'https://example.org/defaults-test/';
const S = `${base}shape/Thing`;
const xsdString = {id: 'http://www.w3.org/2001/XMLSchema#string'};
const literal = {id: 'http://www.w3.org/ns/shacl#Literal'};
const field = (label: string, order: number, extra: Record<string, unknown> = {}) => ({
  id: `${S}/${label}`,
  label,
  path: {id: `${base}vocab#${label}`},
  nodeKind: literal,
  datatype: xsdString,
  maxCount: 1,
  order,
  ...extra,
});

const thing = {
  id: S,
  label: 'Thing',
  targetClass: {id: `${base}vocab#Thing`},
  propertyShapes: [
    field('name', 1, {minCount: 1}),
    field('status', 2, {minCount: 1, in: ['open', 'closed'], deactivated: true}),
    field('colour', 3, {in: ['red', 'blue'], defaultValue: 'blue'}),
    field('note', 4, {defaultValue: 'none yet'}),
    field('extra', 5),
  ],
} as unknown as NodeShapeWire;

const labels = (html: string) =>
  [...html.matchAll(/<div class="label"><label>([^<]*)(<sup>)?/g)].map(
    (m) => `${m[1].trim()}${m[2] ? ' *' : ''}`,
  );

describe('the add form', () => {
  const html = renderToStaticMarkup(
    <AddInstanceForms shapeId={thing.id} shape={thing} onComplete={() => {}} />,
  );

  test('shows the fields in form order; the deactivated one is in place and not required', () => {
    expect(labels(html)).toEqual(['Name *', 'Status', 'Colour', 'Note']);
  });

  test('a deactivated property with sh:in is a free field, an active one a choice', () => {
    expect(html).not.toContain('value="open"');
    expect(html).toContain('<option value="blue" selected="">');
  });

  test('a default fills the field', () => {
    expect(html).toContain('value="none yet"');
  });

  test('what a draft holds wins over a default', () => {
    const draft = renderToStaticMarkup(
      <AddInstanceForms shapeId={thing.id} shape={thing} onComplete={() => {}} initialData={{note: 'mine'}} />,
    );
    expect(draft).toContain('value="mine"');
    expect(draft).not.toContain('value="none yet"');
  });
});
