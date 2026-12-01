import { CollectionPage, collectionMetadata } from "@/components/CollectionPage";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ facet?: string[] }> };

export const generateMetadata = ({ params }: Props) => collectionMetadata("research-grants", params);

export default function Page({ params }: Props) {
  return <CollectionPage k="research-grants" params={params} />;
}
