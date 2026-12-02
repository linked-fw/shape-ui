---
'@_linked/shape-ui': minor
---

A deactivated property shape (`sh:deactivated true`) is still shown in the add, edit and view forms and the table, but none of its constraints is enforced: `validateField` and `validateAllFields` report nothing for it, the form field is not marked required and carries no length, pattern or range limits, and property visibility does not count it as required. `constraintsApply(property)` says whether a property's constraints apply.
