---
"@_linked/shape-ui": minor
---

Form order: `AddInstanceForms`, `EditInstanceForms`, `InstanceView` and the columns of `InstanceOverview` render properties by `sh:order` (unordered ones after, in their incoming order; inherited properties first, the root ancestor's first). New `formOrder(properties)` and `formOrderBy(items, propertyOf)` give that order. The forms take `hostFields` (`{property, node}[]`), fields a host renders itself, placed by their property's order. A `displayHidden` property is no longer shown in the record view, the table (in any mode), the table's filter column list or the forms' "Add optional field" menu.

For example, properties declared as `publisher` (no order), `isbn` (`order: 2`), `title` (`order: 1`) render as Title, Isbn, Publisher; one marked `displayHidden` is not shown.
