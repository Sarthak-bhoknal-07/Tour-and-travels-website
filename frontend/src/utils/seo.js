import { useEffect } from 'react';

const SITE_URL = 'https://aadishaktitours.in';

export function usePageSEO({ title, description, path = '/' }) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }

    if (description) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', description);
      }
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', `${SITE_URL}${path}`);
    }
  }, [title, description, path]);
}
