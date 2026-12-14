// Edit this file for your name, intro, Now lines and links.
export const site = {
  name: 'Lucas Wang',
  fullName: 'Lucas (Zihe) Wang',
  // The one line under your name in the header. Keep it short enough to share a line with the nav.
  headline: 'First-year at Yale studying computer science and math.',
  intro: 'First-year at Yale studying computer science and math. I do machine learning research and compose music.',
  now: [
    'Studying reinforcement learning and self-supervised learning.',
    'Developing the next project in ModelLabs.',
    "Working on Honing's System 1 / System 2 experiment.",
  ],
  email: 'lucaswang616@gmail.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/Brocoliman' },
    { label: 'X', url: 'https://x.com/lucaswang616' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/lucas-wang-85aa6b329/' },
  ],
  oldPortfolio: 'https://lucas-wang-brocolimanx.webflow.io/',
};

export const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

export const fmtMonth = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });

// Drafts show in `npm run dev` (or a build with SHOW_DRAFTS=1) and stay off the live site.
export const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';
export const visible = (e: { data: { draft?: boolean } }) => showDrafts || !e.data.draft;
