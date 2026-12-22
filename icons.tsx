"use client";
/**
 * Promptuary icon wrapper over IconPark (@icon-park/react, Apache-2.0).
 * Source: https://iconpark.oceanengine.com/home. Components import icons from
 * "@/icons" only, never from the icon library.
 *
 * Facet's icons are plain outlines in the text colour, so the pictures and topic
 * dots are the only colour on the page (see docs/design-notes.md). The slot colours
 * (#0a0b01–04) map to --ip-* tokens in styles/promptuary.css.
 */
import { createContext, createElement, useContext } from "react";
import type { ComponentType, CSSProperties, ReactElement } from "react";
import {
  Bookmark as ParkBookmark,
  Calendar as ParkCalendar,
  ChartHistogram as ParkChart,
  Mail as ParkMail,
  NewspaperFolding as ParkNewspaper,
  Printer as ParkPrinter,
  Rocket as ParkRocket,
  Rss as ParkRss,
  Inbox as ParkInbox,
  Plus as ParkPlus,
  Up as ParkUp,
  ArrowRightUp as ParkArrowRightUp,
  BookOpen as ParkBookOpen,
  Brain as ParkBrain,
  BranchOne as ParkBranch,
  Caution as ParkCaution,
  Check as ParkCheck,
  CheckOne as ParkCheckOne,
  Close as ParkClose,
  CloseOne as ParkCloseOne,
  Code as ParkCode,
  Command as ParkCommand,
  Computer as ParkComputer,
  Contrast as ParkContrast,
  Copy as ParkCopy,
  Cube as ParkCube,
  Data as ParkData,
  Delete as ParkDelete,
  Down as ParkDown,
  Download as ParkDownload,
  Experiment as ParkExperiment,
  FileText as ParkFileText,
  Github as ParkGithub,
  HamburgerButton as ParkHamburger,
  Help as ParkHelp,
  History as ParkHistory,
  Home as ParkHome,
  Info as ParkInfo,
  Keyboard as ParkKeyboard,
  Left as ParkLeft,
  Lightning as ParkLightning,
  LinkOne as ParkLink,
  ListCheckbox as ParkListCheckbox,
  Lock as ParkLock,
  Magic as ParkMagic,
  MessageOne as ParkMessage,
  Moon as ParkMoon,
  More as ParkMore,
  NetworkTree as ParkNetworkTree,
  Notepad as ParkNotepad,
  Plan as ParkPlan,
  PreviewOpen as ParkPreviewOpen,
  Right as ParkRight,
  Robot as ParkRobot,
  Search as ParkSearch,
  SettingTwo as ParkSettingTwo,
  Shield as ParkShield,
  SourceCode as ParkSourceCode,
  ShareTwo as ParkShare,
  Star as ParkStar,
  Sun as ParkSun,
  Tag as ParkTag,
  Terminal as ParkTerminal,
  Toolkit as ParkToolkit,
  Undo as ParkUndo,
  FolderOpen as ParkFolderOpen,
  Write as ParkWrite,
  SettingConfig as ParkSettingConfig,
  FontSize as ParkFontSize,
  FullScreen as ParkFullScreen,
  OffScreen as ParkOffScreen,
  Platte as ParkPlatte,
} from "@icon-park/react";

const SLOTS = ["#0a0b01", "#0a0b02", "#0a0b03", "#0a0b04"];
type IconStyle = "outline" | "two-tone" | "filled" | "multi-color";
/** The style for icons that don't ask for one. */
export const IconStyleContext = createContext<IconStyle>("outline");

export type IconProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
  variant?: IconStyle;
  "aria-label"?: string;
};
export type Icon = (props: IconProps) => ReactElement;

function make(ParkIcon: ComponentType<Record<string, unknown>>, name: string): Icon {
  function IconComponent({ size = 16, strokeWidth, variant, className, style, ...rest }: IconProps) {
    const shared = useContext(IconStyleContext);
    const theme = variant ?? shared;
    const label = rest["aria-label"];
    return createElement(ParkIcon, {
      theme,
      size,
      fill: SLOTS,
      strokeWidth: strokeWidth ?? 3.5,
      className: ["ip", `ip-${theme}`, className].filter(Boolean).join(" "),
      style,
      "aria-hidden": label ? undefined : true,
      ...(label ? { "aria-label": label, role: "img" } : {}),
    });
  }
  IconComponent.displayName = `Icon(${name})`;
  return IconComponent;
}

const p = (c: unknown) => c as ComponentType<Record<string, unknown>>;

