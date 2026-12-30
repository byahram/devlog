(() => {
  const current = window.location;
  const links = document.querySelectorAll('article > .content a[href]:not([download])');

  for (const link of links) {
    if (link.protocol !== 'http:' && link.protocol !== 'https:') continue;

    // Compare resolved URLs without the fragment so #ref-1 stays in this tab.
    if (link.origin === current.origin &&
        link.pathname === current.pathname &&
        link.search === current.search) {
      if (link.target === '_blank') link.removeAttribute('target');
      continue;
    }

    link.target = '_blank';
    link.relList.add('noopener', 'noreferrer');
  }
})();
