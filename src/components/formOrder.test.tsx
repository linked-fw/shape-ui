import {describe, expect, test} from '@jest/globals';
import {renderToStaticMarkup} from 'react-dom/server';
import type {NodeShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import AddInstanceForms from './AddInstanceForms.js';
import EditInstanceForms from './EditInstanceForms.js';
import {InstanceView} from './InstanceView.js';
import {formEntries} from './hostFields.js';

/**
 * The CMS forms and the record view render fields by `sh:order` and never render a property
 * the shape hides (`displayHidden`), not even as an optional extra.
 */

const base = 'https://example.org/order-test/';
const xsdString = {id: 'http://www.w3.org/2001/XMLSchema#string'};
const literal = {id: 'http://www.w3.org/ns/shacl#Literal'};
const field = (label: string, order: number | undefined, extra: Record<string, unknown> = {}) => ({
  id: `${base}shape/Thing/${label}`,
  label,
  path: {id: `${base}vocab#${label}`},
  nodeKind: literal,
  datatype: xsdString,
  minCount: 1,
  maxCount: 1,
  ...(order !== undefined ? {order} : {}),
  ...extra,
});

const thing = {
  id: `${base}shape/Thing`,
  label: 'Thing',
  targetClass: {id: `${base}vocab#Thing`},
  propertyShapes: [
    field('gamma', 3),
    field('alpha', 1),
    field('secret', 0, {displayHidden: true}),
    field('beta', 2),
    // Optional and hidden: it must not reach the "add optional field" picker either.
    field('note', 4, {displayHidden: true, minCount: 0}),
  ],
} as unknown as NodeShapeWire;

/** The text of each field row's label column, in order. */
function labels(html: string): string[] {
  return [...html.matchAll(/<div class="label">([\s\S]*?)<\/div>/g)].map((m) =>
    m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  );
}

describe('the CMS forms follow sh:order and drop hidden properties', () => {
  test('AddInstanceForms', () => {
    const html = renderToStaticMarkup(
      <AddInstanceForms shapeId={thing.id} shape={thing} onComplete={() => {}} />,
    );
    expect(labels(html)).toEqual(['Alpha *', 'Beta *', 'Gamma *']);
    expect(html).not.toContain('Secret');
    expect(html).not.toContain('Note');
  });

  test('EditInstanceForms', () => {
    const html = renderToStaticMarkup(
      <EditInstanceForms
        shape={thing}
        of={{id: `${base}data/1`, alpha: 'a', beta: 'b', gamma: 'c', secret: 's', note: 'n'}}
      />,
    );
    expect(labels(html)).toEqual(['Alpha *', 'Beta *', 'Gamma *']);
    expect(html).not.toContain('Secret');
    expect(html).not.toContain('Note');
  });

  test('a host field takes its property’s place', () => {
    const hostProperty = field('path', 2.5) as unknown as NodeShapeWire['propertyShapes'][number];
    const html = renderToStaticMarkup(
      <AddInstanceForms
        shapeId={thing.id}
        shape={thing}
        onComplete={() => {}}
        hostFields={[{property: hostProperty, node: <div className="label">Host path</div>}]}
      />,
    );
    expect(labels(html)).toEqual(['Alpha *', 'Beta *', 'Host path', 'Gamma *']);
  });

  test('without orders, host fields come first', () => {
    const entries = formEntries(
      [field('a', undefined), field('b', undefined)] as never,
      [{property: field('h', undefined) as never, node: null}],
    );
    expect(entries.map((e) => `${e.kind}:${e.property.label}`)).toEqual(['host:h', 'own:a', 'own:b']);
  });
});

describe('InstanceView', () => {
  test('shows values in sh:order, never a hidden one', () => {
    const html = renderToStaticMarkup(
      <InstanceView
        shape={thing}
        subject={{id: `${base}data/1`, gamma: 'G', alpha: 'A', beta: 'B', secret: 'S'} as never}
      />,
    );
    const order = ['>A<', '>B<', '>G<'].map((v) => html.indexOf(v));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).not.toContain('>S<');
  });
});
