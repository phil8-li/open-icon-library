# React Export Aliases and Migration Guide

Every glyph in `@phil8-li/open-icon-library` has one canonical kebab-case identifier (matching `svg/<name>.svg`, `sprite.svg` symbol `#icon-<name>`, and `icons.json`). In `@phil8-li/open-icon-library/react`, `aliases[0]` is the **primary export**; any additional exports are **legacy compatibility aliases** bound to the exact same component reference (`Legacy === Primary`).

> `inventory.json` is the dynamic source of truth for aliases (`aliases.<ExportName> -> { icon, canonical, legacy }`). Whenever exports are added or changed, run `node scripts/build-inventory.mjs` and `node tools/aeo-gen.mjs` to refresh the inventory and tables.

## Migration guidance

- **Prefer the primary export** in new code so imports match the canonical symbol (`Search` instead of `SearchIcon`, `Folder` instead of `FolderTreeIcon`, `Settings` instead of `SettingsIcon`).
- **Existing legacy imports keep working** with zero bundle duplication because every legacy alias re-exports the exact same component object (`SearchIcon === Search`).
- **No breaking rename required immediately:** migrate incrementally per file, or drive an automated codemod directly from `inventory.json#aliases` by replacing every entry where `legacy === true` with `canonical`.
- **Full 3-way parity:** all 8 `source-*` glyphs now ship as React exports (`SourceAppArtifactIcon` .. `SourceWikiIcon`) and per-icon subpath modules (`./icons/source-*`) in addition to `svg/` and `#icon-source-*` sprite symbols.
- **Direct per-icon imports:** consumers that want zero barrel parsing in unbundled ESM or dynamic `import()` can import `@phil8-li/open-icon-library/icons/<name>` (both default and named exports are typed via `icons/<name>.d.mts`).

```tsx
// Before (legacy alias — still supported)
import { ArrowRightIcon, FolderTreeIcon, SearchIcon } from "@phil8-li/open-icon-library/react"

// After (primary export)
import { ArrowRight, Folder, Search } from "@phil8-li/open-icon-library/react"
```

<!-- AEO:ALIASES:START -->
Current manifest summary (`inventory.json`, schema v1): **182** canonical glyphs, **182** with React exports (**100%** 3-way parity across SVG, sprite, and React), **215** total React exports (**33** legacy aliases), and **0** SVG/sprite-only glyphs. Direct per-icon subpath imports (`@phil8-li/open-icon-library/icons/<name>`) are available for all 182 glyphs alongside the `@phil8-li/open-icon-library/react` barrel.

## Legacy aliases (33 glyphs, 33 aliases)

