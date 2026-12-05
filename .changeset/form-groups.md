---
"@_linked/shape-ui": minor
---

Form groups: `AddInstanceForms`, `EditInstanceForms` and `InstanceView` render a shape's property groups (`shape.groups`, each property's `sh:group`) as sections. Groups come in order (inherited groups, marked `inheritedFrom`, first, the root ancestor's first; then the shape's own, each by `sh:order`), properties by `sh:order` inside each. A group renders with its label as a heading, its description as a muted line and a light frame around its fields; a group marked `displayHidden` renders its fields inline, without heading or frame. Properties without a group in a grouped shape come first, without a heading. Host fields (`hostFields`) sit in their property's group. A shape without groups renders as before. New: `formSections(properties, groups)`, `formSectionsBy(items, propertyOf, groups)`, `formGroupOrder(groups)`, `groupIsSection(group)` and the `FormGroupSection` component.

For a `Book` shape with groups Basics (order 1) and Publishing (order 2), where `title` (order 1) is in Basics, `publisher` in Publishing and `note` in no group, the add form reads:

```
Note *
┌ Basics ───────────
│ Title *
└───────────────────
┌ Publishing ───────
│ Publisher and dates
│ Publisher *
└───────────────────
```
