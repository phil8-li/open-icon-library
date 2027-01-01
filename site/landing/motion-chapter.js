import { parseIconSvg } from "../catalog-meta.mjs";

export function init(chapter, icons, player, stories, reduce) {
  const says = chapter.querySelector("#motion-says");
  const caption = says.firstElementChild;
  // Only navigation responds to pointer entry. Other slots use explicit playback
  // but still get the player's visibility, offscreen and reduced-motion handling.
  function bind(slot, host = new EventTarget()) {
    const name = slot.querySelector("use").getAttribute("href").split("#icon-")[1];
    slot.querySelector("svg").replaceWith(parseIconSvg(icons.get(name).svg));
    player.bindHost(host, slot, name);
    return name;
  }

  // Preview Messages without making the first tap count as a repeat.
  const preview = chapter.querySelector("[data-preview]");
  let selected = () => {};
  for (const button of chapter.querySelectorAll(".rail button")) {
    const on = button.dataset.on;
    const label = button.lastChild;
    const off = label.data;
    const name = bind(button, on ? undefined : button);
    const explanation = button === preview ? caption.lastChild.data
      : ` — ${stories[name].says.replace(/\s*\(L-[^)]+\)|,? (?:and stays|staying) \w+ while hovered| while hovered/g, "")}`;
    const describe = () => {
      caption.firstElementChild.textContent = off;
      caption.lastChild.data = explanation;
    };
    const play = () => player.playSlot(button, { restart: false, releaseAfterHold: true });
    // A pressed button keeps the last frame of its story. With reduced motion,
    // or when the player stops the run, seek straight to that frame.
    let run;
    const keep = next => {
      if (!next || next === run) return;
      run = next;
      next.onDone(() => setTimeout(() => {
        if (run !== next || !next.holds || button.getAttribute("aria-pressed") !== "true") return;
        keep(player.seekSlot(button, Infinity));
      }));
    };
    const show = pressed => {
      if (pressed) keep(player.playSlot(button, { restart: false }) ?? player.seekSlot(button, Infinity));
      else if (run?.holds) run.release({ force: true });
      else player.stopSlot(button);
    };
    if (button === preview) selected = describe;
    button.disabled = false;
    button.setAttribute("aria-describedby", says.id);
    button.addEventListener("pointerenter", describe);
    button.addEventListener("pointerleave", () => selected());
    button.addEventListener("blur", () => selected());
    button.addEventListener("focus", () => {
      describe();
      if (!on && !button.matches(":active")) play();
    });
    button.addEventListener("click", () => {
      describe();
      selected = describe;
      if (on) {
        const pressed = button.getAttribute("aria-pressed") !== "true";
        button.setAttribute("aria-pressed", String(pressed));
        label.data = pressed ? on : off;
        show(pressed);
      } else {
        if (button.hasAttribute("aria-current")) return;
        preview.removeAttribute("data-preview");
        chapter.querySelector("[aria-current]")?.removeAttribute("aria-current");
        button.setAttribute("aria-current", "page");
        play();
      }
    });
  }

  const compare = chapter.querySelector("#compare-bells");
  const [plain, ringing] = compare.children;
  bind(ringing);
  function playBoth() {
    const run = player.playSlot(ringing);
    if (!run) return;
    // Both examples follow the same clock, including cancellation offscreen.
    const pulse = plain.querySelector("svg").animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }],
      { duration: run.duration, easing: "ease-in-out" },
    );
    pulse.pause();
    run.onTime(ms => { pulse.currentTime = ms; });
    run.onDone(() => pulse.cancel());
  }
  compare.addEventListener("click", playBoth);
  compare.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") playBoth();
  });

  const bar = chapter.querySelector(".transport");
  const [play, bell, scrub, time] = bar.children;
  bind(bell);
  let current;
  function render(ms, duration, state) {
    scrub.value = Math.round(ms);
    time.textContent = `${scrub.value} ms`;
    scrub.setAttribute("aria-valuetext", time.textContent);
    play.textContent = state === "running" ? "Pause" : "Play";
  }
  function follow(run) {
    if (!run || run === current) return;
    current = run;
    run.onTime(render);
    render(run.currentTime, run.duration, run.state);
    run.onDone(state => {
      current = null;
      render(state === "finished" ? run.duration : 0);
    });
  }
  play.addEventListener("click", () => {
    if (current?.state === "running") current.pause();
    else if (current && current.currentTime < current.duration) current.resume();
    else follow(player.playSlot(bell));
  });
  scrub.addEventListener("input", () => follow(player.seekSlot(bell, scrub.valueAsNumber)));
  const preference = () => { compare.disabled = play.disabled = scrub.disabled = reduce.matches; };
  preference();
  reduce.addEventListener("change", preference);
}
