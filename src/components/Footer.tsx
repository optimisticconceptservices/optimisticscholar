import Link from "next/link";
import { Logo } from "./Header";
import { Icon } from "./Icon";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Quick Links", links: [["/", "Home"], ["/opportunities", "Opportunities"], ["/research", "Research"], ["/knowledge", "Knowledge"], ["/learning", "Learning"], ["/events", "Events"], ["/about", "About Us"]] },
  { title: "Resources", links: [["/opportunities?type=scholarship", "Scholarships"], ["/opportunities?type=grant", "Research Grants"], ["/opportunities?type=job", "Academic Careers"], ["/articles", "All Guides & Research"], ["/about#how-we-verify", "How We Verify"]] },
  { title: "Support", links: [["/contact", "Contact Us"], ["/contact?topic=partnership", "Advertise & Partner"], ["/submit", "Submit Content"], ["/newsletter", "Newsletter"], ["/testimonials", "Scholar Stories"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Use"], ["/disclaimer", "Disclaimer"], ["/feed.xml", "RSS Feed"]] },
];

export function Footer() {
  return (
    <footer className="bg-navy-dark text-white/80">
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
          <Link href="/about" className="btn btn-red btn-sm mt-4 h-9">Learn More <Icon name="arrow" size={14} /></Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-4 text-xs text-white/60 sm:flex-row sm:px-8">
          <p>© {new Date().getFullYear()} Optimistic Scholar, a brand of Optimistic Concept Services. All rights reserved.</p>
          <p>Knowledge. Opportunity. A Brighter Future.</p>
        </div>
      </div>
    </footer>
  );
}
