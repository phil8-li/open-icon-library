import { createElement, forwardRef } from "react"
import * as drawings from "./drawings.mjs"

function renderNode([tag, attributes, children], key, scale) {
  const strokeWidth = attributes.strokeWidth
  const stroke = strokeWidth === undefined ? {} : { strokeWidth: Number(strokeWidth) * scale }
  return createElement(tag, { ...attributes, ...stroke, key }, children.map((child, index) => renderNode(child, index, scale)))
}

function createIcon(name, [master, compact]) {
  const Icon = forwardRef(function OpenIcon({
    size = 24, strokeWidth, absoluteStrokeWidth = false, children, ...props
  }, ref) {
    const [attributes, nodes] = compact && Number(size) <= 16 ? compact : master
    const nativeStroke = Number(attributes.strokeWidth ?? 2)
    const requestedStroke = strokeWidth ?? nativeStroke
    const viewBoxWidth = Number(attributes.viewBox?.split(/\s+/)[2] ?? 24)
    const effectiveStroke = absoluteStrokeWidth && Number(size) > 0
      ? Number(requestedStroke) * viewBoxWidth / Number(size)
      : requestedStroke
    const aria = children == null && !Object.keys(props).some(key => key.startsWith("aria-") || key === "role" || key === "title")
      ? { "aria-hidden": true } : {}
    return createElement("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      ...attributes, ...aria, width: size, height: size,
      ...(attributes.strokeWidth ? { strokeWidth: effectiveStroke } : {}),
      ...props, ref,
    }, nodes.map((node, index) => renderNode(node, index, Number(effectiveStroke) / nativeStroke)), children)
  })
  Icon.displayName = name
  return Icon
}

