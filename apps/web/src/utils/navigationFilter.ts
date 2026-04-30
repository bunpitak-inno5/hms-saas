import type { Navigation } from '@toolpad/core';

/**
 * กรองเมนูตาม roleCode
 * เป็นแบบ data-driven:
 * - เมนูแต่ละอันสามารถกำหนด `rolesAllowed?: string[]`
 * - ถ้าไม่กำหนด = ให้เห็นทุก role (default allow)
 * - กรองแบบ recursive สำหรับ children
 */
export function filterNavigationByRole(navigation: Navigation, roleCode: string | undefined): Navigation {
    if (!roleCode) return [];

    type NavItem = Navigation[number];
    type NavItemWithMeta = NavItem & { rolesAllowed?: string[]; children?: NavItemWithMeta[] };

    const hasKind = (item: NavItemWithMeta): item is NavItemWithMeta & { kind: string } => {
        return typeof item === 'object' && item !== null && 'kind' in item && typeof (item as Record<string, unknown>).kind === 'string';
    };

    const isDivider = (item: NavItemWithMeta): boolean => hasKind(item) && item.kind === 'divider';
    const isHeader = (item: NavItemWithMeta): boolean => hasKind(item) && item.kind === 'header';
    const isNonSegmentKind = (item: NavItemWithMeta): boolean => hasKind(item);

    const isAllowed = (item: NavItemWithMeta): boolean => {
        const roles = item.rolesAllowed;
        if (!roles || roles.length === 0) return true; // default allow
        return roles.includes(roleCode);
    };

    const filterRecursive = (items: NavItemWithMeta[]): NavItemWithMeta[] => {
        const out: NavItemWithMeta[] = [];
        for (const item of items) {
            if (isNonSegmentKind(item)) {
                // header/divider: keep for now, we'll clean up later
                out.push(item);
                continue;
            }

            // segment items
            if (!isAllowed(item)) continue;

            if (Array.isArray(item.children) && item.children.length > 0) {
                const nextChildren = filterRecursive(item.children);
                if (nextChildren.length === 0) {
                    // if parent has no visible children, drop it
                    continue;
                }
                out.push({ ...item, children: nextChildren });
            } else {
                out.push(item);
            }
        }
        return out;
    };

    const cleanup = (items: NavItemWithMeta[]): NavItemWithMeta[] => {
        // 1) remove leading/trailing dividers, collapse consecutive dividers
        const normalized: NavItemWithMeta[] = [];
        for (const it of items) {
            if (isDivider(it)) {
                if (normalized.length === 0) continue;
                if (isDivider(normalized[normalized.length - 1])) continue;
            }
            normalized.push(it);
        }
        while (normalized.length > 0 && isDivider(normalized[0])) normalized.shift();
        while (normalized.length > 0 && isDivider(normalized[normalized.length - 1])) normalized.pop();

        // 2) remove headers that have no following segment items before next header/end
        const final: NavItemWithMeta[] = [];
        for (let i = 0; i < normalized.length; i++) {
            const it = normalized[i];
            if (!isHeader(it)) {
                final.push(it);
                continue;
            }
            // look ahead
            let hasContent = false;
            for (let j = i + 1; j < normalized.length; j++) {
                const nxt = normalized[j];
                if (isHeader(nxt)) break;
                if (isDivider(nxt)) continue;
                hasContent = true;
                break;
            }
            if (hasContent) final.push(it);
        }

        // re-run divider normalization after removing headers
        const final2: NavItemWithMeta[] = [];
        for (const it of final) {
            if (isDivider(it)) {
                if (final2.length === 0) continue;
                if (isDivider(final2[final2.length - 1])) continue;
            }
            final2.push(it);
        }
        while (final2.length > 0 && isDivider(final2[0])) final2.shift();
        while (final2.length > 0 && isDivider(final2[final2.length - 1])) final2.pop();
        return final2;
    };

    return cleanup(filterRecursive(navigation as unknown as NavItemWithMeta[])) as unknown as Navigation;
}
