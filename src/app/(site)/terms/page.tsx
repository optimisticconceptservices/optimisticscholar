import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { Markdown } from "@/components/Markdown";

export const metadata: Metadata = { title: "Terms of Use", alternates: { canonical: "/terms" } };

// Starting draft — have it reviewed before launch.
const TEXT = `By using Optimistic Scholar you agree to these terms.

## Information only
We list opportunities run by other organisations. We check each listing against its official source, but details such as deadlines, eligibility and funding can change without notice. **Always confirm on the provider's official website before applying.** We are not responsible for decisions made by providers.

## No guarantees
We do not process applications, charge application fees or guarantee any outcome. Be wary of anyone who asks you to pay to secure a scholarship.

## Our content
Guides and articles are written for general information and are not professional advice. You may share links to our pages; please do not copy whole articles without permission.

## External links
We link to other websites. We are not responsible for their content or privacy practices.

## Contact
Questions about these terms? Use our [contact page](/contact).`;

export default function TermsPage() {
  return (
    <>
      <PageHeader title="Terms of use" />
      <Container className="max-w-3xl py-12"><Markdown source={TEXT} /></Container>
    </>
  );
}
