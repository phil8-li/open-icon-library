/**
 * Authored icon animation stories for all 175 glyphs in @phil8-li/open-icon-library.
 * Modularized by motion category for parallel hillclimbing.
 */

import { STORIES as containers } from "./stories/containers.mjs";
import { STORIES as directional } from "./stories/directional.mjs";
import { STORIES as drawing } from "./stories/drawing.mjs";
import { STORIES as gestures } from "./stories/gestures.mjs";
import { STORIES as mechanical } from "./stories/mechanical.mjs";
import { STORIES as rotational } from "./stories/rotational.mjs";
import { STORIES as signals } from "./stories/signals.mjs";
import { STORIES as tools } from "./stories/tools.mjs";

export const ICON_STORIES = {
  ...containers,
  ...directional,
  ...drawing,
  ...gestures,
  ...mechanical,
  ...rotational,
  ...signals,
  ...tools,
};
