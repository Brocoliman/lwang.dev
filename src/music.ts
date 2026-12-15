// Music page content. Replace the placeholders; empty lists hide their section.

// What I'm working to right now. Edit by hand every few weeks. The homepage Working to tile names it,
// and it heads the Working to list on the music page. Clicking either plays it in the pop-up player.
export const workingTo = { title: "City in the Clouds", artist: "BLUME", url: "https://www.youtube.com/watch?v=gBemDDqiG3w" };

// The rest of the Working to list, after `workingTo`; the player's Previous and Next move through it.
// Titles are shortened from YouTube's; edit them freely.
export const queue = [
  { title: '활공', artist: '낮달', url: 'https://www.youtube.com/watch?v=khnr4-ehwKA' },
  { title: '에덴', artist: '낮달', url: 'https://youtu.be/OPyGdmedaWE' },
  { title: 'Best Drum & Bass Mix 2020', artist: 'MrMoMMusic', url: 'https://youtu.be/7j4WQ5qOBZY' },
  { title: 'The Journey', artist: 'SuicideSheeep', url: 'https://youtu.be/R8MWKsheHxk' },
  { title: 'Rêve', artist: 'Vangelis', url: 'https://youtu.be/PGl3041zhAU?si=MMhXRuS6MuUaiK-n' },
  { title: 'Blade Runner Blues', artist: 'Vangelis', url: 'https://youtu.be/RScZrvTebeA?si=JvrKwUY_-ovif92K' },
];

export const music = {
  compositions: [
    {
      title: "Wanderer's Chronicles",
      youtubeId: 'A8SRdTHJWDM',
      scoring: 'For orchestra',
      note: '',
    },
  ],
  writing: [
    {
      title: 'Analysis of Mahler, Symphony No. 2 ',
      note: 'Takes written for Fall 2026 MUSI 1150 on metaphysics, psychology, memory in form in Mvt. 1.',
      url: '',
      draft: true,
    },
  ],
  // ~10 pieces picked from the all-time playlist. Placeholders until you choose.
  favorites: [
    { title: 'Die Planeten', composer: 'Gustav Holst', url: 'https://youtu.be/HP5xhyPn58U?si=ifLXrNZymIExyNeC'},
    { title: 'Scheherazade', composer: 'Nikolai Rimsky-Korsakov', url: 'https://youtu.be/6exoB7IW8qw?si=p4Cy_3Dm_iZZ2ivl'},
    { title: 'I really want to stay at your house', composer: 'Rosa Walton', url: 'https://www.youtube.com/watch?v=Rbgw_rduQpM'},
    { title: 'Night of the Sacred Flame', composer: 'Yang Lee, Dimeng Yuan - HoyoMix', url: 'https://youtu.be/a8BYerZzSJQ?si=Y-wXf1L_Gght4Frf'},
    { title: 'Natlan', composer: 'Dimeng Yuan - HoyoMix', url: 'https://youtu.be/lLr1iCQlLEU?si=2saRkU3X4iUa87Ka'},
    { title: 'The Nocturnal Firmament\'s Luster', composer: 'Yang Lee - HoyoMix', url: 'https://youtu.be/3EKVTzTL6Qc?si=uvhRj6SzrfQYpUmq'},
    { title: 'Race to Durango', composer: 'Thomas Bergersen', url: 'https://youtu.be/otF6rsQIuMI?si=sNKJfSAOmPetqnhC'},
    { title: 'Star Sky', composer: 'Thomas Bergersen', url: 'https://youtu.be/pICAha0nsb0?si=QwvXSECjJmMWA5Il'},
    { title: 'High C\'s', composer: 'Thomas Bergersen', url: 'https://www.youtube.com/watch?v=tGh4FcZKekA'},
    { title: 'Vogel im Kafig', composer: 'Hiroyuki Sawano', url: 'https://www.youtube.com/watch?v=H76_uW1Fnso'},
    { title: '二千年... 若しくは... 二万年後の君へ・・・', composer: 'Linked Horizon', url: 'https://youtu.be/zCefVNFwzUQ?si=gcSgWKGA74pMoLS4'},
  ] as { title: string; composer: string; url?: string }[],
  // Shown as "Inspirations" on the homepage and the music page.
  composers: ['Ravel', 'Rimsky-Korsakov', 'Vangelis', 'Thomas Bergersen', 'Evan Call', 'Hiroyuki Sawano'],
  // Shown on the music page as a muted "Genres: …" line under Inspirations.
  genres: ['orchestral', 'impressionist', 'film', 'anime', 'edm'],
  playlists: [
    { label: 'All-time favorites', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnheb-G3bsnQzYSblZk2CI0VJ' },
    { label: '2026, Part 3', url: 'https://www.youtube.com/playlist?list=PLZvE7rfiFshA' },
    { label: '2026, Part 2', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnhfOMvcEpz1I7XE_EGTE4e12' },
    { label: '2026, Part 1', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnhfyKFFZVLwiDqBiA3-1pe0w' },
    { label: '2025', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnhfmyBPJqtMnl4QpYzer-K7Y' },
  ],
};

export type Track = { title: string; artist: string; url: string; id: string };

/** The video id in a YouTube watch, youtu.be, embed or shorts URL. */
export const youtubeId = (url = '') =>
  (url.match(/[?&]v=([\w-]{11})/) ?? url.match(/youtu\.be\/([\w-]{11})/) ?? url.match(/\/(?:embed|shorts)\/([\w-]{11})/))?.[1];

const playable = (list: { title: string; artist: string; url?: string }[]): Track[] =>
  list.flatMap((t) => { const id = youtubeId(t.url); return id ? [{ title: t.title, artist: t.artist, url: t.url!, id }] : []; });

// The lists the pop-up player plays from (src/components/Player.astro). A track's place in its list is
// what a trigger link names in data-track-list and data-track-index.
export const playerLists = {
  'working-to': { label: 'Working to', tracks: playable([workingTo, ...queue]) },
  favorites: { label: 'Favorites', tracks: playable(music.favorites.map((f) => ({ ...f, artist: f.composer }))) },
};
export type ListKey = keyof typeof playerLists;
