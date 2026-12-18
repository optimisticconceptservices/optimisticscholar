import Link from "next/link";
import { Logo } from "./Header";
import { Icon } from "./Icon";
import { NewsletterForm } from "./Forms";
import { COMMUNITY_CHANNELS } from "@/lib/community";
import { CREDIT } from "@/lib/credit";
import { CONTACT, PARENT, withUtm } from "@/lib/network";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Quick Links", links: [["/", "Home"], ["/opportunities", "Opportunities"], ["/research", "Research"], ["/knowledge", "Knowledge"], ["/learning", "Learning"], ["/events", "Events"], ["/about", "About Us"]] },
  { title: "Resources", links: [["/scholarships", "Scholarships"], ["/scholarships/fully-funded", "Fully Funded Scholarships"], ["/fellowships", "Fellowships"], ["/research-grants", "Research Grants"], ["/academic-jobs", "Academic Careers"], ["/articles", "All Guides & Research"], ["/about#how-we-verify", "How We Verify"]] },
  { title: "Support", links: [["/contact", "Contact Us"], ["/contact?topic=partnership", "Advertise & Partner"], ["/submit", "Submit Content"], ["/newsletter", "Newsletter"], ["/testimonials", "Scholar Stories"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Use"], ["/our-family", "Our Family of Services"], ["/disclaimer", "Disclaimer"], ["/feed.xml", "RSS Feed"]] },
];

export function Footer() {
  return (
    <footer className="bg-navy-dark text-white/80">
      <div className="border-b border-white/10">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p className="font-serif text-2xl text-white">Join the community</p>
            <p className="mt-1 text-sm text-white/75">New verified scholarships, grants and guides by email. Free, and you can leave any time.</p>
            {COMMUNITY_CHANNELS.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {COMMUNITY_CHANNELS.map((c) => (
                  <a key={c.name} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.name} title={c.name}
                    className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white hover:bg-white/10">
                    <Icon name={c.icon} size={18} weight="fill" />
                  </a>
                ))}
              </div>
            )}
          </div>
          <NewsletterForm dark source="footer" button="Join" compact />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.3fr_repeat(3,1fr)_1.5fr]">
        <div>
          <Logo light />
          <p className="mt-4 text-sm">Empowering Scholars. Advancing Knowledge.</p>
        </div>
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <p className="mb-3 text-sm font-semibold text-white">{c.title}</p>
            <ul className="space-y-2 text-sm">
              {c.links.map(([href, text]) => (
                <li key={href + text}><Link href={href} className="hover:text-white hover:underline">{text}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="lg:border-l lg:border-white/15 lg:pl-8">
          <p className="mb-3 text-sm font-semibold text-white">About Optimistic Scholar</p>
          <p className="text-sm leading-relaxed">
            A leading academic platform dedicated to connecting scholars with verified opportunities, knowledge and a global community.
          </p>
          <ul className="mt-4 space-y-1.5 text-sm">
            <li><a href={`mailto:${CONTACT.email}`} className="hover:text-white hover:underline">{CONTACT.email}</a></li>
            <li><a href={CONTACT.support.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white hover:underline"><Icon name="whatsapp" size={15} weight="fill" />{CONTACT.support.display}</a></li>
            <li className="text-white/60">Ibadan, Nigeria · Enschede, Netherlands</li>
          </ul>
          <Link href="/about" className="btn btn-red btn-sm mt-4 h-9">Learn More <Icon name="arrow" size={14} /></Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-4 text-xs text-white/60 sm:flex-row sm:px-8">
          <p>© {new Date().getFullYear()} Optimistic Scholar, a brand of{" "}
            <a href={withUtm(PARENT.url, "footer")} target="_blank" rel="nofollow noopener" data-track="partner" data-track-value="ocs" className="text-white/80 underline-offset-4 hover:text-white hover:underline">{PARENT.name}</a>. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Knowledge. Opportunity. A Brighter Future.</span>
            <span>
              Website by{" "}
              <a href={CREDIT.footerHref} target="_blank" rel="nofollow noopener" className="font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">{CREDIT.name}</a>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
