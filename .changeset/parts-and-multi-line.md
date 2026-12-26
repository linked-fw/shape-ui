---
"@_linked/shape-ui": minor
---

Forms edit a text property with `singleLine: false` (core's `multiLine`) in a text area. A `contains` property whose value shape the form knows is edited in place: each part in a form of its shape, added and removed in the field while `sh:maxCount` allows, never picked from existing records. Saving the record creates new parts with it, updates existing ones in place and deletes removed ones. The host's `readInstance` is filled in from the DSL when absent, and `@_linked/shape-ui/shape/parts` exports the rules for a host's own write.
