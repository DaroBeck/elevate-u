import { normaliseRichLinkTargets } from "@/lib/navigationTarget";
import type { Block, BlockSize, HeadingSize } from "@/lib/contentOverview";

const headingClass: Record<HeadingSize, string> = {
  sm: "text-base font-semibold text-foreground",
  md: "text-lg font-bold text-foreground",
  lg: "text-2xl font-bold text-foreground",
};

const imageMax: Record<BlockSize, string> = {
  sm: "max-w-xs",
  md: "max-w-md",
  lg: "max-w-2xl",
  full: "max-w-full",
};

const embedHeight: Record<BlockSize, number> = {
  sm: 240,
  md: 400,
  lg: 560,
  full: 720,
};

// Presentational renderer for Content Overview blocks — shared by the public
// subject page and the staff editor's live preview.
export function ContentBlocks({ blocks }: { blocks: Block[] }) {
  if (blocks.length === 0) return null;
  return (
    <div className="space-y-4">
      {blocks.map((block) => {
        switch (block.type) {
          case "heading":
            return block.text.trim() ? (
              <p
                key={block.id}
                className={headingClass[block.size]}
                style={block.color ? { color: block.color } : undefined}
              >
                {block.text}
              </p>
            ) : null;
          case "text":
            return block.html.replace(/<[^>]*>/g, "").trim() || /<img/i.test(block.html) ? (
              <div
                key={block.id}
                // Staff-authored rich text (trusted roles only).
                className="text-sm leading-relaxed text-secondary [&_a]:text-accent [&_a]:underline [&_h1]:mt-2 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-foreground [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:mt-2 [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:my-0.5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: normaliseRichLinkTargets(block.html) }}
              />
            ) : null;
          case "image":
            return block.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={block.id}
                src={block.url}
                alt={block.alt}
                className={`${imageMax[block.size]} w-full rounded-lg`}
              />
            ) : null;
          case "embed":
            return block.url ? (
              <div
                key={block.id}
                className="overflow-hidden rounded-lg border border-white/10"
              >
                <iframe
                  src={block.url}
                  title="Embedded content"
                  loading="lazy"
                  allowFullScreen
                  className="w-full"
                  style={{ height: embedHeight[block.size] }}
                />
              </div>
            ) : null;
          default:
            return null;
        }
      })}
    </div>
  );
}