| Canonical glyph | Primary export | Legacy alias | Suggested migration |
| --- | --- | --- | --- |
| `arrow-right` | `ArrowRight` | `ArrowRightIcon` | Replace `ArrowRightIcon` with `ArrowRight` |
| `bar-chart-3` | `BarChart3` | `BarChart3Icon` | Replace `BarChart3Icon` with `BarChart3` |
| `book-open` | `BookOpen` | `BookOpenIcon` | Replace `BookOpenIcon` with `BookOpen` |
| `check` | `Check` | `CheckIcon` | Replace `CheckIcon` with `Check` |
| `chevron-down` | `ChevronDown` | `ChevronDownIcon` | Replace `ChevronDownIcon` with `ChevronDown` |
| `chevron-left` | `ChevronLeft` | `ChevronLeftIcon` | Replace `ChevronLeftIcon` with `ChevronLeft` |
| `chevron-right` | `ChevronRight` | `ChevronRightIcon` | Replace `ChevronRightIcon` with `ChevronRight` |
| `clapperboard` | `Clapperboard` | `ClapperboardIcon` | Replace `ClapperboardIcon` with `Clapperboard` |
| `clock` | `Clock` | `ClockIcon` | Replace `ClockIcon` with `Clock` |
| `compass` | `Compass` | `CompassIcon` | Replace `CompassIcon` with `Compass` |
| `copy` | `Copy` | `CopyIcon` | Replace `CopyIcon` with `Copy` |
| `external-link` | `ExternalLink` | `ExternalLinkIcon` | Replace `ExternalLinkIcon` with `ExternalLink` |
| `file-text` | `FileText` | `FileTextIcon` | Replace `FileTextIcon` with `FileText` |
| `folder` | `Folder` | `FolderTreeIcon` | Renamed concept: replace `FolderTreeIcon` with `Folder` |
| `git-fork` | `GitFork` | `GitForkIcon` | Replace `GitForkIcon` with `GitFork` |
| `info` | `Info` | `InfoIcon` | Replace `InfoIcon` with `Info` |
| `link-2` | `Link2` | `Link2Icon` | Replace `Link2Icon` with `Link2` |
| `list-checks` | `ListChecks` | `ListChecksIcon` | Replace `ListChecksIcon` with `ListChecks` |
| `loader-circle` | `LoaderCircle` | `LoaderCircleIcon` | Replace `LoaderCircleIcon` with `LoaderCircle` |
| `panel-right` | `PanelRight` | `PanelRightIcon` | Replace `PanelRightIcon` with `PanelRight` |
| `pencil` | `Pencil` | `PencilIcon` | Replace `PencilIcon` with `Pencil` |
| `play` | `Play` | `PlayIcon` | Replace `PlayIcon` with `Play` |
| `plus` | `Plus` | `PlusIcon` | Replace `PlusIcon` with `Plus` |
| `qr-code` | `QrCode` | `QrCodeIcon` | Replace `QrCodeIcon` with `QrCode` |
| `rotate-ccw` | `RotateCcw` | `RotateCcwIcon` | Replace `RotateCcwIcon` with `RotateCcw` |
| `search` | `Search` | `SearchIcon` | Replace `SearchIcon` with `Search` |
| `settings` | `Settings` | `SettingsIcon` | Replace `SettingsIcon` with `Settings` |
| `shield-check` | `ShieldCheck` | `ShieldCheckIcon` | Replace `ShieldCheckIcon` with `ShieldCheck` |
| `smartphone` | `Smartphone` | `SmartphoneIcon` | Replace `SmartphoneIcon` with `Smartphone` |
| `sparkles` | `Sparkles` | `SparklesIcon` | Replace `SparklesIcon` with `Sparkles` |
| `trash-2` | `Trash2` | `Trash2Icon` | Replace `Trash2Icon` with `Trash2` |
| `users` | `Users` | `UsersIcon` | Replace `UsersIcon` with `Users` |
| `x` | `X` | `XIcon` | Replace `XIcon` with `X` |

## Complete glyph-to-export table (182 glyphs)

