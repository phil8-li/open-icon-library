# Product requirements

One icon appears in a dense toolbar, in a large menu and in a static export. It must be the same icon, clear at each size, and cost only what the page uses.

| Requirement | Accepted when |
| --- | --- |
| Find | A plain request gives a right icon in the first five results for 95 of 100 requests |
| Draw | Each drawing stays readable at 12, 16, 20, 24 and 32 px on a 1x screen, light and dark |
| Deliver | One icon brings no other icon with it. A sprite holds only the icons that a page names |
| Keep | No id, React name, file or entry disappears without a release that deprecates it first |
| Move | A story never changes a node of the app, and it stops for a user who wants less motion |
| Stand alone | The package works with no other package. React is needed only for the React components |
| Credit | Each drawing from another project keeps its licence notice. A drawing without clear rights is left out |

The app owns labels, controls, product names for icons and theme colours. [TESTING.md](TESTING.md) says which test guards which part.
