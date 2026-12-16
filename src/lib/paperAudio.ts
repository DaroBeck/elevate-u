import type { PaperResource } from "./pastPapers";

// Listening papers carry their recordings as extras. A file browsers can play
// is shown in a player on the page; anything else (a ZIP) stays a link.
export function isPlayableAudio(url: string): boolean {
  return /\.(?:mp3|m4a|wav|ogg)(?:$|[?#])/i.test(url);
}

export function paperAudio(extras: readonly PaperResource[] | undefined): PaperResource[] {
  return (extras ?? []).filter(extra => isPlayableAudio(extra.url));
}
