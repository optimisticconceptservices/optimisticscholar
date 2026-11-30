import { Icon, type IconName } from "./Icon";

/** Card image: the item's photo if it has one, otherwise a branded placeholder. */
export function Thumb({ src, icon = "cap", className = "" }: { src?: string | null; icon?: IconName; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div aria-hidden className={`relative grid place-items-center overflow-hidden bg-gradient-to-br from-navy via-[#13348f] to-[#2a5bc7] ${className}`}>
      <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
      <span className="absolute -bottom-8 -left-4 h-16 w-28 rotate-[-12deg] bg-red/80" />
      <Icon name={icon} size={30} stroke={1.5} className="relative text-white/90" />
    </div>
  );
}

export function Avatar({ name, src }: { name: string; src?: string | null }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-white" />;
  }
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-navy font-serif text-xl text-white ring-4 ring-white">{initials}</span>
  );
}
