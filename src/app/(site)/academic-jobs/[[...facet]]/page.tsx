import { CollectionPage, collectionMetadata } from "@/components/CollectionPage";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ facet?: string[] }> };

export const generateMetadata = ({ params }: Props) => collectionMetadata("academic-jobs", params);

export default function Page({ params }: Props) {
  return <CollectionPage k="academic-jobs" params={params} />;
}
