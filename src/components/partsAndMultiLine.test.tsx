import {describe, expect, test} from '@jest/globals';
import {renderToStaticMarkup} from 'react-dom/server';
import type {NodeShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import AddInstanceForms from './AddInstanceForms.js';
import EditInstanceForms from './EditInstanceForms.js';

/**
 * A text property over several lines (`dash:singleLine false`) is a text area; a parts property
 * (`contains`) is edited in place, in a form of its value shape, with no picker of existing
 * records; it offers to add a part while `sh:maxCount` allows.
 */

const base = 'https://example.org/parts-test/';
const xsdString = {id: 'http://www.w3.org/2001/XMLSchema#string'};
const literal = {id: 'http://www.w3.org/ns/shacl#Literal'};
const iri = {id: 'http://www.w3.org/ns/shacl#IRI'};
const field = (shape: string, label: string, order: number, extra: Record<string, unknown> = {}) => ({
  id: `${shape}/${label}`,
  label,
  path: {id: `${base}vocab#${label}`},
  nodeKind: literal,
  datatype: xsdString,
  maxCount: 1,
  order,
  ...extra,
});

const STEP = `${base}shape/Step`;
const RECIPE = `${base}shape/Recipe`;
const step = {
  id: STEP,
  label: 'Step',
  targetClass: {id: `${base}vocab#Step`},
  propertyShapes: [field(STEP, 'instruction', 1, {minCount: 1, singleLine: false})],
} as unknown as NodeShapeWire;
const recipe = {
  id: RECIPE,
  label: 'Recipe',
  targetClass: {id: `${base}vocab#Recipe`},
  propertyShapes: [
    field(RECIPE, 'title', 1, {minCount: 1}),
    field(RECIPE, 'summary', 2, {minCount: 1, singleLine: false}),
    {
      ...field(RECIPE, 'steps', 3, {minCount: 1, contains: true, valueShape: {id: STEP}, nodeKind: iri}),
      datatype: undefined,
      maxCount: 2,
    },
  ],
} as unknown as NodeShapeWire;
const allShapes = {[STEP]: step, [RECIPE]: recipe};

describe('a text over several lines', () => {
  const html = renderToStaticMarkup(
    <AddInstanceForms shapeId={recipe.id} shape={recipe} allShapes={allShapes} onComplete={() => {}} />,
  );

  test('is a text area; a one-line text stays a text field', () => {
    expect(html).toMatch(/<textarea[^>]*name="summary"/);
    expect(html).toMatch(/<input[^>]*name="title"/);
  });

  test('shows its value', () => {
    const edit = renderToStaticMarkup(
      <EditInstanceForms
        of={{id: `${base}data/r1`, title: 'Soup', summary: 'Hot\nand thick', steps: []}}
        shape={recipe}
        allShapes={allShapes}
      />,
    );
    expect(edit).toMatch(/<textarea[^>]*name="summary"[^>]*>Hot\nand thick<\/textarea>/);
  });
});

describe('parts', () => {
  test('a new record offers to add a part, and no picker of existing records', () => {
    const html = renderToStaticMarkup(
      <AddInstanceForms shapeId={recipe.id} shape={recipe} allShapes={allShapes} onComplete={() => {}} />,
    );
    expect(html).toContain('data-testid="parts-steps"');
    expect(html).toContain('Add steps');
    expect(html).not.toContain('data-testid="part-form"');
  });

  test('each part is a form of its value shape, removable; no more can be added at sh:maxCount', () => {
    const html = renderToStaticMarkup(
      <EditInstanceForms
        of={{
          id: `${base}data/r1`,
          title: 'Soup',
          steps: [{instruction: 'Chop'}, {instruction: 'Boil'}],
        }}
        shape={recipe}
        allShapes={allShapes}
      />,
    );
    expect(html.match(/data-testid="part-form"/g)).toHaveLength(2);
    expect(html).toMatch(/<textarea[^>]*name="steps\.0\.instruction"[^>]*>Chop<\/textarea>/);
    expect(html).toMatch(/<textarea[^>]*name="steps\.1\.instruction"[^>]*>Boil<\/textarea>/);
    expect(html).toContain('Remove steps 1');
    expect(html).not.toContain('Add steps');
  });

  test('without its value shape the field stays a relation field', () => {
    const html = renderToStaticMarkup(
      <AddInstanceForms shapeId={recipe.id} shape={recipe} allShapes={{[RECIPE]: recipe}} onComplete={() => {}} />,
    );
    expect(html).not.toContain('data-testid="parts-steps"');
  });
});