// Fixed brand meanings: Sparkles = AI, Lock = private / on-device, Trash = delete, Settings = settings.
export const ExternalLink = make(p(ParkArrowRightUp), "ExternalLink");
export const Book = make(p(ParkBookOpen), "Book");
export const Brain = make(p(ParkBrain), "Brain");
export const Branch = make(p(ParkBranch), "Branch");
export const Warning = make(p(ParkCaution), "Warning");
export const Check = make(p(ParkCheck), "Check");
export const FullScreen = make(p(ParkFullScreen), "FullScreen");
export const ExitFullScreen = make(p(ParkOffScreen), "ExitFullScreen");
export const CheckCircle = make(p(ParkCheckOne), "CheckCircle");
export const X = make(p(ParkClose), "X");
export const XCircle = make(p(ParkCloseOne), "XCircle");
export const Code = make(p(ParkCode), "Code");
export const Command = make(p(ParkCommand), "Command");
export const Monitor = make(p(ParkComputer), "Monitor");
export const Contrast = make(p(ParkContrast), "Contrast");
export const Copy = make(p(ParkCopy), "Copy");
export const Cube = make(p(ParkCube), "Cube");
export const Data = make(p(ParkData), "Data");
export const Trash = make(p(ParkDelete), "Trash");
export const ChevronDown = make(p(ParkDown), "ChevronDown");
export const Download = make(p(ParkDownload), "Download");
export const Experiment = make(p(ParkExperiment), "Experiment");
export const File = make(p(ParkFileText), "File");
export const Github = make(p(ParkGithub), "Github");
export const Menu = make(p(ParkHamburger), "Menu");
export const Help = make(p(ParkHelp), "Help");
export const History = make(p(ParkHistory), "History");
export const Home = make(p(ParkHome), "Home");
export const Info = make(p(ParkInfo), "Info");
export const Keyboard = make(p(ParkKeyboard), "Keyboard");
export const ChevronLeft = make(p(ParkLeft), "ChevronLeft");
export const Zap = make(p(ParkLightning), "Zap");
export const Link = make(p(ParkLink), "Link");
export const Checklist = make(p(ParkListCheckbox), "Checklist");
export const Lock = make(p(ParkLock), "Lock");
export const Sparkles = make(p(ParkMagic), "Sparkles");
export const Message = make(p(ParkMessage), "Message");
export const Moon = make(p(ParkMoon), "Moon");
export const More = make(p(ParkMore), "More");
export const Network = make(p(ParkNetworkTree), "Network");
export const Notes = make(p(ParkNotepad), "Notes");
export const Plan = make(p(ParkPlan), "Plan");
export const Eye = make(p(ParkPreviewOpen), "Eye");
export const ChevronRight = make(p(ParkRight), "ChevronRight");
export const Robot = make(p(ParkRobot), "Robot");
export const Search = make(p(ParkSearch), "Search");
export const Settings = make(p(ParkSettingTwo), "Settings");
export const Shield = make(p(ParkShield), "Shield");
export const SourceCode = make(p(ParkSourceCode), "SourceCode");
export const Share = make(p(ParkShare), "Share");
export const Star = make(p(ParkStar), "Star");
export const Sun = make(p(ParkSun), "Sun");
export const Tag = make(p(ParkTag), "Tag");
export const Terminal = make(p(ParkTerminal), "Terminal");
export const Toolkit = make(p(ParkToolkit), "Toolkit");
export const Undo = make(p(ParkUndo), "Undo");
export const FolderOpen = make(p(ParkFolderOpen), "FolderOpen");
export const Write = make(p(ParkWrite), "Write");
export const Sliders = make(p(ParkSettingConfig), "Sliders");

export const TextSize = make(p(ParkFontSize), "TextSize");
export const Palette = make(p(ParkPlatte), "Palette");
export const Bookmark = make(p(ParkBookmark), "Bookmark");
export const Calendar = make(p(ParkCalendar), "Calendar");
export const Chart = make(p(ParkChart), "Chart");
export const Mail = make(p(ParkMail), "Mail");
export const Newspaper = make(p(ParkNewspaper), "Newspaper");
export const Printer = make(p(ParkPrinter), "Printer");
export const Rocket = make(p(ParkRocket), "Rocket");
export const Rss = make(p(ParkRss), "Rss");
export const Archive = make(p(ParkInbox), "Archive");
export const Plus = make(p(ParkPlus), "Plus");
export const ChevronUp = make(p(ParkUp), "ChevronUp");

const TYPE_ICONS: Record<string, Icon> = {
  deep_dive: Book, research: Experiment, release: Rocket, tool: Toolkit, case_study: Data,
  incident: Warning, tutorial: Checklist, opinion: Message, news: Newspaper,
};

/** The icon for a story type, e.g. <TypeIcon type="research" size={16} />. */
export function TypeIcon({ type, ...props }: IconProps & { type: string }) {
  return createElement(TYPE_ICONS[type] ?? File, props);
}
