linkHistory.getLinks().then((links) => {
  document.querySelector('.alc-extension-popup').insertAdjacentHTML(
    'beforeend',
    `
      <section class="alc-extension-popup__links-block">
        <ul class="alc-extension-popup__list">
        </ul>
      </section>
    `,
  );
  const linksList = document.querySelector('.alc-extension-popup__list');

  if (!links.length) {
    return linksList.insertAdjacentHTML('afterbegin', '<div>This will display the history of your copied task links.</div>');
  }

  // Build items with DOM APIs so task titles are always treated as text, never as HTML.
  const isSafeUrl = (url) => {
    try {
      return ['https:', 'http:'].includes(new URL(url).protocol);
    } catch {
      return false;
    }
  };

  const items = links.map((link) => {
    const item = document.createElement('li');
    item.className = 'alc-extension-popup__item';

    const anchor = document.createElement('a');
    anchor.className = 'alc-extension-popup__link';
    anchor.target = '_blank';
    anchor.textContent = link.title;

    if (isSafeUrl(link.url)) {
      anchor.href = link.url;
    }

    const date = document.createElement('span');
    date.className = 'alc-extension-popup__date';
    date.textContent = link.date;

    item.append(anchor, date);

    return item;
  });

  linksList.prepend(...items);
}).catch((error) => {
  console.error('Error fetching links:', error);
});
