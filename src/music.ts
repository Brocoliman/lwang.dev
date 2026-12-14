// Music page content. Replace the placeholders; empty lists hide their section.
export const music = {
  compositions: [
    {
      title: "Wanderer's Chronicles",
      youtubeId: 'A8SRdTHJWDM',
      note: '',
    },
  ],
  writing: [
    {
      title: 'Analysis of Mahler, Symphony No. 1',
      note: 'Fall 2026 class paper. Placeholder: replace with a one-line summary and link the paper.',
      url: '',
      draft: true,
    },
  ],
  // ~10 pieces picked from the all-time playlist. Placeholders until you choose.
  favorites: [] as { title: string; composer: string; url?: string }[],
  composers: ['Ravel', 'Rimsky-Korsakov', 'Vangelis', 'Thomas Bergersen', 'Evan Call', 'Hiroyuki Sawano', 'drum and bass'],
  playlists: [
    { label: 'All-time favorites (43)', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnheb-G3bsnQzYSblZk2CI0VJ' },
    { label: '2026, part 3', url: 'https://www.youtube.com/playlist?list=PLZvE7rfiFshA' },
    { label: '2026, part 2', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnhfOMvcEpz1I7XE_EGTE4e12' },
    { label: '2026, part 1', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnhfyKFFZVLwiDqBiA3-1pe0w' },
    { label: '2025', url: 'https://www.youtube.com/playlist?list=PLXkUOZyDhnhfmyBPJqtMnl4QpYzer-K7Y' },
  ],
};
