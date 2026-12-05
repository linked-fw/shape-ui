---
'@_linked/shape-ui': patch
---

A deactivated property with `sh:in` is a free field of its datatype everywhere: the batch edit drawer and the table filter no longer offer its members as a fixed list (`fieldChoices`, shared with the forms).

For `@literalProperty({path: ex.format, in: ['hardcover', 'paperback'], deactivated: true})` a form shows a text field (`paperback`) instead of a select of Hardcover / Paperback, and batch edit and the table filter do the same.
