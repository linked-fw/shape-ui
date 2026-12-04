import {describe, expect, test} from '@jest/globals';
import type {PropertyShapeWire} from '@_linked/core/shapes/nodeShapeWire';
import {shacl} from '@_linked/core/ontologies/shacl';
import {constraintsApply, fieldChoices, validateAllFields, validateField} from './validation';
import {getPropertyUiType} from './propertyTypes';
import {classifyProperties} from './propertyVisibility';

const title = (extra: Partial<PropertyShapeWire> = {}): PropertyShapeWire =>
  ({
    id: 'http://example.org/Book.title',
    label: 'title',
    path: {id: 'http://example.org/title'},
    nodeKind: {id: shacl.Literal.id},
    minCount: 1,
    minLength: 3,
    pattern: '^[A-Z]',
    ...extra,
  }) as unknown as PropertyShapeWire;

describe('a deactivated property shape', () => {
  test('an active property is validated', () => {
    expect(constraintsApply(title())).toBe(true);
    expect(validateField(title(), '')).toBe('This field is required');
    expect(validateField(title(), 'ab')).not.toBe('');
  });

  test('a deactivated property is never an error, whatever its constraints', () => {
    const off = title({deactivated: true});
    expect(constraintsApply(off)).toBe(false);
    expect(validateField(off, '')).toBe('');
    expect(validateField(off, undefined)).toBe('');
    expect(validateField(off, 'ab')).toBe('');
    expect(validateAllFields([off], {})).toEqual([]);
  });

  test('a deactivated property with a minCount is not classified as required', () => {
    const [entry] = classifyProperties([title({deactivated: true})], null);
    expect(entry.visibility).not.toBe('required');
  });
});

describe('a deactivated sh:in', () => {
  const status = (extra: Partial<PropertyShapeWire> = {}) =>
    title({in: ['open', 'closed'], datatype: {id: 'http://www.w3.org/2001/XMLSchema#string'}, ...extra} as Partial<PropertyShapeWire>);

  test('an active one offers its members as choices', () => {
    expect(fieldChoices(status()).map((c) => c.id)).toEqual(['open', 'closed']);
    expect(getPropertyUiType(status())).toBe('enum-literal');
  });

  test('a deactivated one offers no choices: it is a free field of its datatype (forms, batch edit, filters)', () => {
    expect(fieldChoices(status({deactivated: true}))).toEqual([]);
    expect(getPropertyUiType(status({deactivated: true}))).toBe('text');
  });
});