| Canonical glyph | Set | Source | Sprite ID | Primary export | Legacy aliases | RTL |
| --- | --- | --- | --- | --- | --- | --- |
| `aperture` | core | authored | `#icon-aperture` | `Aperture` | — | no |
| `archive` | core | authored | `#icon-archive` | `ArchiveIcon` | — | no |
| `arrow-left` | core | authored | `#icon-arrow-left` | `ArrowLeft` | — | yes |
| `arrow-right` | core | authored | `#icon-arrow-right` | `ArrowRight` | `ArrowRightIcon` | yes |
| `arrow-up` | core | authored | `#icon-arrow-up` | `ArrowUp` | — | no |
| `arrow-up-right` | core | authored | `#icon-arrow-up-right` | `ArrowUpRight` | — | yes |
| `assistant-monogram-cc` | product | authored | `#icon-assistant-monogram-cc` | `AssistantMonogramCcIcon` | — | no |
| `assistant-monogram-g` | product | authored | `#icon-assistant-monogram-g` | `AssistantMonogramGIcon` | — | no |
| `assistant-monogram-m` | product | authored | `#icon-assistant-monogram-m` | `AssistantMonogramMIcon` | — | no |
| `at-sign` | core | authored | `#icon-at-sign` | `AtSign` | — | no |
| `bar-chart-3` | core | authored | `#icon-bar-chart-3` | `BarChart3` | `BarChart3Icon` | no |
| `bell` | core | authored | `#icon-bell` | `Bell` | — | no |
| `blocks` | core | authored | `#icon-blocks` | `BlocksIcon` | — | no |
| `bold` | core | authored | `#icon-bold` | `Bold` | — | no |
| `book-open` | lucide | lucide | `#icon-book-open` | `BookOpen` | `BookOpenIcon` | no |
| `bookmark` | core | authored | `#icon-bookmark` | `Bookmark` | — | no |
| `bot` | core | authored | `#icon-bot` | `Bot` | — | no |
| `brain-circuit` | lucide | lucide | `#icon-brain-circuit` | `BrainCircuitIcon` | — | no |
| `briefcase` | core | authored | `#icon-briefcase` | `Briefcase` | — | no |
| `bug` | core | authored | `#icon-bug` | `Bug` | — | no |
| `building-2` | core | authored | `#icon-building-2` | `Building2Icon` | — | no |
| `calendar` | core | authored | `#icon-calendar` | `CalendarIcon` | — | no |
| `chat-collapse` | product | authored | `#icon-chat-collapse` | `ChatCollapseIcon` | — | yes |
| `chat-expand` | product | authored | `#icon-chat-expand` | `ChatExpandIcon` | — | yes |
| `check` | core | authored | `#icon-check` | `Check` | `CheckIcon` | no |
| `chevron-down` | core | authored | `#icon-chevron-down` | `ChevronDown` | `ChevronDownIcon` | no |
| `chevron-left` | core | authored | `#icon-chevron-left` | `ChevronLeft` | `ChevronLeftIcon` | yes |
| `chevron-right` | core | authored | `#icon-chevron-right` | `ChevronRight` | `ChevronRightIcon` | yes |
| `chevrons-up-down` | core | authored | `#icon-chevrons-up-down` | `ChevronsUpDownIcon` | — | no |
| `circle-alert` | core | authored | `#icon-circle-alert` | `CircleAlert` | — | no |
| `circle-check` | core | authored | `#icon-circle-check` | `CircleCheck` | — | no |
| `circle-dot` | lucide | lucide | `#icon-circle-dot` | `CircleDot` | — | no |
| `circle-help` | lucide | lucide | `#icon-circle-help` | `CircleHelp` | — | no |
| `circle-stop` | core | authored | `#icon-circle-stop` | `CircleStop` | — | no |
| `circle-x` | core | authored | `#icon-circle-x` | `CircleX` | — | no |
| `clapperboard` | core | authored | `#icon-clapperboard` | `Clapperboard` | `ClapperboardIcon` | no |
| `clipboard-check` | core | authored | `#icon-clipboard-check` | `ClipboardCheckIcon` | — | no |
| `clock` | core | authored | `#icon-clock` | `Clock` | `ClockIcon` | no |
| `code-2` | lucide | lucide | `#icon-code-2` | `Code2` | — | no |
| `columns-2` | core | authored | `#icon-columns-2` | `Columns2` | — | yes |
| `compass` | lucide | lucide | `#icon-compass` | `Compass` | `CompassIcon` | no |
| `contact-round` | core | authored | `#icon-contact-round` | `ContactRound` | — | no |
| `content-quote` | foundation | authored | `#icon-content-quote` | `ContentQuoteIcon` | — | yes |
| `copy` | core | authored | `#icon-copy` | `Copy` | `CopyIcon` | no |
| `corner-down-left` | lucide | lucide | `#icon-corner-down-left` | `CornerDownLeft` | — | yes |
| `corner-radius` | foundation | authored | `#icon-corner-radius` | `CornerRadiusIcon` | — | no |
| `corner-up-left` | core | authored | `#icon-corner-up-left` | `CornerUpLeft` | — | yes |
| `disclosure-caret` | product | authored | `#icon-disclosure-caret` | `DisclosureCaretIcon` | — | yes |
| `download-chevron` | product | authored | `#icon-download-chevron` | `DownloadChevronIcon` | — | yes |
| `download-shield` | product | authored | `#icon-download-shield` | `DownloadShieldIcon` | — | no |
| `easing-curve` | foundation | authored | `#icon-easing-curve` | `EasingCurveIcon` | — | no |
| `ellipsis` | core | authored | `#icon-ellipsis` | `Ellipsis` | — | no |
| `external-link` | core | authored | `#icon-external-link` | `ExternalLink` | `ExternalLinkIcon` | yes |
| `eye` | core | authored | `#icon-eye` | `EyeIcon` | — | no |
| `file` | core | authored | `#icon-file` | `FileIcon` | — | no |
| `file-code-2` | core | authored | `#icon-file-code-2` | `FileCode2Icon` | — | no |
| `file-pen` | core | authored | `#icon-file-pen` | `FilePen` | — | no |
| `file-text` | core | authored | `#icon-file-text` | `FileText` | `FileTextIcon` | yes |
| `file-x-2` | core | authored | `#icon-file-x-2` | `FileX2` | — | no |
| `flag` | core | authored | `#icon-flag` | `FlagIcon` | — | no |
| `flask-conical` | lucide | lucide | `#icon-flask-conical` | `FlaskConicalIcon` | — | no |
| `folder` | core | authored | `#icon-folder` | `Folder` | `FolderTreeIcon` | no |
| `folder-open` | product | authored | `#icon-folder-open` | `FolderOpenIcon` | — | no |
| `folder-plus` | core | authored | `#icon-folder-plus` | `FolderPlusIcon` | — | no |
| `gauge` | lucide | lucide | `#icon-gauge` | `Gauge` | — | no |
| `git-branch` | core | authored | `#icon-git-branch` | `GitBranch` | — | no |
| `git-fork` | core | authored | `#icon-git-fork` | `GitFork` | `GitForkIcon` | no |
| `git-pull-request` | core | authored | `#icon-git-pull-request` | `GitPullRequest` | — | no |
| `globe` | core | authored | `#icon-globe` | `Globe` | — | no |
| `grip` | lucide | lucide | `#icon-grip` | `GripIcon` | — | no |
| `hammer` | core | authored | `#icon-hammer` | `HammerIcon` | — | no |
| `hand` | core | authored | `#icon-hand` | `Hand` | — | no |
| `heart` | core | authored | `#icon-heart` | `Heart` | — | no |
| `history` | core | authored | `#icon-history` | `History` | — | no |
| `home` | core | authored | `#icon-home` | `Home` | — | no |
| `icon-keyline` | foundation | authored | `#icon-icon-keyline` | `IconKeylineIcon` | — | no |
| `image` | core | authored | `#icon-image` | `Image` | — | no |
| `info` | lucide | lucide | `#icon-info` | `Info` | `InfoIcon` | no |
| `invite-person` | core | lucide | `#icon-invite-person` | `InvitePersonIcon` | — | no |
| `italic` | core | authored | `#icon-italic` | `Italic` | — | no |
| `keyboard-hide` | core | authored | `#icon-keyboard-hide` | `KeyboardHide` | — | no |
| `layers` | lucide | lucide | `#icon-layers` | `LayersIcon` | — | no |
| `layers-3` | core | authored | `#icon-layers-3` | `Layers3` | — | no |
| `layout-template` | core | authored | `#icon-layout-template` | `LayoutTemplate` | — | yes |
| `lightbulb` | core | authored | `#icon-lightbulb` | `Lightbulb` | — | no |
| `link-2` | core | authored | `#icon-link-2` | `Link2` | `Link2Icon` | no |
| `list-checks` | core | authored | `#icon-list-checks` | `ListChecks` | `ListChecksIcon` | no |
| `list-collapse` | core | authored | `#icon-list-collapse` | `ListCollapseIcon` | — | no |
| `loader-circle` | core | authored | `#icon-loader-circle` | `LoaderCircle` | `LoaderCircleIcon` | no |
| `lock` | core | authored | `#icon-lock` | `Lock` | — | no |
| `mac-app-download` | product | authored | `#icon-mac-app-download` | `MacAppDownloadIcon` | — | no |
| `mail` | core | authored | `#icon-mail` | `Mail` | — | no |
| `map` | core | authored | `#icon-map` | `MapIcon` | — | no |
| `map-pin` | core | authored | `#icon-map-pin` | `MapPin` | — | no |
| `menu` | core | authored | `#icon-menu` | `Menu` | — | no |
| `message-circle` | core | authored | `#icon-message-circle` | `MessageCircle` | — | no |
| `microphone` | core | lucide | `#icon-microphone` | `VoiceIcon` | — | no |
| `minus` | core | authored | `#icon-minus` | `Minus` | — | no |
| `minus-circle` | lucide | lucide | `#icon-minus-circle` | `MinusCircle` | — | no |
| `moon` | core | authored | `#icon-moon` | `Moon` | — | no |
| `move` | lucide | lucide | `#icon-move` | `MoveIcon` | — | no |
| `music-2` | core | authored | `#icon-music-2` | `Music2` | — | no |
| `overview-grid` | core | authored | `#icon-overview-grid` | `OverviewGridIcon` | — | no |
| `palette` | lucide | lucide | `#icon-palette` | `PaletteIcon` | — | no |
| `panel-left` | core | authored | `#icon-panel-left` | `PanelLeftIcon` | — | yes |
| `panel-left-open` | product | authored | `#icon-panel-left-open` | `PanelLeftOpenIcon` | — | yes |
| `panel-right` | core | authored | `#icon-panel-right` | `PanelRight` | `PanelRightIcon` | yes |
| `panel-right-open` | product | authored | `#icon-panel-right-open` | `PanelRightOpenIcon` | — | yes |
| `panel-top-open` | core | authored | `#icon-panel-top-open` | `PanelTopOpenIcon` | — | no |
| `paper-plane` | core | authored | `#icon-paper-plane` | `PaperPlaneIcon` | — | yes |
| `paper-plane-filled` | lucide | lucide | `#icon-paper-plane-filled` | `PaperPlaneFilledIcon` | — | yes |
| `paperclip` | lucide | lucide | `#icon-paperclip` | `Paperclip` | — | no |
| `pause` | core | authored | `#icon-pause` | `Pause` | — | no |
| `pen-tool` | core | authored | `#icon-pen-tool` | `PenToolIcon` | — | no |
| `pencil` | core | authored | `#icon-pencil` | `Pencil` | `PencilIcon` | no |
| `phone` | core | authored | `#icon-phone` | `Phone` | — | no |
| `pin` | core | authored | `#icon-pin` | `PinIcon` | — | no |
| `pin-filled` | product | authored | `#icon-pin-filled` | `PinFilledIcon` | — | no |
| `pin-off` | core | authored | `#icon-pin-off` | `PinOffIcon` | — | no |
| `play` | core | authored | `#icon-play` | `Play` | `PlayIcon` | no |
| `play-circle` | core | authored | `#icon-play-circle` | `PlayCircle` | — | no |
| `plus` | core | authored | `#icon-plus` | `Plus` | `PlusIcon` | no |
| `power` | core | authored | `#icon-power` | `Power` | — | no |
| `presentation` | core | authored | `#icon-presentation` | `PresentationIcon` | — | no |
| `project-command` | product | authored | `#icon-project-command` | `ProjectCommandIcon` | — | no |
| `qr-code` | core | authored | `#icon-qr-code` | `QrCode` | `QrCodeIcon` | no |
| `redo` | core | authored | `#icon-redo` | `Redo` | — | no |
| `refresh-cw` | core | authored | `#icon-refresh-cw` | `RefreshCw` | — | no |
| `rotate-ccw` | core | authored | `#icon-rotate-ccw` | `RotateCcw` | `RotateCcwIcon` | no |
| `route` | lucide | lucide | `#icon-route` | `Route` | — | no |
| `rows-3` | core | authored | `#icon-rows-3` | `Rows3` | — | no |
| `save` | core | authored | `#icon-save` | `Save` | — | no |
| `search` | core | authored | `#icon-search` | `Search` | `SearchIcon` | no |
| `settings` | core | authored | `#icon-settings` | `Settings` | `SettingsIcon` | no |
| `share` | core | authored | `#icon-share` | `Share` | — | no |
| `shared-space` | product | authored | `#icon-shared-space` | `SharedSpaceIcon` | — | no |
| `shield-alert` | core | authored | `#icon-shield-alert` | `ShieldAlert` | — | no |
| `shield-check` | lucide | lucide | `#icon-shield-check` | `ShieldCheck` | `ShieldCheckIcon` | no |
| `sign-in-door` | core | authored | `#icon-sign-in-door` | `SignInDoorIcon` | — | yes |
| `sliders` | core | lucide | `#icon-sliders` | `SlidersIcon` | — | no |
| `sliders-horizontal` | core | authored | `#icon-sliders-horizontal` | `SlidersHorizontal` | — | no |
| `smartphone` | core | authored | `#icon-smartphone` | `Smartphone` | `SmartphoneIcon` | no |
| `smile` | core | authored | `#icon-smile` | `Smile` | — | no |
| `smile-plus` | core | authored | `#icon-smile-plus` | `SmilePlus` | — | no |
| `source-app-artifact` | product | authored | `#icon-source-app-artifact` | `SourceAppArtifactIcon` | — | no |
| `source-app-doc` | product | authored | `#icon-source-app-doc` | `SourceAppDocIcon` | — | yes |
| `source-dashboard` | product | authored | `#icon-source-dashboard` | `SourceDashboardIcon` | — | yes |
| `source-diff` | product | authored | `#icon-source-diff` | `SourceDiffIcon` | — | no |
| `source-experiment` | product | authored | `#icon-source-experiment` | `SourceExperimentIcon` | — | no |
| `source-link` | product | authored | `#icon-source-link` | `SourceLinkIcon` | — | no |
| `source-visualization` | product | authored | `#icon-source-visualization` | `SourceVisualizationIcon` | — | no |
| `source-wiki` | product | authored | `#icon-source-wiki` | `SourceWikiIcon` | — | no |
| `spacing-gap` | foundation | authored | `#icon-spacing-gap` | `SpacingGapIcon` | — | no |
| `sparkles` | core | authored | `#icon-sparkles` | `Sparkles` | `SparklesIcon` | no |
| `square` | core | authored | `#icon-square` | `Square` | — | no |
| `square-pen` | core | authored | `#icon-square-pen` | `SquarePen` | — | no |
| `square-plus` | lucide | lucide | `#icon-square-plus` | `SquarePlusIcon` | — | no |
| `star` | core | authored | `#icon-star` | `StarIcon` | — | no |
| `star-filled` | product | authored | `#icon-star-filled` | `StarFilledIcon` | — | no |
| `stop` | core | authored | `#icon-stop` | `Stop` | — | no |
| `sun` | lucide | lucide | `#icon-sun` | `Sun` | — | no |
| `system-appearance` | product | authored | `#icon-system-appearance` | `SystemAppearanceIcon` | — | no |
| `table-2` | core | authored | `#icon-table-2` | `Table2Icon` | — | yes |
| `target` | lucide | lucide | `#icon-target` | `TargetIcon` | — | no |
| `task-inline-check` | product | authored | `#icon-task-inline-check` | `TaskInlineCheckIcon` | — | no |
| `task-selection-check` | product | authored | `#icon-task-selection-check` | `TaskSelectionCheckIcon` | — | no |
| `theme-contrast` | foundation | authored | `#icon-theme-contrast` | `ThemeContrastIcon` | — | no |
| `thumbs-down` | lucide | lucide | `#icon-thumbs-down` | `ThumbsDown` | — | no |
| `thumbs-up` | lucide | lucide | `#icon-thumbs-up` | `ThumbsUp` | — | no |
| `trash-2` | core | authored | `#icon-trash-2` | `Trash2` | `Trash2Icon` | no |
| `triangle-alert` | core | authored | `#icon-triangle-alert` | `TriangleAlert` | — | no |
| `type-scale` | foundation | authored | `#icon-type-scale` | `TypeScaleIcon` | — | no |
| `ui-text-scale` | foundation | authored | `#icon-ui-text-scale` | `UiTextScaleIcon` | — | yes |
| `unplug` | lucide | lucide | `#icon-unplug` | `Unplug` | — | no |
| `upload-cloud` | core | authored | `#icon-upload-cloud` | `UploadCloudIcon` | — | no |
| `users` | core | authored | `#icon-users` | `Users` | `UsersIcon` | no |
| `viewport-resize` | foundation | authored | `#icon-viewport-resize` | `ViewportResizeIcon` | — | no |
| `wand-2` | core | authored | `#icon-wand-2` | `Wand2` | — | no |
| `waveform` | core | authored | `#icon-waveform` | `Waveform` | — | no |
| `wifi-off` | lucide | lucide | `#icon-wifi-off` | `WifiOff` | — | no |
| `workspace-folder` | product | authored | `#icon-workspace-folder` | `WorkspaceFolderIcon` | — | no |
| `x` | core | authored | `#icon-x` | `X` | `XIcon` | no |
<!-- AEO:ALIASES:END -->
