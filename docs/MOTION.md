# Motion runtime

`@phil8-li/open-icon-library/motion` plays a short story on an icon, for example when the pointer enters its button.
The host may change, move or remove its icon at any moment of a story. The runtime follows.

## Example: a button that swaps its icon on click

```jsx
import { useEffect, useRef, useState } from "react"
import { Menu, X } from "@phil8-li/open-icon-library/react"
import { createMotionController } from "@phil8-li/open-icon-library/motion"

const nudge = {
  duration: 400,
  animate(svg, run) {
    run.track(svg, { x: (ms) => Math.sin((ms / 400) * Math.PI) * 2 })
  },
}

const motion = createMotionController({
  stories: { menu: nudge },
  onError: ({ code, story, cause }) => console.error(code, story, cause),
})

export function MenuButton() {
  const [open, setOpen] = useState(false)
  const button = useRef(null)
  const slot = useRef(null)
  useEffect(() => motion.bind(button.current, slot.current, "menu"), [])
  return (
    <button ref={button} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
      <span ref={slot}>{open ? <X /> : <Menu />}</span>
    </button>
  )
}
```

`bind()` returns its own clean-up function, so the effect needs nothing more. A click during the story ends the story and
shows the new icon in the next frame.

## Who owns which node

| Node | Owner | What the runtime does with it |
| --- | --- | --- |
| Control (`host`) | You | Adds pointer and blur listeners. Removes them when you unbind. |
| `slot` | You | Reads it. During a story it has one more child. |
| Your `<svg>` | You | Sets inline `display: none !important` during a story and takes it back after. Never removes, moves or re-inserts it. |
| The moving copy, `[data-fx-active]` | The runtime | A copy of your `<svg>`, always its next sibling. Removed when the story ends. |

## The life of a run

1. `bind()` changes nothing in the page. The copy is made when a story starts.
2. The story draws on the copy. Its clock stops while the tab is hidden or the icon is off screen.
3. A `MutationObserver` follows your updates during the story. It runs before the browser paints.

   | You change | The story |
   | --- | --- |
   | An attribute or an inline style on the `<svg>` | Goes on. The copy gets the same change. |
   | A sibling, or the order of siblings | Goes on. The copy stays next to its original. |
   | Anything inside the `<svg>` | Ends. Your new drawing shows. |
   | The `<svg>` or a parent inside the slot is removed or replaced | Ends. What you rendered stays. |
   | An element that holds the `<svg>` moves inside the slot | Goes on. |
   | The slot leaves the document | Ends at the next frame, or when you unbind if no frame is due. |

4. A story ends when it is complete, cancelled, or the pointer leaves a held story and it has played back. The copy is
   removed, your `<svg>` shows again, and then the `onDone` callbacks run. A callback may start the next story in the same slot.
   To repeat a story, start it again only when the callback gets `"finished"`. After `"cancelled"` somebody stopped it.
   When `play()` replaces a story whose callback starts the next one, `play()` gives that next story. Only `play(slot, { story })`
   wins over the callback: the callback's own `play()` then gives `null`.

After a run the slot has only your nodes, and their attributes are as you left them. That includes a `display` that you write
during the story: the icon that you hide is hidden at once, and stays hidden.

If the story runs in an environment without `MutationObserver`, the clock checks the position of the icon before each frame
instead. Changes to attributes and to the drawing then show when the story ends.

## Errors

A failure never throws into your page. The run ends, the icon goes back to rest, and `play()` gives `null` when the story
could not start.

| `code` | When | What to check |
| --- | --- | --- |
| `story-load-failed` | `loadStory()` threw or rejected | The path it uses, and the network |
| `story-invalid` | `loadStory()` gave a value without `animate()` | The export. A dynamic `import()` gives a module: return `module.default` |
| `story-threw` | `animate()`, a morph, `onTime`, `onHeld`, `onDone` or a clean-up threw | The story, or the callback you added |
| `stage-failed` | The copy cannot be placed. The page is then as it was before | The `<svg>` must have a parent element |

`onError({ code, story, slot, cause })` gets every failure. `story` is `null` for an inline story, and `slot` is `null` for
`preload()`. When several icons wait for one file, each of them reports. If `onError` itself throws, that error goes to
`reportError()` and the runtime goes on.

Without `onError` the controller prints one `console.warn` for each code and story name, at most 50 in total.

These are not errors: `loadStory()` gives `null` or `undefined` (no story for this name), a load that the runtime cancelled,
reduced motion, a pause, and `dispose()`.

A `MotionStoryRun` that you create yourself is different: its constructor, `start()`, `seek()` and `pause()` throw to you.

## Limits

- The slot has one more child during a story, so `:only-child`, `:last-child` and `svg + svg` rules can match differently.
- A listener on the `<svg>` itself does not fire on the copy. Put it on the control.
- Use one controller for each slot. If a second one starts a story on the same icon, the first story ends.
- Do not write `display: none !important` on the `<svg>` during a story. The runtime cannot tell it from its own value.
- If your `<svg>` has no `style` attribute and you set an empty one during a story, it is gone after the story.
- Ids inside the drawing that its own attributes refer to, such as `fill="url(#sky)"`, get a new name in the copy after
  `animate()` has run: `sky-fx`, or with a number when the page already has that id. Keep the element, not its id, when a later
  callback needs it. A reference that you write on the `<svg>` during the story is renamed too. The icons of this library have no ids.
- A `<style>` element inside your `<svg>` that uses an id, as a selector or in `url(#id)`, does not work in the copy. Use attributes.
- Someone who selects `slot > svg` during a story finds your hidden `<svg>` first, then the copy.

## Checks

```sh
node --test test/motion.test.mjs test/motion-host.test.mjs
node scripts/stress-motion.mjs --cycles 100 --icons 200 --json
```

`test/motion-host.test.mjs` plays 2,000 random sessions of host changes and stories against a plain model of the slot, with a
fixed seed, and checks each case in this file. The stress run counts timers, frames, observers and listeners that stay after 20,000 mounts. Both use a mock DOM.
