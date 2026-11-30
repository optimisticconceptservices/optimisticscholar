import { Icon, type IconName } from "./Icon";

/** Icon per article category / content type, used when an item has no photo. */
const CATEGORY_ICON: Record<string, IconName> = {
  research: "microscope",
  knowledge: "idea",
  guides: "write",
};

/** Card image: the item's photo if it has one, otherwise a quiet branded placeholder. */
export function Thumb({ src, icon, category, className = "" }: { src?: string | null; icon?: IconName; category?: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className={`object-cover ${className}`} />;
  }
  const name = icon ?? (category ? CATEGORY_ICON[category] : undefined) ?? "cap";
  return (
    <div aria-hidden className={`thumb-placeholder relative grid place-items-center overflow-hidden border-b border-line bg-soft ${className}`}>
      <Icon name={name} size={44} weight="duotone" className="relative text-navy/70" />
    </div>
  );
}

export function Avatar({ name, src }: { name: string; src?: string | null }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-full object-cover" />;
  }
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-soft font-serif text-lg text-navy ring-1 ring-line">{initials}</span>
  );
}
