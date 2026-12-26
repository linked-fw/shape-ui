import { Button } from '@_linked/primitives/components/Button';
import { Spinner } from '@_linked/primitives/components/Spinner';
import type { NodeShapeWire, PropertyShapeWire } from '@_linked/core/shapes/nodeShapeWire';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useDataManagerHost } from '../hostContext.js';
import { formOrder } from '../formOrder.js';
import { humanizeEnumLabel } from '../shape/nodeDisplay.js';
import { constraintsApply } from '../shape/validation.js';
import { isPartLoaded, partFieldsOf } from '../shape/parts.js';
import { DynamicForm } from './DynamicFormField.js';
import style from './PartsField.module.css';

/** One part as the field holds it: its values (with its `id` once it exists) and a stable key. */
interface PartRow {
  key: number;
  data: Record<string, any>;
  /** Its values are being read (an existing part the owner's read gave as `{id}` only). */
  loading: boolean;
}

interface PartsFieldProps {
  /** The owner's `contains` property. */
  property: PropertyShapeWire;
  /** The shape of its values. */
  valueShape: NodeShapeWire;
  /** The owner's values, written through `of[property.label]`. */
  of: Record<string, any>;
  allShapes?: Record<string, NodeShapeWire>;
  /** The field's label, for its add button. */
  label: string;
}

const asArray = (value: unknown): unknown[] =>
  value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];

/**
 * The parts of a record (a `contains` property): each value edited in place, in a form of the
 * value's shape, never picked from existing records, since a part belongs to one owner.
 *
 * The owner's value holds the parts as objects: one with an `id` is an existing part (its values
 * are read when the owner's read gave only its id), one without is new. Saving the owner creates
 * the new ones and updates the existing ones (see `write.ts`); a part removed here is left out of
 * the owner's value, so the save deletes it. More parts can be added while `sh:maxCount` allows.
 */
export function PartsField({ property, valueShape, of, allShapes, label }: PartsFieldProps) {
  const host = useDataManagerHost();
  const nextKey = useRef(0);
  const [rows, setRows] = useState<PartRow[]>(() =>
    asArray(of[property.label]).map((value) => {
      const data: Record<string, any> =
        typeof value === 'string' ? { id: value } : { ...(value as Record<string, any>) };
      return { key: nextKey.current++, data, loading: !isPartLoaded(data) && !!host.readInstance };
    }),
  );
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const single = property.maxCount === 1;
  const fields = useMemo(() => formOrder(partFieldsOf(valueShape)), [valueShape]);

  /** The parts into the owner's value: an array, or the one part (none: `null`) when one is allowed. */
  const writeBack = (current: PartRow[]) => {
    const parts = current.map((r) => r.data);
    of[property.label] = single ? (parts[0] ?? null) : parts;
  };

  // Each part a record's read gave as its id alone: read its values, so it is edited in place.
  useEffect(() => {
    if (!host.readInstance) return;
    let live = true;
    for (const row of rows) {
      if (!row.loading) continue;
      const id = row.data.id as string;
      host
        .readInstance(valueShape.id, id)
        .then(({ rows: read }) => {
          if (!live) return;
          const values = read[0];
          setRows((prev) => {
            const next = prev.map((r) =>
              r.key === row.key ? { ...r, data: values ? { ...values, id } : r.data, loading: false } : r,
            );
            writeBack(next);
            return next;
          });
        })
        .catch(() => {
          if (!live) return;
          setRows((prev) => prev.map((r) => (r.key === row.key ? { ...r, loading: false } : r)));
        });
    }
    return () => {
      live = false;
    };
    // Read once, for the parts the field started with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const add = () => {
    const next = [...rowsRef.current, { key: nextKey.current++, data: {}, loading: false }];
    setRows(next);
    writeBack(next);
  };

  const remove = (key: number) => {
    const next = rowsRef.current.filter((r) => r.key !== key);
    setRows(next);
    writeBack(next);
  };

  const canAdd = property.maxCount == null || rows.length < property.maxCount;
  const noun = label.toLowerCase();

  return (
    <div className={style.parts} data-testid={`parts-${property.label}`}>
      {rows.map((row, index) => (
        <PartForm
          key={row.key}
          row={row}
          fields={fields}
          allShapes={allShapes}
          formName={`${property.label}.${index}`}
          onChange={() => writeBack(rowsRef.current)}
          onRemove={() => remove(row.key)}
          removeLabel={single ? `Remove ${noun}` : `Remove ${noun} ${index + 1}`}
        />
      ))}
      {canAdd && (
        <Button type="button" variant="outline" size="small" onClick={add}>
          Add {noun}
        </Button>
      )}
    </div>
  );
}

function PartForm({
  row,
  fields,
  allShapes,
  formName,
  onChange,
  onRemove,
  removeLabel,
}: {
  row: PartRow;
  fields: PropertyShapeWire[];
  allShapes?: Record<string, NodeShapeWire>;
  formName: string;
  onChange: () => void;
  onRemove: () => void;
  removeLabel: string;
}) {
  // A field's write lands in the part's values and tells the owner its value changed.
  const proxy = useMemo(
    () =>
      new Proxy(row.data, {
        set(target, prop, value) {
          target[prop as string] = value;
          onChange();
          return true;
        },
      }),
    [row.data, onChange],
  );

  return (
    <div className={style.part} data-testid="part-form">
      <div className={style.partActions}>
        <Button type="button" variant="ghost" size="small" onClick={onRemove}>
          {removeLabel}
        </Button>
      </div>
      {row.loading ? (
        <Spinner size="small" />
      ) : (
        fields.map((field) => {
          const fieldLabel = field.name || humanizeEnumLabel(field.label);
          return (
            <DynamicForm
              key={field.label}
              formName={`${formName}.${field.label}`}
              label={fieldLabel}
              placeholder={`Type ${fieldLabel.toLowerCase()} here`}
              required={field.minCount > 0 && constraintsApply(field)}
              value={row.data[field.label]}
              of={proxy as any}
              property={field}
              shape={null}
              allShapes={allShapes}
            />
          );
        })
      )}
    </div>
  );
}
