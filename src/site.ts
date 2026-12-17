// Edit this file for your name, intro, Now lines and links.
export const site = {
  name: 'Lucas Wang',
  fullName: 'Lucas (Zihe) Wang',
  intro: 'First-year at Yale studying computer science and math. I do machine learning research and compose music.',
  now: [
    'First-year at Yale studying computer science and math.',
    'Studying reinforcement learning and self-supervised learning.',
    'Developing the next project in ModelLabs.',
    "Working on Honing's System 1 / System 2 experiment.",
  ],
  email: 'lucaswang616@gmail.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/Brocoliman' },
    { label: 'X', url: 'https://x.com/lucaswang616' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/lucas-wang-85aa6b329/' },
    { label: 'Google Scholar', url: 'https://scholar.google.com/citations?user=mj9ViugAAAAJ&hl=en&oi=sra' },
  ],
  // Channels and newsletters I follow, listed under "Favorite channels" beside the Reads title, and as "Follow" on the homepage.
  follows: [
    { name: 'bycloud', url: 'https://www.youtube.com/@bycloudAI', kind: 'YouTube', note: 'Down-to-earth breakdowns of new LLM papers.' },
    { name: 'Welch Labs', url: 'https://www.youtube.com/@WelchLabs', kind: 'YouTube', note: 'Deep dives into fancy models and their creators.' },
    { name: 'Nathan Lambert', url: 'https://www.youtube.com/@natolambert', kind: 'YouTube', note: 'Post-training and open models, from the RLHF book author.' },
    { name: 'Goodfire', url: 'https://www.goodfire.com/', kind: 'Website', note: 'Steering representations.' },
  ],
  // lwang.dev/cv redirects here (astro.config.mjs).
  cv: 'https://drive.google.com/file/d/13tZmYCQINCc5MoM5BidR_Jeu7VaXdCP1/view?usp=sharing',
  oldPortfolio: 'https://lucas-wang-brocolimanx.webflow.io/',
};

export const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

export const fmtMonth = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });

// Drafts show in `npm run dev` (or a build with SHOW_DRAFTS=1) and stay off the live site.
export const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';
export const visible = (e: { data: { draft?: boolean } }) => showDrafts || !e.data.draft;
