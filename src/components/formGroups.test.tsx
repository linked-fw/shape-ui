import {describe, expect, test} from '@jest/globals';
import {renderToStaticMarkup} from 'react-dom/server';
import type {NodeShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import AddInstanceForms from './AddInstanceForms.js';
import EditInstanceForms from './EditInstanceForms.js';
import {InstanceView} from './InstanceView.js';

/**
 * The CMS forms and the record view render a shape's property groups as sections: a heading and
 * a frame per group, a `displayHidden` group's fields inline, ungrouped fields first.
 */

const base = 'https://example.org/group-test/';
const S = `${base}shape/Thing`;
const xsdString = {id: 'http://www.w3.org/2001/XMLSchema#string'};
const literal = {id: 'http://www.w3.org/ns/shacl#Literal'};
const group = (key: string) => ({id: `${S}/group/${key}`});
const field = (label: string, order: number, extra: Record<string, unknown> = {}) => ({
  id: `${S}/${label}`,
  label,
  path: {id: `${base}vocab#${label}`},
  nodeKind: literal,
  datatype: xsdString,
  minCount: 1,
  maxCount: 1,
  order,
  ...extra,
});

const thing = {
  id: S,
  label: 'Thing',
  targetClass: {id: `${base}vocab#Thing`},
  groups: [
    {id: `${S}/group/main`, label: 'Main', order: 1, displayHidden: true},
    {id: `${S}/group/details`, label: 'Details', order: 2, description: 'More about the thing'},
  ],
  propertyShapes: [
    field('extra', 6, {group: group('details')}),
    field('loose', 9),
    field('alpha', 1, {group: group('main')}),
    field('detail', 5, {group: group('details')}),
    field('beta', 2, {group: group('main')}),
  ],
} as unknown as NodeShapeWire;

/**
 * The form read as a list in page order: `[Group]` for a section heading, then each field
 * label, `]` where a section closes.
 */
function outline(html: string): string[] {
  const out: string[] = [];
  const re = /<section[^>]*aria-label="([^"]*)"|<\/section>|<div class="label">([\s\S]*?)<\/div>/g;
  for (const m of html.matchAll(re)) {
    if (m[1] !== undefined) out.push(`[${m[1]}`);
    else if (m[0] === '</section>') out.push(']');
    else out.push(m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(' *', '').trim());
  }
  return out;
}

const expected = ['Loose', 'Alpha', 'Beta', '[Details', 'Detail', 'Extra', ']'];

describe('the CMS forms render groups as sections', () => {
  test('AddInstanceForms', () => {
    const html = renderToStaticMarkup(<AddInstanceForms shapeId={thing.id} shape={thing} onComplete={() => {}} />);
    expect(outline(html)).toEqual(expected);
    expect(html).toContain('More about the thing');
    // The hidden group is a group, not a section: its label is never shown.
    expect(html).not.toContain('Main');
  });

  test('EditInstanceForms', () => {
    const html = renderToStaticMarkup(
      <EditInstanceForms shape={thing} of={{id: `${base}data/1`, alpha: 'a', beta: 'b', detail: 'd', extra: 'e', loose: 'l'}} />,
    );
    expect(outline(html)).toEqual(expected);
    expect(html).not.toContain('Main');
  });

  test('a host field sits in its property’s group', () => {
    const hostProperty = field('path', 5.5, {group: group('details')}) as unknown as NodeShapeWire['propertyShapes'][number];
    const html = renderToStaticMarkup(
      <AddInstanceForms
        shapeId={thing.id}
        shape={thing}
        onComplete={() => {}}
        hostFields={[{property: hostProperty, node: <div className="label">Host path</div>}]}
      />,
    );
    expect(outline(html)).toEqual(['Loose', 'Alpha', 'Beta', '[Details', 'Detail', 'Host path', 'Extra', ']']);
  });

  test('a shape without groups renders no section', () => {
    const flat = {...thing, groups: undefined} as unknown as NodeShapeWire;
    const html = renderToStaticMarkup(<AddInstanceForms shapeId={flat.id} shape={flat} onComplete={() => {}} />);
    expect(html).not.toContain('<section');
    expect(outline(html)).toEqual(['Alpha', 'Beta', 'Detail', 'Extra', 'Loose']);
  });
});

describe('InstanceView', () => {
  test('shows the groups as sections, the hidden group inline', () => {
    const html = renderToStaticMarkup(
      <InstanceView shape={thing} subject={{id: `${base}data/1`, alpha: 'A', beta: 'B', detail: 'D', extra: 'E', loose: 'L'} as never} />,
    );
    expect(outline(html)).toEqual(['Loose', 'Alpha', 'Beta', '[Details', 'Detail', 'Extra', ']']);
    expect(html).not.toContain('Main');
  });
});
