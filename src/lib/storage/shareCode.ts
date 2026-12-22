// src/lib/storage/shareCode.ts
// Where a share link's code sits (`#p=<code>`), and the link itself. Kept apart from share.ts, which
// packs and unpacks the code and is a chunk of its own, fetched when a menu opens or a link is
// opened (item 78): every start checks the address for a code, so this part is in the main chunk.

export const SHARE_PREFIX = '#p=';

// The share code in a location's fragment ('#p=…'), or null
export function shareCodeFrom(hash: string): string | null {
    if (!hash || !hash.startsWith(SHARE_PREFIX)) return null;
    const code = hash.slice(SHARE_PREFIX.length);
    return code.length > 1 ? code : null;
}

// The link: this page (without its own fragment or query) and the code
export function shareUrl(pageUrl: string, code: string): string {
    const u = new URL(pageUrl);
    return u.origin + u.pathname + SHARE_PREFIX + code;
}
