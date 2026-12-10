import { Tooltip } from '@_linked/primitives/components/Tooltip';
import type { NodeShapeWire, PropertyShapeWire } from '@_linked/core/shapes/nodeShapeWire';
import { shacl } from '@_linked/core/ontologies/shacl';
import { isRelation } from '@_linked/core/shapes/relationShape';
import * as xsd from '@_linked/xsd/ontologies/xsd';
import { Shape } from '@_linked/core/shapes/Shape';
import { useState } from 'react';
import { Icons } from '@_linked/icons';
import type { FieldDependencyState } from '../shape/useFormDependencies.js';
import { getNodeDisplay, humanizeEnumLabel } from '../shape/nodeDisplay.js';
import { constraintsApply, fieldChoices, validateField } from '../shape/validation.js';
import style from './DynamicFormField.module.css';
import { FormField } from './FormField.js';
import NodeValuesEditor from './NodeValuesEditor.js';
import { PartsField } from './PartsField.js';
import { TextareaEditor } from './TextareaEditor.js';
import { partShapeOf } from '../shape/parts.js';

interface DynamicFormProps {
  dataType?;
  formName: string;
  label: string;
  placeholder: string;
  required: boolean;
  value?;
  shape;
  of: Shape;
  property: PropertyShapeWire;
  onBeforeNavigate?: () => Promise<string | void> | string | void;
  /** External error from submit-time validation */
  error?: string;
  /** Dependency state from parent fields (visibility + narrowing) */
  dependencyState?: FieldDependencyState;
  /** The name of the shape this field is inherited from; marked under the label when set. */
  inheritedFrom?: string;
  /** The shapes the form knows: a parts field (`contains`) edits its values in its value shape's form. */
  allShapes?: Record<string, NodeShapeWire>;
}

// Helper: format a Date or ISO string for <input type="date">
function toDateInputValue(val: any): string {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().split('T')[0];
  if (typeof val === 'string') return val.split('T')[0];
  return '';
}

// Helper: format a Date or ISO string for <input type="datetime-local">
function toDateTimeInputValue(val: any): string {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 16);
  if (typeof val === 'string') return val.slice(0, 16);
  return '';
}

/** Compute HTML min/max attrs from SHACL inclusive/exclusive constraints */
function computeNumericBounds(property: PropertyShapeWire, isInteger: boolean) {
  const attrs: Record<string, number> = {};
  if (!constraintsApply(property)) return attrs;
  if (property.minInclusive != null) {
    attrs.min = property.minInclusive;
  } else if (property.minExclusive != null) {
    // The metamodel types the bound as `string | number` — a SHACL literal can be either —
    // where the DTO had already coerced it to a number.
    const bound = Number(property.minExclusive);
    attrs.min = isInteger ? bound + 1 : bound;
  }
  if (property.maxInclusive != null) {
    attrs.max = property.maxInclusive;
  } else if (property.maxExclusive != null) {
    attrs.max = isInteger ? property.maxExclusive - 1 : property.maxExclusive;
  }
  return attrs;
}

function FieldWrapper({
  label,
  required,
  error,
  description,
  inheritedFrom,
  children,
}: {
  label: string;
  required: boolean;
  error?: string;
  description?: string;
  inheritedFrom?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={style.form}>
      <div className={style.label}>
        <label>
          {label} {required && <sup>*</sup>}
          {description && (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  type="button"
                  className={style.infoIcon}
                  aria-label={`Info about ${label}`}
                >
                  <Icons.Info width={14} height={14} />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Content side="top" sideOffset={4} className={style.tooltipContent}>
                {description}
                <Tooltip.Arrow />
              </Tooltip.Content>
            </Tooltip.Root>
          )}
        </label>
        {inheritedFrom && (
          <span className={style.inheritedFrom}>from {inheritedFrom}</span>
        )}
      </div>
      <div className={style.value}>
        {children}
        {error && <span className={style.fieldError}>{error}</span>}
      </div>
    </div>
  );
}

