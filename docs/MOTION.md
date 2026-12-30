# Motion runtime

`@phil8-li/open-icon-library/motion` plays a short story on an icon, for example when the pointer enters its button.
The host may change, move or remove its icon at any moment of a story. The runtime follows.

The options and methods are in the [API reference](API.md#motion).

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

## Example: play once when a tab is selected

Your app owns the selected state. The story starts after the right icon is in place, so a story that does not start changes
nothing. Bind each slot once with `hover: false`, which adds no pointer listeners:

```js
import { createMotionController } from "@phil8-li/open-icon-library/motion"

// tabs: { id: { button, slot, story, outline, filled } }, the last two are SVG strings
export function createTabs(tabs, first) {
  const motion = createMotionController({ stories: Object.fromEntries(Object.entries(tabs).map(([id, tab]) => [id, tab.story])) })
  let current = null

  function select(id, { play = false } = {}) {
    if (id === current) return
    const old = tabs[current]
    if (old) {
      motion.stop(old.slot)
      old.slot.innerHTML = old.outline
      old.button.removeAttribute("aria-current")
    }
    current = id
    const next = tabs[id]
    next.slot.innerHTML = next.filled
    next.button.setAttribute("aria-current", "page")
    if (play) motion.play(next.slot)
  }

  for (const [id, { button, slot, outline }] of Object.entries(tabs)) {
    slot.innerHTML = outline
    motion.bind(button, slot, id, { hover: false })
    button.addEventListener("click", () => select(id, { play: true }))
  }
  select(first)
  return { select, dispose: () => motion.dispose() }
}
```

- Stop the old icon first, then change both icons, then play. Do it in one task, so that no frame shows two selected tabs.
- Call `select(id)` without `play` when you load a page or restore a route. Focus, a new badge count and a click on the
  selected tab start nothing.
- A native `<button>` gives one `click` for a pointer, Enter and Space. Add no key handler.
- Put a badge beside the slot, not in it. The slot has only the icon.
- `play()` gives `null` with reduced motion or a hidden tab. The selected icon is already there. A `stop()` also drops a story that
  is still loading, so a late file cannot start on a tab that is no longer selected.

## Make a story readable at 16 px

Use these as design targets. In the 175-story snapshot, 18 stories fall outside the timing ranges below and the longest takes 940 ms. The plane starts in motion. The bubbles, sparkle and window fills still fade in.

- **Let the frame answer.** A check, plus or × that moves alone inside a ring or box is hard to see. Move the frame too, as one rigid part:
  0.4 to 0.6 units on each axis, 20 to 60 ms later, the way the mark pushes. In 14 icons the largest change went from 4–13% of the ink to 33–42%.
- **Draw added marks at the stroke of the icon** (2 units of 24), at full opacity. Let them grow. Do not fade them in or `scale()` them.
- **Start and stop at speed 0.** Reach the pose at 100 ms or later. A line that moves more than its own width in 10 ms flashes.
- **Keep a hover story at 600 to 850 ms,** or 300 to 460 ms when it holds an open state. For a shorter story, remove travel.

The package has no stories of its own. The players and stories of the website (`site/engine/`, `playSlot`) are not in the package.
[The animation skill](../skills/open-icon-animation/SKILL.md) has the full method, and
[selection motion](../skills/open-icon-animation/references/selection-motion.md) has four stories for a selected tab.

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
could not start. [LIMITS.md](LIMITS.md#errors) has the four codes and what to do about each.

`onError({ code, story, slot, cause })` gets every failure. `story` is `null` for an inline story, and `slot` is `null` for
`preload()`. When several icons wait for one file, each of them reports. If `onError` itself throws, that error goes to
`reportError()` and the runtime goes on.

Without `onError` the controller prints one `console.warn` for each code and story name, at most 50 in total.

These are not errors: `loadStory()` gives `null` or `undefined` (no story for this name), a load that the runtime cancelled,
reduced motion, a pause, and `dispose()`. `loadStory()` may call the controller itself. A `stop()` or `dispose()` in it aborts
the `signal` that it got, and `play()` then gives `null`.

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
- An `id` on your `<svg>` itself is on the copy too, so that a rule such as `#logo { color: red }` also styles the copy. For the
  time of the story the page has that id twice. `getElementById()` and `querySelector()` give your `<svg>`, which comes first.
- A `<style>` element inside your `<svg>` that uses an id, as a selector or in `url(#id)`, does not work in the copy. Use attributes.
- Someone who selects `slot > svg` during a story finds your hidden `<svg>` first, then the copy.

## Checks

```sh
node --test test/motion.test.mjs test/motion-host.test.mjs
node scripts/stress-motion.mjs --cycles 100 --icons 200 --json
```

`test/motion-host.test.mjs` plays 2,000 random sessions of host changes and stories against a plain model of the slot, with a
fixed seed, and checks each case in this file. The stress run counts timers, frames, observers and listeners that stay after 20,000 mounts. Both use a mock DOM.
