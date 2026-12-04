import {describe, expect, test} from '@jest/globals';
import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import {shacl} from '@_linked/core/ontologies/shacl';
import {formDefaults} from './formDefaults';
import {classifyProperties, getVisibleProperties} from './propertyVisibility';

const prop = (label: string, extra: Partial<PropertyShapeWire> = {}): PropertyShapeWire =>
  ({
    id: `http://example.org/Book.${label}`,
    label,
    path: {id: `http://example.org/${label}`},
    nodeKind: {id: shacl.Literal.id},
    ...extra,
  }) as unknown as PropertyShapeWire;

describe('formDefaults', () => {
  test('a literal default is the field value as it is', () => {
    expect(
      formDefaults([
        prop('status', {defaultValue: 'draft'}),
        prop('pages', {defaultValue: 100}),
        prop('open', {defaultValue: false}),
        prop('title'),
      ]),
    ).toEqual({status: 'draft', pages: 100, open: false});
  });

  test('a relation default is a node reference, a list of one when it takes several', () => {
    const iri = {id: shacl.IRI.id};
    expect(
      formDefaults([
        prop('author', {nodeKind: iri, maxCount: 1, defaultValue: {id: 'http://example.org/a'}}),
        prop('tags', {nodeKind: iri, defaultValue: {id: 'http://example.org/t'}}),
      ]),
    ).toEqual({
      author: {id: 'http://example.org/a'},
      tags: [{id: 'http://example.org/t'}],
    });
  });

  test('a hidden property gets no default', () => {
    expect(
      formDefaults([prop('secret', {defaultValue: 'x', displayHidden: true} as Partial<PropertyShapeWire>)]),
    ).toEqual({});
  });
});

describe('the add form', () => {
  test('shows an optional property that starts with a default', () => {
    const props = [prop('title', {minCount: 1}), prop('status', {defaultValue: 'draft'}), prop('note')];
    const classified = classifyProperties(props, null);
    const shown = getVisibleProperties(classified, 'form-add', formDefaults(props)).map(
      (c) => c.property.label,
    );
    expect(shown).toEqual(['title', 'status']);
  });

  test('keeps a deactivated property that was required among the shown fields', () => {
    const props = [prop('title', {minCount: 1}), prop('isbn', {minCount: 1, deactivated: true}), prop('note')];
    const classified = classifyProperties(props, null);
    expect(classified.find((c) => c.property.label === 'isbn')?.visibility).toBe('used');
    const shown = getVisibleProperties(classified, 'form-add', {}).map((c) => c.property.label);
    expect(shown).toEqual(['title', 'isbn']);
  });
});
