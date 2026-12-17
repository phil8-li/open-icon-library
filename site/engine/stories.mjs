/**
 * Authored icon animation stories for all 175 glyphs in @phil8-li/open-icon-library.
 * Constructed via a validating merge that catches duplicate story keys and missing metadata.
 */

import { STORIES as containers } from "./stories/containers.mjs";
import { STORIES as directional } from "./stories/directional.mjs";
import { STORIES as drawing } from "./stories/drawing.mjs";
import { STORIES as gestures } from "./stories/gestures.mjs";
import { STORIES as mechanical } from "./stories/mechanical.mjs";
import { STORIES as rotational } from "./stories/rotational.mjs";
import { STORIES as signals } from "./stories/signals.mjs";
import { STORIES as tools } from "./stories/tools.mjs";

const STORY_GROUPS = [
  ["containers", containers],
  ["directional", directional],
  ["drawing", drawing],
  ["gestures", gestures],
  ["mechanical", mechanical],
  ["rotational", rotational],
  ["signals", signals],
  ["tools", tools],
];

import { MOTION_CLASSES } from "./story-builders.mjs";

const VALID_CLASSES = new Set(MOTION_CLASSES.map((c) => c.id));

function validateStory(name, story, groupName) {
  if (!story || typeof story !== "object") {
    throw new Error(`Invalid story object for "${name}" in ${groupName}`);
  }
  if (![1, 2, 3].includes(story.rung)) {
    throw new Error(`Invalid rung "${story.rung}" on "${name}"`);
  }
  if (typeof story.means !== "string" || !story.means.trim()) {
    throw new Error(`Missing means on "${name}"`);
  }
  if (typeof story.says !== "string" || !story.says.trim()) {
    throw new Error(`Missing says on "${name}"`);
  }
  if (typeof story.holds !== "boolean") {
    throw new Error(`Missing boolean holds on "${name}"`);
  }
  if (!VALID_CLASSES.has(story.motionClass)) {
    throw new Error(`Invalid motionClass "${story.motionClass}" on "${name}"`);
  }
  if (typeof story.animate !== "function") {
    throw new Error(`Missing animate(svg, ctx) function on "${name}"`);
  }
  if (typeof story.duration !== "number" || !Number.isFinite(story.duration) || story.duration <= 0) {
    throw new Error(`Invalid duration "${story.duration}" on "${name}"`);
  }
}

const registry = {};
for (const [groupName, group] of STORY_GROUPS) {
  for (const [name, story] of Object.entries(group)) {
    if (Object.prototype.hasOwnProperty.call(registry, name)) {
      throw new Error(`Duplicate icon animation story "${name}" (also defined in ${groupName})`);
    }
    validateStory(name, story, groupName);
    registry[name] = story;
  }
}

export const ICON_STORIES = Object.freeze(registry);
