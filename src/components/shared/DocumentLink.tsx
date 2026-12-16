import type { ComponentProps } from "react";
import { navigationTarget } from "@/lib/navigationTarget";

export function DocumentLink({ href, documentType, rel, ...props }: Omit<ComponentProps<"a">, "target"> & {
  documentType?: "pdf";
}) {
  const target = navigationTarget(href, documentType);
  return <a {...props} href={href} target={target}
    rel={target ? [rel, "noopener noreferrer"].filter(Boolean).join(" ") : rel} />;
}
