---
'@_linked/shape-ui': minor
---

A deactivated property shape (`sh:deactivated true`) is still shown in the add, edit and view forms and the table, but none of its constraints is enforced: `validateField` and `validateAllFields` report nothing for it, the form field is not marked required and carries no length, pattern or range limits, and property visibility does not count it as required. `constraintsApply(property)` says whether a property's constraints apply.

For `@literalProperty({path: ex.isbn, minCount: 1, maxCount: 1, pattern: /^\d{13}$/, deactivated: true})`, the edit form shows `Isbn` as a plain field (no `*`, no `required` or `pattern` on the input), and `validateAllFields` accepts `isbn: '12-34'`.
