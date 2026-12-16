import { ContentBlocks } from "@/components/subjects/ContentBlocks";
import type { Block } from "@/lib/contentOverview";
import { hasContentBlock } from "@/lib/resourceAvailability";

function PreviewContent({ blocks, empty }: { blocks: Block[]; empty: string }) {
  const visible = blocks.filter(hasContentBlock);
  return visible.length ? <ContentBlocks blocks={visible} /> : <p className="text-sm text-secondary">{empty}</p>;
}

const panel = "min-w-0 break-words rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5";

export function OverviewPublishPreview({ published, draft, adminView, isRollback = false }: {
  published: Block[];
  draft: Block[];
  adminView: boolean;
  isRollback?: boolean;
}) {
  if (!adminView) {
    return <div className={panel + " mt-2"}>
      <PreviewContent blocks={draft} empty="No additional content will be shown." />
    </div>;
  }

  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-2" aria-label="Before and after overview preview" role="group">
      <section aria-label="Before: currently published" className={panel}>
        <h4 className="mb-3 border-b border-white/10 pb-2 text-sm font-semibold">Before · Currently published</h4>
        <PreviewContent blocks={published} empty="No additional content is currently published." />
      </section>
      <section aria-label={isRollback ? "After: restored version, not published" : "After: draft, not published"} className={panel + " border-accent/35"}>
        <h4 className="mb-3 border-b border-white/10 pb-2 text-sm font-semibold">{isRollback ? "After · If restored" : "After · Draft, not published"}</h4>
        <PreviewContent blocks={draft} empty="No additional content will be shown." />
      </section>
    </div>
  );
}
