import { CollectionPage, collectionMetadata } from "@/components/CollectionPage";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ facet?: string[] }> };

export const generateMetadata = ({ params }: Props) => collectionMetadata("scholarships", params);

export default function Page({ params }: Props) {
  return <CollectionPage k="scholarships" params={params} />;
}
