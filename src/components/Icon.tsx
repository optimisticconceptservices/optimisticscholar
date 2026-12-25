/**
 * Site icons from Phosphor Icons (https://phosphoricons.com, MIT licence — free for commercial use).
 * The SSR build renders plain SVG, so icons work in server and client components alike.
 */
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpenText, Briefcase, CalendarDots, CaretDown, CheckCircle,
  Clock, Envelope, FacebookLogo, Flask, Globe, GraduationCap, Handshake, LinkSimple, LinkedinLogo, List,
  MagnifyingGlass, MapPin, Moon, ShareNetwork, SlidersHorizontal, Stack, Sun, TelegramLogo, Trophy, User,
  UsersThree, WhatsappLogo, X, XLogo, Lightbulb, Exam, Medal, Megaphone, PencilSimpleLine, Tree, Sparkle, Gift, DownloadSimple, Phone,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";

const ICONS = {
  tree: Tree,
  sparkle: Sparkle,
  gift: Gift,
  download: DownloadSimple,
  phone: Phone,
  search: MagnifyingGlass,
  arrow: ArrowRight,
  back: ArrowLeft,
  up: ArrowUp,
  external: ArrowUpRight,
  chevron: CaretDown,
  menu: List,
  close: X,
  trophy: Trophy,
  microscope: Flask,
  briefcase: Briefcase,
  calendar: CalendarDots,
  book: BookOpenText,
  users: UsersThree,
  cap: GraduationCap,
  pin: MapPin,
  globe: Globe,
  clock: Clock,
  mail: Envelope,
  handshake: Handshake,
  sliders: SlidersHorizontal,
  layers: Stack,
  check: CheckCircle,
  user: User,
  sun: Sun,
  moon: Moon,
  share: ShareNetwork,
  link: LinkSimple,
  idea: Lightbulb,
  exam: Exam,
  medal: Medal,
  megaphone: Megaphone,
  write: PencilSimpleLine,
  whatsapp: WhatsappLogo,
  x: XLogo,
  facebook: FacebookLogo,
  linkedin: LinkedinLogo,
  telegram: TelegramLogo,
} satisfies Record<string, PhosphorIcon>;

export type IconName = keyof typeof ICONS;

/** `stroke` is kept for older call sites: thin strokes map to Phosphor's "light" weight. */
export function Icon({ name, size = 20, className = "", stroke, weight }: {
  name: IconName; size?: number; className?: string; stroke?: number; weight?: IconWeight;
}) {
  const C = ICONS[name];
  const w: IconWeight = weight ?? (stroke !== undefined && stroke < 1.7 ? "light" : "regular");
  return <C aria-hidden size={size} weight={w} className={`shrink-0 ${className}`} />;
}