export const Aperture = /* @__PURE__ */ createIcon("aperture", drawings.drawingAperture)
export const ArchiveIcon = /* @__PURE__ */ createIcon("archive", drawings.drawingArchive)
export const ArrowLeft = /* @__PURE__ */ createIcon("arrow-left", drawings.drawingArrowLeft)
export const ArrowRight = /* @__PURE__ */ createIcon("arrow-right", drawings.drawingArrowRight)
export const ArrowRightIcon = ArrowRight
export const ArrowUp = /* @__PURE__ */ createIcon("arrow-up", drawings.drawingArrowUp)
export const ArrowUpRight = /* @__PURE__ */ createIcon("arrow-up-right", drawings.drawingArrowUpRight)
export const AtSign = /* @__PURE__ */ createIcon("at-sign", drawings.drawingAtSign)
export const BarChart3 = /* @__PURE__ */ createIcon("bar-chart-3", drawings.drawingBarChart3)
export const BarChart3Icon = BarChart3
export const Bell = /* @__PURE__ */ createIcon("bell", drawings.drawingBell)
export const BlocksIcon = /* @__PURE__ */ createIcon("blocks", drawings.drawingBlocks)
export const BookOpen = /* @__PURE__ */ createIcon("book-open", drawings.drawingBookOpen)
export const BookOpenIcon = BookOpen
export const Bookmark = /* @__PURE__ */ createIcon("bookmark", drawings.drawingBookmark)
export const Bot = /* @__PURE__ */ createIcon("bot", drawings.drawingBot)
export const BrainCircuitIcon = /* @__PURE__ */ createIcon("brain-circuit", drawings.drawingBrainCircuit)
export const Briefcase = /* @__PURE__ */ createIcon("briefcase", drawings.drawingBriefcase)
export const Bug = /* @__PURE__ */ createIcon("bug", drawings.drawingBug)
export const Building2Icon = /* @__PURE__ */ createIcon("building-2", drawings.drawingBuilding2)
export const CalendarIcon = /* @__PURE__ */ createIcon("calendar", drawings.drawingCalendar)
export const Check = /* @__PURE__ */ createIcon("check", drawings.drawingCheck)
export const CheckIcon = Check
export const ChevronDown = /* @__PURE__ */ createIcon("chevron-down", drawings.drawingChevronDown)
export const ChevronDownIcon = ChevronDown
export const ChevronLeft = /* @__PURE__ */ createIcon("chevron-left", drawings.drawingChevronLeft)
export const ChevronLeftIcon = ChevronLeft
export const ChevronRight = /* @__PURE__ */ createIcon("chevron-right", drawings.drawingChevronRight)
export const ChevronRightIcon = ChevronRight
export const ChevronsUpDownIcon = /* @__PURE__ */ createIcon("chevrons-up-down", drawings.drawingChevronsUpDown)
export const CircleAlert = /* @__PURE__ */ createIcon("circle-alert", drawings.drawingCircleAlert)
export const CircleCheck = /* @__PURE__ */ createIcon("circle-check", drawings.drawingCircleCheck)
export const CircleDot = /* @__PURE__ */ createIcon("circle-dot", drawings.drawingCircleDot)
export const CircleHelp = /* @__PURE__ */ createIcon("circle-help", drawings.drawingCircleHelp)
export const CircleStop = /* @__PURE__ */ createIcon("circle-stop", drawings.drawingCircleStop)
export const CircleX = /* @__PURE__ */ createIcon("circle-x", drawings.drawingCircleX)
export const Clapperboard = /* @__PURE__ */ createIcon("clapperboard", drawings.drawingClapperboard)
export const ClapperboardIcon = Clapperboard
export const ClipboardCheckIcon = /* @__PURE__ */ createIcon("clipboard-check", drawings.drawingClipboardCheck)
export const Clock = /* @__PURE__ */ createIcon("clock", drawings.drawingClock)
export const ClockIcon = Clock
export const Code2 = /* @__PURE__ */ createIcon("code-2", drawings.drawingCode2)
export const Columns2 = /* @__PURE__ */ createIcon("columns-2", drawings.drawingColumns2)
export const Compass = /* @__PURE__ */ createIcon("compass", drawings.drawingCompass)
export const CompassIcon = Compass
export const ContactRound = /* @__PURE__ */ createIcon("contact-round", drawings.drawingContactRound)
export const ContentQuoteIcon = /* @__PURE__ */ createIcon("content-quote", drawings.drawingContentQuote)
export const Copy = /* @__PURE__ */ createIcon("copy", drawings.drawingCopy)
export const CopyIcon = Copy
export const CornerDownLeft = /* @__PURE__ */ createIcon("corner-down-left", drawings.drawingCornerDownLeft)
export const CornerRadiusIcon = /* @__PURE__ */ createIcon("corner-radius", drawings.drawingCornerRadius)
export const CornerUpLeft = /* @__PURE__ */ createIcon("corner-up-left", drawings.drawingCornerUpLeft)
export const DisclosureCaretIcon = /* @__PURE__ */ createIcon("disclosure-caret", drawings.drawingDisclosureCaret)
export const EasingCurveIcon = /* @__PURE__ */ createIcon("easing-curve", drawings.drawingEasingCurve)
export const Ellipsis = /* @__PURE__ */ createIcon("ellipsis", drawings.drawingEllipsis)
export const ExternalLink = /* @__PURE__ */ createIcon("external-link", drawings.drawingExternalLink)
export const ExternalLinkIcon = ExternalLink
export const EyeIcon = /* @__PURE__ */ createIcon("eye", drawings.drawingEye)
export const FileIcon = /* @__PURE__ */ createIcon("file", drawings.drawingFile)
export const FileCode2Icon = /* @__PURE__ */ createIcon("file-code-2", drawings.drawingFileCode2)
export const FilePen = /* @__PURE__ */ createIcon("file-pen", drawings.drawingFilePen)
export const FileText = /* @__PURE__ */ createIcon("file-text", drawings.drawingFileText)
export const FileTextIcon = FileText
export const FileX2 = /* @__PURE__ */ createIcon("file-x-2", drawings.drawingFileX2)
export const FlagIcon = /* @__PURE__ */ createIcon("flag", drawings.drawingFlag)
export const FlaskConicalIcon = /* @__PURE__ */ createIcon("flask-conical", drawings.drawingFlaskConical)
export const Folder = /* @__PURE__ */ createIcon("folder", drawings.drawingFolder)
export const FolderTreeIcon = Folder
export const FolderOpenIcon = /* @__PURE__ */ createIcon("folder-open", drawings.drawingFolderOpen)
export const FolderPlusIcon = /* @__PURE__ */ createIcon("folder-plus", drawings.drawingFolderPlus)
export const Gauge = /* @__PURE__ */ createIcon("gauge", drawings.drawingGauge)
export const GitBranch = /* @__PURE__ */ createIcon("git-branch", drawings.drawingGitBranch)
export const GitFork = /* @__PURE__ */ createIcon("git-fork", drawings.drawingGitFork)
export const GitForkIcon = GitFork
export const GitPullRequest = /* @__PURE__ */ createIcon("git-pull-request", drawings.drawingGitPullRequest)
export const Globe = /* @__PURE__ */ createIcon("globe", drawings.drawingGlobe)
export const GripIcon = /* @__PURE__ */ createIcon("grip", drawings.drawingGrip)
export const HammerIcon = /* @__PURE__ */ createIcon("hammer", drawings.drawingHammer)
export const Hand = /* @__PURE__ */ createIcon("hand", drawings.drawingHand)
export const Heart = /* @__PURE__ */ createIcon("heart", drawings.drawingHeart)
export const History = /* @__PURE__ */ createIcon("history", drawings.drawingHistory)
export const Home = /* @__PURE__ */ createIcon("home", drawings.drawingHome)
export const IconKeylineIcon = /* @__PURE__ */ createIcon("icon-keyline", drawings.drawingIconKeyline)
export const Image = /* @__PURE__ */ createIcon("image", drawings.drawingImage)
export const Info = /* @__PURE__ */ createIcon("info", drawings.drawingInfo)
export const InfoIcon = Info
export const InvitePersonIcon = /* @__PURE__ */ createIcon("invite-person", drawings.drawingInvitePerson)
export const LayersIcon = /* @__PURE__ */ createIcon("layers", drawings.drawingLayers)
export const Layers3 = /* @__PURE__ */ createIcon("layers-3", drawings.drawingLayers3)
export const LayoutTemplate = /* @__PURE__ */ createIcon("layout-template", drawings.drawingLayoutTemplate)
export const Lightbulb = /* @__PURE__ */ createIcon("lightbulb", drawings.drawingLightbulb)
export const Link2 = /* @__PURE__ */ createIcon("link-2", drawings.drawingLink2)
export const Link2Icon = Link2
export const ListChecks = /* @__PURE__ */ createIcon("list-checks", drawings.drawingListChecks)
export const ListChecksIcon = ListChecks
export const ListCollapseIcon = /* @__PURE__ */ createIcon("list-collapse", drawings.drawingListCollapse)
export const LoaderCircle = /* @__PURE__ */ createIcon("loader-circle", drawings.drawingLoaderCircle)
export const LoaderCircleIcon = LoaderCircle
export const Lock = /* @__PURE__ */ createIcon("lock", drawings.drawingLock)
export const MacAppDownloadIcon = /* @__PURE__ */ createIcon("mac-app-download", drawings.drawingMacAppDownload)
export const Mail = /* @__PURE__ */ createIcon("mail", drawings.drawingMail)
export const MapIcon = /* @__PURE__ */ createIcon("map", drawings.drawingMap)
export const MapPin = /* @__PURE__ */ createIcon("map-pin", drawings.drawingMapPin)
export const Menu = /* @__PURE__ */ createIcon("menu", drawings.drawingMenu)
export const MessageCircle = /* @__PURE__ */ createIcon("message-circle", drawings.drawingMessageCircle)
export const VoiceIcon = /* @__PURE__ */ createIcon("microphone", drawings.drawingMicrophone)
export const Minus = /* @__PURE__ */ createIcon("minus", drawings.drawingMinus)
export const MinusCircle = /* @__PURE__ */ createIcon("minus-circle", drawings.drawingMinusCircle)
export const Moon = /* @__PURE__ */ createIcon("moon", drawings.drawingMoon)
export const MoveIcon = /* @__PURE__ */ createIcon("move", drawings.drawingMove)
export const Music2 = /* @__PURE__ */ createIcon("music-2", drawings.drawingMusic2)
export const OverviewGridIcon = /* @__PURE__ */ createIcon("overview-grid", drawings.drawingOverviewGrid)
export const PaletteIcon = /* @__PURE__ */ createIcon("palette", drawings.drawingPalette)
export const PanelLeftIcon = /* @__PURE__ */ createIcon("panel-left", drawings.drawingPanelLeft)
export const PanelLeftOpenIcon = /* @__PURE__ */ createIcon("panel-left-open", drawings.drawingPanelLeftOpen)
export const PanelRight = /* @__PURE__ */ createIcon("panel-right", drawings.drawingPanelRight)
export const PanelRightIcon = PanelRight
export const PanelRightOpenIcon = /* @__PURE__ */ createIcon("panel-right-open", drawings.drawingPanelRightOpen)
export const PanelTopOpenIcon = /* @__PURE__ */ createIcon("panel-top-open", drawings.drawingPanelTopOpen)
export const PaperPlaneIcon = /* @__PURE__ */ createIcon("paper-plane", drawings.drawingPaperPlane)
export const PaperPlaneFilledIcon = /* @__PURE__ */ createIcon("paper-plane-filled", drawings.drawingPaperPlaneFilled)
export const Paperclip = /* @__PURE__ */ createIcon("paperclip", drawings.drawingPaperclip)
export const PenToolIcon = /* @__PURE__ */ createIcon("pen-tool", drawings.drawingPenTool)
export const Pencil = /* @__PURE__ */ createIcon("pencil", drawings.drawingPencil)
export const PencilIcon = Pencil
export const Phone = /* @__PURE__ */ createIcon("phone", drawings.drawingPhone)
export const PinIcon = /* @__PURE__ */ createIcon("pin", drawings.drawingPin)
export const PinFilledIcon = /* @__PURE__ */ createIcon("pin-filled", drawings.drawingPinFilled)
export const PinOffIcon = /* @__PURE__ */ createIcon("pin-off", drawings.drawingPinOff)
export const Play = /* @__PURE__ */ createIcon("play", drawings.drawingPlay)
export const PlayIcon = Play
export const PlayCircle = /* @__PURE__ */ createIcon("play-circle", drawings.drawingPlayCircle)
export const Plus = /* @__PURE__ */ createIcon("plus", drawings.drawingPlus)
export const PlusIcon = Plus
export const Power = /* @__PURE__ */ createIcon("power", drawings.drawingPower)
export const PresentationIcon = /* @__PURE__ */ createIcon("presentation", drawings.drawingPresentation)
export const ProjectCommandIcon = /* @__PURE__ */ createIcon("project-command", drawings.drawingProjectCommand)
export const QrCode = /* @__PURE__ */ createIcon("qr-code", drawings.drawingQrCode)
export const QrCodeIcon = QrCode
export const RefreshCw = /* @__PURE__ */ createIcon("refresh-cw", drawings.drawingRefreshCw)
export const RotateCcw = /* @__PURE__ */ createIcon("rotate-ccw", drawings.drawingRotateCcw)
export const RotateCcwIcon = RotateCcw
export const Route = /* @__PURE__ */ createIcon("route", drawings.drawingRoute)
export const Rows3 = /* @__PURE__ */ createIcon("rows-3", drawings.drawingRows3)
export const Save = /* @__PURE__ */ createIcon("save", drawings.drawingSave)
export const Search = /* @__PURE__ */ createIcon("search", drawings.drawingSearch)
export const SearchIcon = Search
export const Settings = /* @__PURE__ */ createIcon("settings", drawings.drawingSettings)
export const SettingsIcon = Settings
export const Share = /* @__PURE__ */ createIcon("share", drawings.drawingShare)
export const SharedSpaceIcon = /* @__PURE__ */ createIcon("shared-space", drawings.drawingSharedSpace)
export const ShieldAlert = /* @__PURE__ */ createIcon("shield-alert", drawings.drawingShieldAlert)
export const ShieldCheck = /* @__PURE__ */ createIcon("shield-check", drawings.drawingShieldCheck)
export const ShieldCheckIcon = ShieldCheck
export const SignInDoorIcon = /* @__PURE__ */ createIcon("sign-in-door", drawings.drawingSignInDoor)
export const SlidersIcon = /* @__PURE__ */ createIcon("sliders", drawings.drawingSliders)
export const SlidersHorizontal = /* @__PURE__ */ createIcon("sliders-horizontal", drawings.drawingSlidersHorizontal)
export const Smartphone = /* @__PURE__ */ createIcon("smartphone", drawings.drawingSmartphone)
export const SmartphoneIcon = Smartphone
export const Smile = /* @__PURE__ */ createIcon("smile", drawings.drawingSmile)
export const SmilePlus = /* @__PURE__ */ createIcon("smile-plus", drawings.drawingSmilePlus)
export const SpacingGapIcon = /* @__PURE__ */ createIcon("spacing-gap", drawings.drawingSpacingGap)
export const Sparkles = /* @__PURE__ */ createIcon("sparkles", drawings.drawingSparkles)
export const SparklesIcon = Sparkles
export const Square = /* @__PURE__ */ createIcon("square", drawings.drawingSquare)
export const SquarePen = /* @__PURE__ */ createIcon("square-pen", drawings.drawingSquarePen)
export const SquarePlusIcon = /* @__PURE__ */ createIcon("square-plus", drawings.drawingSquarePlus)
export const StarIcon = /* @__PURE__ */ createIcon("star", drawings.drawingStar)
export const StarFilledIcon = /* @__PURE__ */ createIcon("star-filled", drawings.drawingStarFilled)
export const Sun = /* @__PURE__ */ createIcon("sun", drawings.drawingSun)
export const Table2Icon = /* @__PURE__ */ createIcon("table-2", drawings.drawingTable2)
export const TargetIcon = /* @__PURE__ */ createIcon("target", drawings.drawingTarget)
export const ThemeContrastIcon = /* @__PURE__ */ createIcon("theme-contrast", drawings.drawingThemeContrast)
export const ThumbsDown = /* @__PURE__ */ createIcon("thumbs-down", drawings.drawingThumbsDown)
export const ThumbsUp = /* @__PURE__ */ createIcon("thumbs-up", drawings.drawingThumbsUp)
export const Trash2 = /* @__PURE__ */ createIcon("trash-2", drawings.drawingTrash2)
export const Trash2Icon = Trash2
export const TriangleAlert = /* @__PURE__ */ createIcon("triangle-alert", drawings.drawingTriangleAlert)
export const TypeScaleIcon = /* @__PURE__ */ createIcon("type-scale", drawings.drawingTypeScale)
export const UiTextScaleIcon = /* @__PURE__ */ createIcon("ui-text-scale", drawings.drawingUiTextScale)
export const Unplug = /* @__PURE__ */ createIcon("unplug", drawings.drawingUnplug)
export const UploadCloudIcon = /* @__PURE__ */ createIcon("upload-cloud", drawings.drawingUploadCloud)
export const Users = /* @__PURE__ */ createIcon("users", drawings.drawingUsers)
export const UsersIcon = Users
export const ViewportResizeIcon = /* @__PURE__ */ createIcon("viewport-resize", drawings.drawingViewportResize)
export const Wand2 = /* @__PURE__ */ createIcon("wand-2", drawings.drawingWand2)
export const WifiOff = /* @__PURE__ */ createIcon("wifi-off", drawings.drawingWifiOff)
export const WorkspaceFolderIcon = /* @__PURE__ */ createIcon("workspace-folder", drawings.drawingWorkspaceFolder)
export const X = /* @__PURE__ */ createIcon("x", drawings.drawingX)
export const XIcon = X
export const AssistantMonogramCcIcon = /* @__PURE__ */ createIcon("assistant-monogram-cc", drawings.drawingAssistantMonogramCc)
export const AssistantMonogramMIcon = /* @__PURE__ */ createIcon("assistant-monogram-m", drawings.drawingAssistantMonogramM)
export const AssistantMonogramGIcon = /* @__PURE__ */ createIcon("assistant-monogram-g", drawings.drawingAssistantMonogramG)
export const ChatExpandIcon = /* @__PURE__ */ createIcon("chat-expand", drawings.drawingChatExpand)
export const ChatCollapseIcon = /* @__PURE__ */ createIcon("chat-collapse", drawings.drawingChatCollapse)
export const TaskSelectionCheckIcon = /* @__PURE__ */ createIcon("task-selection-check", drawings.drawingTaskSelectionCheck)
export const TaskInlineCheckIcon = /* @__PURE__ */ createIcon("task-inline-check", drawings.drawingTaskInlineCheck)
export const SystemAppearanceIcon = /* @__PURE__ */ createIcon("system-appearance", drawings.drawingSystemAppearance)
export const DownloadChevronIcon = /* @__PURE__ */ createIcon("download-chevron", drawings.drawingDownloadChevron)
export const DownloadShieldIcon = /* @__PURE__ */ createIcon("download-shield", drawings.drawingDownloadShield)
