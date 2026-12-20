import { SITE_URL, SITE_NAME } from './site';

export const faqLd = (qa: [string, string][]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: qa.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })),
});

export const websiteLd = () => ({
  '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL + '/',
  description: 'Guides to the best vinyl pressing of classic albums.',
});
