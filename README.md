# Open Icon Library

<!--fact:masterSvgs-->
182<!--/fact--> monochrome interface icons for React, plain HTML and any framework that can show an SVG. Search finds an icon from plain words, offline. An app ships only the icons it uses. MIT licensed, <!--fact:softwareVersion-->v0.3.0<!--/fact-->, no runtime dependency, by [Phil Li](https://www.haoyangli.com) (Haoyang Li, `phil8-li`).

- **Browse the icons:** [phil8-li.github.io/open-icon-library](https://phil8-li.github.io/open-icon-library/) · [Animated icons](https://phil8-li.github.io/open-icon-library/site/animated.html) · [Navigation selection demo](https://phil8-li.github.io/open-icon-library/site/nav-selection-demo.html)
- **For coding agents:** [setup.md](https://phil8-li.github.io/open-icon-library/setup.md) to install and check, [llms.txt](https://phil8-li.github.io/open-icon-library/llms.txt) for the facts, [AGENTS.md](AGENTS.md) to change the library

It is for product interfaces: toolbars, menus, buttons, status rows. It has no brand logos, no two-colour or layered icons, and no wrapper for Vue, Svelte, Angular, SwiftUI or Android. You label your controls; the library draws the icon.

## Install

`@phil8-li/open-icon-library` is not on the npm registry. Install it from a pinned commit:

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/9ab35af8bcf6b3e31f593a7883b3d727cc5064fd
```

This pin installs 0.3.0.

You need Node.js 22, 24 or 26 for the command, and React 18 or newer only for the React components.

## Quick start

### 1. Find the icon

```sh
npx --no open-icons find delete item --limit 3
```

```text
trash-2   0.67  Trash        delete, item
file-x-2  0.40  Remove file  delete
archive   0.39  Archive      delete, item
import { Trash2 } from "@phil8-li/open-icon-library/react"
```

The first column is the icon id. It gives you three addresses: `icons/trash-2`, `svg/trash-2.svg` and `#icon-trash-2`. The React name can differ from the id (`pin` is `PinIcon`), and `find --json` prints it as `react`. The list holds the nearest icons, also when none fits: [how to see that](docs/SEARCH.md#when-no-icon-fits). `--no` stops npx from downloading another package with the same command name.

### 2. Use it in React

```tsx
import Trash from "@phil8-li/open-icon-library/icons/trash-2"
import { ArrowRight, Search } from "@phil8-li/open-icon-library/react"

export function Toolbar({ isRtl = false }) {
  return (
    <div>
      <button type="button" aria-label="Delete"><Trash size={16} /></button>
      <button type="button" aria-label="Search"><Search size={16} /></button>
      <button type="button" aria-label="Next"><ArrowRight size={16} rtl={isRtl} /></button>
    </div>
  )
}
```

Both import forms give the same component. One icon costs 693 B after minify and gzip.

### Or use it in HTML, Vue, Svelte or a template

Write `#icon-<id>` in your page:

```html
<button type="button" aria-label="Search">
  <svg width="16" height="16" aria-hidden="true" focusable="false"><use href="/icons.svg#icon-search"></use></svg>
</button>
```

Then build a sprite with only the icons that your files name. Run this in a project that has the folders `src` and `public`:

```sh
npx --no open-icons sprite --scan src --names search,menu,x,gauge --out public/icons.svg
```

`--scan` finds each literal `#icon-<id>` in the files that you name, and in the pages, templates and scripts of a folder ([file types](docs/API.md#the-open-icons-command)). It prints one line about links, files over 2 MB and other files that it left out of a folder. It cannot read a name that your code builds at run time, so it prints a warning and you add that name with `--names`. Serve the file from the same origin, or paste it once into the page and write `href="#icon-search"`. The sprite itself takes no space.

In a React app with many icons, such a sprite with this component is smaller after gzip than one module per icon ([sizes](docs/PERFORMANCE.md)). Paste the sprite into your HTML once:

```tsx
import { createElement as h } from "react"
import type { SVGProps } from "react"

type Props = SVGProps<SVGSVGElement> & { name: string; size?: number | string }

export function Icon({ name, size = 24, ...props }: Props) {
  const labeled = Boolean(props["aria-label"] || props["aria-labelledby"])
  return h(
    "svg",
    {
      width: size,
      height: size,
      "aria-hidden": labeled ? undefined : true,
      role: labeled ? "img" : undefined,
      focusable: "false",
      ...props,
    },
    h("use", { href: `#icon-${name}` }),
  )
}
```

**At 16 px and below,** React switches to a simpler drawing by itself, and this component does not. <!--fact:compactMasters-->23<!--/fact--> dense icons have such a [16 px master](svg/compact/), and <!--fact:unreadable-->11<!--/fact--> of them are not readable at 16 px without it. Use `spriteHref` ([API](docs/API.md#sprite)) for automatic 16 px selection, or add `--compact` and `-16` (`<Icon name="gauge-16" size={16} />`). For all other icons, use the id alone at every size.

### Optional on-demand motion

`slotEl` is the element around your `<svg>`, and `buttonEl` is the control. The story is yours; the package ships none.

```js
import { createMotionController } from "@phil8-li/open-icon-library/motion"

const motion = createMotionController({
  stories: {
    search: {
      duration: 400,
      animate(svg, run) {
        run.track(svg, { rotate: (ms) => Math.sin((ms / 400) * Math.PI) * 12 })
      },
    },
  },
  onError: ({ code, story, cause }) => console.error(code, story, cause),
})
const unbind = motion.bind(buttonEl, slotEl, "search")
// The icon turns when the pointer enters the button. Clean up:
unbind()
motion.dispose()
```

Your own nodes stay in place, also when React changes the icon in the middle of a story. [Motion](docs/MOTION.md) has a full React example.

## Main ideas

| Word | Meaning |
| --- | --- |
| **id** | The name of an icon, for example `arrow-right`. It never changes. One id gives the module, the SVG file and the sprite symbol |
| **master** | The hand-drawn SVG file on a grid of 24 units. Everything else is generated from it |
| **optical size** | Icons look the same size in a row, so their boxes differ: a circle is drawn larger than a square. [The rule](docs/OPTICS.md#optical-size) |
| **16 px master** | A simpler drawing for 16 px and below. <!--fact:compactMasters-->23<!--/fact--> dense icons have one. React switches by itself; a sprite needs `--compact` |
| **alias** | A second React name for the same component, such as `SearchIcon` for `Search` |
| **meaning** | The words that search uses, in `semantics.json`: actions, objects, states, a suggested label, and "use that icon instead" hints |
| **mirror rule** | <!--fact:rtlMirrored-->27<!--/fact--> icons point in the reading direction. Only these flip in a right-to-left layout, and only when you ask |
| **story** | One short movement for one icon. It plays on a copy, never on your node |

## Limits

- An icon is one colour, the colour of the text around it.
- Search knows English words. With 0.3.0 it can also read [Chinese](docs/SEARCH.md#other-languages). You can add your own words.
- A sprite in another file must come from the same origin.
- The pinned address downloads the whole repository, about 3 MB on disk. The package itself is 599 files, 161.5 kB packed. [How to install only that](docs/TROUBLESHOOTING.md#the-installed-folder-is-larger-than-the-package).
- Not tested: Safari, Firefox, phones, screen readers, webpack, Rollup and Windows. The [compatibility matrix](docs/COMPATIBILITY.md) says what was.

## Documents

| You want to | Read |
| --- | --- |
| look up a name, an option or a type | [API](docs/API.md) |
| know what fails, and what to do then | [Limits and errors](docs/LIMITS.md), [Troubleshooting](docs/TROUBLESHOOTING.md) |
| use one part well | [Search](docs/SEARCH.md), [Motion](docs/MOTION.md), [Accessibility and RTL](docs/ACCESSIBILITY.md), [React names](docs/ALIASES.md) |
| upgrade, or go back to 0.1.0 | [Migration](docs/MIGRATION.md), [Changelog](CHANGELOG.md) |
| judge it | [Compatibility](docs/COMPATIBILITY.md), [Performance](docs/PERFORMANCE.md), [Compare with other libraries](https://phil8-li.github.io/open-icon-library/compare/) |
| change it | [Contributing](CONTRIBUTING.md), [Architecture](docs/ARCHITECTURE.md), [Optics rules](docs/OPTICS.md), [Tests](docs/TESTING.md), [Handoff](docs/HANDOFF.md) |

## License

- Original icons, code, skills and site: [MIT](LICENSE).
- <!--fact:lucideOnMain-->29<!--/fact--> icons come from Lucide, 7 of them from Feather before that: [LICENSE-lucide.txt](LICENSE-lucide.txt) (ISC and MIT).
- The fonts of the site, in `site/fonts/`: SIL Open Font License 1.1.
