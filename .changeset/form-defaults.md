---
"@_linked/shape-ui": patch
---

The add form starts with each property's default value (`sh:defaultValue`) filled in, and shows an optional property that has one; a draft's values win. A deactivated property with `sh:in` is a free field of its kind rather than a choice, and one that was required keeps its place among the shown fields without being marked required.
