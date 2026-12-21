import type { Category } from '@/lib/categories';

export const defaultLang = 'en';
export type Lang = 'en' | 'de';

interface CategoryText {
  label: string;
  description: string;
}

interface UiText {
  blogTitle: string;
  blogDescription: string;
  categories: Record<Category, CategoryText>;
  skipToContent: string;
  mainNav: string;
  footerNav: string;
  archive: string;
  archiveDescription: string;
  openApp: string;
  toggleTheme: string;
  imprint: string;
  privacy: string;
  latest: string;
  featured: string;
  allArticles: string;
  noArticles: string;
  category: string;
  tag: string;
  tags: string;
  tagDescription: (tag: string) => string;
  by: string;
  updated: string;
  undated: string;
  photo: string;
  sources: string;
  disclosure: string;
  aiNotice: (author: string) => string;
  notFoundTitle: string;
  notFoundText: string;
  backToBlog: string;
  status: Record<'draft' | 'review', string>;
  draftNotice: string;
  appCtaTitle: string;
  appCtaText: string;
  appCtaWeb: string;
  appCtaZapstore: string;
  music: {
    track: string;
    album: string;
    artist: string;
    play: (title: string) => string;
    pause: (title: string) => string;
    openInApp: string;
    boost: string;
    boostHint: string;
    trackCount: (count: number) => string;
    unavailable: string;
    artistInApp: string;
    website: string;
    nostr: string;
  };
}

const en: UiText = {
  blogTitle: 'podtunes blog',
  blogDescription:
    'Independent artists, album stories, guides and data from the world of Value4Value music.',
  categories: {
    artists: {
      label: 'Artists',
      description: 'Portraits of independent artists in the Value4Value world.',
    },
    albums: {
      label: 'Albums',
      description: 'Album reviews and new music from the Podcast Index.',
    },
    scene: {
      label: 'Scene',
      description: 'Trends, data and charts from the Value4Value scene.',
    },
    guides: {
      label: 'Guides',
      description: 'Step-by-step help for listeners and artists.',
    },
    inside: {
      label: 'Inside',
      description: 'Background, changelog and roadmap of podtunes.',
    },
  },
  skipToContent: 'Skip to content',
  mainNav: 'Main',
  footerNav: 'Footer',
  archive: 'Archive',
  archiveDescription: 'All articles of the podtunes blog, sorted by date.',
  openApp: 'Open podtunes',
  toggleTheme: 'Switch between light and dark theme',
  imprint: 'Imprint',
  privacy: 'Privacy',
  latest: 'Latest articles',
  featured: 'Featured',
  allArticles: 'All articles',
  noArticles: 'No articles here yet.',
  category: 'Category',
  tag: 'Tag',
  tags: 'Tags',
  tagDescription: (tag) => `All articles tagged “${tag}”.`,
  by: 'By',
  updated: 'Updated',
  undated: 'Not published yet',
  photo: 'Image',
  sources: 'Sources',
  disclosure: 'Disclosure',
  aiNotice: (author) =>
    `Researched with the help of AI, edited and reviewed by ${author}.`,
  notFoundTitle: 'Page not found',
  notFoundText: 'This page does not exist or has moved.',
  backToBlog: 'Back to the blog',
  status: { draft: 'Draft', review: 'In review' },
  draftNotice: 'This article is not published. Only previews show it.',
  appCtaTitle: 'Listen on podtunes',
  appCtaText:
    'Play independent music without an account and support artists directly.',
  appCtaWeb: 'Open the web app',
  appCtaZapstore: 'Get it on Zapstore',
  music: {
    track: 'Track',
    album: 'Album',
    artist: 'Artist',
    play: (title) => `Play “${title}”`,
    pause: (title) => `Pause “${title}”`,
    openInApp: 'Open in podtunes',
    boost: 'Boost',
    boostHint: 'Send sats to the artist in podtunes',
    trackCount: (count) => (count === 1 ? '1 track' : `${count} tracks`),
    unavailable: 'Music on podtunes',
    artistInApp: 'Artist page on podtunes',
    website: 'Website',
    nostr: 'Nostr profile',
  },
};

// Add `de` here when the German version starts. Missing languages use English.
const ui: Partial<Record<Lang, UiText>> = { en };

export function useText(lang: Lang = defaultLang): UiText {
  return ui[lang] ?? en;
}
