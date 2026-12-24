/** "./" on the home page and "../" on the others, set on <html> so links work at any subpath. */
const root = document.documentElement.dataset.root ?? "./";
export const PAGES = { home: root, submit: `${root}submit/`, launch: `${root}launch/`, impact: `${root}impact/` } as const;
export type Page = keyof typeof PAGES;
