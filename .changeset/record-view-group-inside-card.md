---
'@_linked/shape-ui': patch
---

The record view keeps a property group's section inside its card: the view's narrow-screen rules apply only on narrow screens again (they applied at every width, so the view lost its side padding and the section's frame reached past the card), and the section's inset stays below the side padding of the form or view at every width.
