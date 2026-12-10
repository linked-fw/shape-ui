# `@_linked/shape-ui`

UI driven by a shape.

Each component takes a `Shape` and a property shape and renders a control for it — a text
field, a select, a date picker, an avatar. It works on *any* shape, not a known one, which is
the whole point: an application that adds a property gets an editor for it without writing
one.

```tsx
<TextfieldEditor of={person} property={givenName} />
```

## Where it sits

| Layer | Package | Knows about |
|---|---|---|
| Design tokens | `@_linked/css` | nothing |
| Headless components | `@_linked/primitives` | the DOM and the tokens |
| Data binding | `@_linked/react` | shapes and queries; ships no components |
| **Shape-driven UI** | **`@_linked/shape-ui`** | how to render an arbitrary shape |
| Product surfaces | applications | one product's domain vocabulary |

Everything here renders a `@_linked/primitives` control and adds the shape binding. Nothing
here knows about a specific product.

**Consume this layer rather than rebuilding it.** A product that needs a shape-driven form
field extends what is here; growing a second implementation inside an application is how the
same component ends up existing three times, and then drifting.

## The host

The tables, forms and pickers ask a `DataManagerHost` for what depends on the application
around them, supplied once with `<DataManagerHostProvider host={host}>` and read with
`useDataManagerHost()`. A host names no project, branch or dataset: queries are routed by
`LinkedStorage`.

| Member | Required | What it is for |
|---|---|---|
| `resolveShape(iri)` | yes | one shape's wire metadata, for display and for the shape a field or form uses |
| `resolveCatalog()` | no | every shape's wire metadata; `sh:class`-only relations resolve among these |
| `resolveShapeCatalog()` | no | the `ShapeCatalog` every query is built in (below) |
| `dataRoot` | for creates | the base IRI new instances are minted under |
| `searchInstances`, `createInstance`, `updateInstance`, `readInstance` | no | filled in from the DSL when absent |
| `inlineCreate`, `navigate`, `picking` | no | host-specific flows |

**Which shapes a query resolves against.** Without `resolveShapeCatalog`, the default
search, create and update register the shape they resolve in core's global registry
(`registerRuntimeShapes`), which suits an app with one set of shapes. A host that serves
several projects, or several branches of one, returns a `ShapeCatalog` (`@_linked/core`)
for its current scope instead:

```ts
import {ShapeCatalog} from '@_linked/core/utils/ShapeCatalog';

const host: DataManagerHost = {
  dataRoot,
  resolveShape: async (iri) => wires[iri],
  resolveCatalog: async () => wires,
  resolveShapeCatalog: async () => ShapeCatalog.from(wires, {name: `${project}#${branch}`}),
};
```

The provider asks for it once per host object (retrying a rejection with a backoff, like
`resolveCatalog`). Every default then builds its query inside `withShapeCatalog(catalog, …)`
and nothing is registered. A call made while the catalog loads waits for it; after it
failed, the call rejects rather than fall back to the registry. A host for another scope
must be a new object. `useHostShapeCatalog()` returns the loaded catalog, for the query
functions a host calls itself: `selectInstances`, `selectInstance`, `searchInstancesWithDsl`,
`createInstanceWithDsl` and `updateInstanceWithDsl` each take `{catalog}` as their last
argument.

**Inherited fields.** A host whose wires list a shape's inherited property shapes next to its
own can mark each inherited one with `inheritedFrom: {id}`, the IRI of the shape that declares
it. `AddInstanceForms` and `EditInstanceForms` then name that shape under the field's label and
in the "Add optional field" menu ("from Action"), by its label in `allShapes` or else the last
segment of its IRI. `inheritedFromName(property, shapes)` gives the same name.

**Field order.** The forms (`AddInstanceForms`, `EditInstanceForms`), the record view
(`InstanceView`) and the table's columns (`InstanceOverview`) render properties in form order:
by `sh:order` ascending, properties without one after those with one, ties in the order the wire
lists them; inherited properties first (the root ancestor's, then its child's, each in its own
order), then the shape's own. `formOrder(properties)` returns that order, `formOrderBy(items,
propertyOf)` the same for items that carry a property. A property with `displayHidden: true` is
rendered by none of them, nor offered in "Add optional field". A host that renders a field
itself (one the generic editors cannot edit) passes it to a form as `hostFields: [{property,
node}]`; the form places it by its property's order.

**Text over several lines.** A string property with `singleLine: false` (core's
`multiLine: true`, `dash:singleLine false`) is a text area in the forms, with the text field's
length and pattern limits.

**Parts.** A property with `contains: true` and a `valueShape` the form's `allShapes` holds owns
its values: they are parts of the record. The forms edit each part in place, in a form of the value
shape's fields (`PartsField`), and never offer to pick an existing record, since a part belongs to
one owner. "Add" adds an empty part while `sh:maxCount` allows; "Remove" takes one out. The form's
value for the property holds the parts as objects: one with an `id` is an existing part (its
values read with `readInstance` when the record's read gave only its id), one without is new.
Saving the record, the default `updateInstance` keeps each existing part by its `{id}` in the
record's write and then updates it in place, creates each new part with the record, and core
deletes a part the value leaves out (the `contains` property owns it); the default
`createInstance` creates the new parts with the record. A host with its own `updateInstance`
does the same with what the form sends. Without the value shape in `allShapes` the field stays a
relation field. `isPartsProperty`, `partShapeOf`, `partFieldsOf`, `isPartLoaded` and `partFields`
(`@_linked/shape-ui/shape/parts`) are the rules, for a host's own write.

## Tests

```sh
npm test
```

Jest, over `src/**/*.test.ts` and `src/**/*.test.tsx`; CI runs it on every PR.

## Why the name changed

This package was `@_linked/ui`. That name said only "not backend" — the least informative
label available for the layer most in need of one that states its contract. `shape-ui` says
what it is.
