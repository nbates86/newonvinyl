import { SITE_URL, SITE_NAME } from './site';
import { AUTHOR } from './author';

// Stable ids let search engines and AI assistants tie every page to one publisher and one author.
export const ORG_ID = `${SITE_URL}/#organization`;
export const PERSON_ID = `${SITE_URL}/about/#neil-bates`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const LOGO_URL = `${SITE_URL}/images/logo.png`;
export const DEFAULT_IMAGE = `${SITE_URL}/images/og-default.png`;

export const orgLd = () => ({
  '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL + '/',
  logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 },
  description: 'Guides to the best vinyl pressing of classic albums.',
  founder: { '@id': PERSON_ID },
});

export const personLd = () => ({
  '@type': 'Person', '@id': PERSON_ID, name: AUTHOR.name, url: `${SITE_URL}/about/`,
  jobTitle: AUTHOR.role, image: SITE_URL + AUTHOR.photo, description: AUTHOR.about.join(' '),
  worksFor: { '@id': ORG_ID },
});

export const faqLd = (qa: [string, string][]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: qa.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })),
});

/** Sitewide graph: the site, its publisher and its author. Base.astro puts it on every page. */
export const siteGraphLd = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite', '@id': WEBSITE_ID, name: SITE_NAME, url: SITE_URL + '/', inLanguage: 'en',
      description: 'Guides to the best vinyl pressing of classic albums.', publisher: { '@id': ORG_ID },
    },
    orgLd(),
    personLd(),
  ],
});