function DynamicForm({
  dataType,
  formName,
  label,
  placeholder = 'Type here',
  required = false,
  value,
  shape,
  of,
  property,
  onBeforeNavigate,
  error: externalError,
  dependencyState,
  inheritedFrom,
  allShapes,
}: DynamicFormProps) {
  const [localError, setLocalError] = useState('');
  const displayError = externalError || localError;

  const datatype = property.datatype;
  const nodeKind = property.nodeKind;

  const handleBlur = (val: any) => {
    const err = validateField(property, val);
    setLocalError(err);
  };

  // Guard: skip properties that say neither what kind of value they hold nor what they
  // point at (incomplete shape data). A `sh:class` or `sh:node` alone is enough: the
  // value is a node.
  if (!nodeKind && !isRelation(property)) return null;

  // ── Parts (`contains`) → each value edited in place, in a form of its shape ──
  //
  // A part belongs to its owner, so there is nothing to pick: the field adds, edits and removes
  // its own values. A value shape the form does not know leaves it to the relation editor below.
  const partShape = partShapeOf(property, allShapes);
  if (partShape) {
    return (
      <FieldWrapper
        label={label}
        required={required}
        error={displayError}
        description={property.description}
        inheritedFrom={inheritedFrom}
      >
        <PartsField
          property={property}
          valueShape={partShape}
          of={of}
          allShapes={allShapes}
          label={label}
        />
      </FieldWrapper>
    );
  }

  // ── sh:in enumeration → render as <select> dropdown (both literal and IRI) ──
  //
  // `enumOptions` derives the label. `sh:in` carries members, not names — the DTO's `inValues`
  // looked like it carried names but they were the IRI's local part, computed at projection
  // time. Same answer, computed in one place.
  // A deactivated property's `sh:in` is not enforced, so it is a free field of its kind.
  const choices = fieldChoices(property);
  if (choices.length > 0) {
    // A relation's member is a node, so it is written as a reference. A bare string on a
    // `sh:class`/`sh:node`/IRI property is a literal, and validation rejects it on save.
    const relation = isRelation(property);
    const toFieldValue = (selected: string) =>
      selected ? (relation ? { id: selected } : selected) : undefined;
    const single = Array.isArray(value) ? value[0] : value;
    const currentValue =
      single !== undefined && single !== null
        ? typeof single === 'object' && single.id
          ? single.id
          : String(single)
        : '';
    return (
      <FieldWrapper
        label={label}
        required={required}
        error={displayError}
        description={property.description}
        inheritedFrom={inheritedFrom}
      >
        <select
          className={style.selectField}
          required={required}
          defaultValue={currentValue}
          onChange={(e) => {
            of[property.label] = toFieldValue(e.target.value);
          }}
          onBlur={(e) => handleBlur(toFieldValue(e.target.value))}
        >
          <option value="">— Select —</option>
          {choices.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </FieldWrapper>
    );
  }

  // Object / IRI properties — rendered by NodeValuesEditor (CustomMultiSelect)
  if (isRelation(property)) {
    // Dependency hint: show subtle text when parent field can narrow this field
    const narrowingHint =
      dependencyState && !dependencyState.parentHasValue
        ? dependencyState.parentLabels
            .map((l) => l.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).trim())
            .join(' or ')
        : null;

    return (
      <FieldWrapper
        label={label}
        required={required}
        error={displayError}
        description={property.description}
        inheritedFrom={inheritedFrom}
      >
        {narrowingHint && (
          <span className={style.narrowingHint}>
            Select {narrowingHint} to narrow options
          </span>
        )}
        <NodeValuesEditor
          sourceShape={shape}
          of={of}
          property={property}
          onBeforeNavigate={onBeforeNavigate}
          narrowedIds={dependencyState?.narrowedIds}
          isNarrowing={dependencyState?.loading}
        />
      </FieldWrapper>
    );
  }

  // Literal properties
  if (nodeKind?.id === shacl.Literal.id) {
    const dt = datatype?.id;

    // Boolean → native checkbox
    if (dt === xsd.boolean.id) {
      return (
        <FieldWrapper
          label={label}
          required={required}
          error={displayError}
          description={property.description}
          inheritedFrom={inheritedFrom}
        >
          <input
            type="checkbox"
            className={style.checkboxField}
            defaultChecked={!!value}
            onChange={(e) => { of[property.label] = e.target.checked; }}
          />
        </FieldWrapper>
      );
    }

    // Date
    if (dt === xsd.date.id) {
      return (
        <FieldWrapper
          label={label}
          required={required}
          error={displayError}
          description={property.description}
          inheritedFrom={inheritedFrom}
        >
          <input
            type="date"
            className={style.textFormField}
            required={required}
            defaultValue={toDateInputValue(value)}
            onChange={(e) => { of[property.label] = e.target.value; }}
            onBlur={(e) => handleBlur(e.target.value)}
          />
        </FieldWrapper>
      );
    }

    // DateTime
    if (dt === xsd.dateTime.id) {
      return (
        <FieldWrapper
          label={label}
          required={required}
          error={displayError}
          description={property.description}
          inheritedFrom={inheritedFrom}
        >
          <input
            type="datetime-local"
            className={style.textFormField}
            required={required}
            defaultValue={toDateTimeInputValue(value)}
            onChange={(e) => { of[property.label] = e.target.value; }}
            onBlur={(e) => handleBlur(e.target.value)}
          />
        </FieldWrapper>
      );
    }

    // Integer / long
    if (
      dt === xsd.integer.id ||
      dt === xsd.long?.id
    ) {
      const bounds = computeNumericBounds(property, true);
      return (
        <FieldWrapper
          label={label}
          required={required}
          error={displayError}
          description={property.description}
          inheritedFrom={inheritedFrom}
        >
          <input
            type="number"
            step="1"
            className={style.textFormField}
            required={required}
            defaultValue={value !== undefined && value !== null ? Number(value) : ''}
            {...bounds}
            onChange={(e) => { of[property.label] = parseInt(e.target.value, 10); }}
            onBlur={(e) => handleBlur(parseInt(e.target.value, 10))}
          />
        </FieldWrapper>
      );
    }

    // Decimal / float / double
    if (
      dt === xsd.decimal?.id ||
      dt === xsd.float?.id ||
      dt === xsd.double?.id
    ) {
      const bounds = computeNumericBounds(property, false);
      return (
        <FieldWrapper
          label={label}
          required={required}
          error={displayError}
          description={property.description}
          inheritedFrom={inheritedFrom}
        >
          <input
            type="number"
            step="any"
            className={style.textFormField}
            required={required}
            defaultValue={value !== undefined && value !== null ? Number(value) : ''}
            {...bounds}
            onChange={(e) => { of[property.label] = parseFloat(e.target.value); }}
            onBlur={(e) => handleBlur(parseFloat(e.target.value))}
          />
        </FieldWrapper>
      );
    }

    // URI / anyURI
    if (dt === xsd.anyURI.id) {
      return (
        <FieldWrapper
          label={label}
          required={required}
          error={displayError}
          description={property.description}
          inheritedFrom={inheritedFrom}
        >
          <FormField
            name={formName}
            type="url"
            placeholder={placeholder}
            className={style.textFormField}
            required={required}
            defaultValue={typeof value === 'string' ? value : ''}
            onChange={(e) => { of[property.label] = e.target.value; }}
            onBlur={(e) => handleBlur(e.target.value)}
          />
        </FieldWrapper>
      );
    }

    // String (default) — also catches unknown datatypes
    const strAttrs: Record<string, any> = {};
    if (constraintsApply(property)) {
      if (property.minLength != null) strAttrs.minLength = property.minLength;
      if (property.maxLength != null) strAttrs.maxLength = property.maxLength;
      if (property.pattern) strAttrs.pattern = property.pattern;
    }

    const text =
      value !== undefined && value !== null
        ? typeof value === 'object'
          ? getNodeDisplay(value)
          : String(value)
        : '';

    // Text over several lines (`dash:singleLine false`) → a text area
    if (property.singleLine === false) {
      return (
        <FieldWrapper
          label={label}
          required={required}
          error={displayError}
          description={property.description}
          inheritedFrom={inheritedFrom}
        >
          <TextareaEditor
            name={formName}
            placeholder={placeholder}
            className={style.textAreaField}
            required={required}
            rows={4}
            of={{ [property.label]: text }}
            property={property.label}
            {...strAttrs}
            onChange={(e) => { of[property.label] = e.target.value; }}
            onBlur={(e) => {
              of[property.label] = e.target.value;
              handleBlur(e.target.value);
            }}
          />
        </FieldWrapper>
      );
    }

    return (
      <FieldWrapper
        label={label}
        required={required}
        error={displayError}
        description={property.description}
        inheritedFrom={inheritedFrom}
      >
        <FormField
          name={formName}
          type="text"
          placeholder={placeholder}
          className={style.textFormField}
          required={required}
          defaultValue={text}
          {...strAttrs}
          onChange={(e) => { of[property.label] = e.target.value; }}
          onBlur={(e) => {
            of[property.label] = e.target.value;
            handleBlur(e.target.value);
          }}
        />
      </FieldWrapper>
    );
  }

  return null;
}

export { DynamicForm };
