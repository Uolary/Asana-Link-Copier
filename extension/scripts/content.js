const waitForElement = (selector, callback, options = { once: true }) => {
  const observer = new MutationObserver((mutations, obs) => {
    const element = document.querySelector(selector);

    if (element) {
      callback(element);

      if (options.once) {
        obs.disconnect();
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
};

const escapeHtml = (str) => str
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

// Google Sheets escapes a double quote inside a string by doubling it.
const escapeSheetsString = (str) => str.replace(/"/g, '""');

const copyToClipboard = (url, title, isShiftKey) => {
  const textPlain = isShiftKey
    ? `=HYPERLINK("${escapeSheetsString(url)}";"${escapeSheetsString(title)}")`
    : title;
  const textHtml = `<a href="${escapeHtml(url)}" target="_blank">${escapeHtml(title)}</a>`;

  navigator.clipboard.write([
    new ClipboardItem({
      'text/plain': new Blob([textPlain], {type: 'text/plain'}),
      'text/html': new Blob([textHtml], {type: 'text/html'})
    }),
  ]).catch(err => {
    console.error('Failed to copy:', err);
  });
};

const extensionBtn = `
  <div role="button" aria-label="Copy task link" class="alc-extension__btn" tabindex="0">
    <svg viewBox="2 2 20 20" class="alc-extension__icon" focusable="false">
      <path class="alc-extension__icon-path alc-extension__icon-path_gray" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M17.5 14H19C20.1046 14 21 13.1046 21 12V5C21 3.89543 20.1046 3 19 3H12C10.8954 3 10 3.89543 10 5V6.5M5 10H12C13.1046 10 14 10.8954 14 12V19C14 20.1046 13.1046 21 12 21H5C3.89543 21 3 20.1046 3 19V12C3 10.8954 3.89543 10 5 10Z" />
    </svg>
  </div>
`;

const toast = `
  <div class="alc-extension-toast alc-extension-toast__enter">
    <div class="alc-extension-toast__container" role="alert" tabindex="-1">
      <div class="alc-extension-toast__text">Link copied</div>
    </div>
  </div>
`;

// Prefer Asana's own toast container so the toast looks native; if Asana
// renames it or hasn't rendered it yet, fall back to our own container.
const getToastGroup = () => {
  let group = document.querySelector('[data-testid="DefaultToastGroup"], .DefaultToastGroup')
    || document.querySelector('.alc-extension-toast-group');

  if (!group) {
    group = document.createElement('div');
    group.className = 'alc-extension-toast-group';
    document.body.appendChild(group);
  }

  return group;
};

const showToast = () => {
  const group = getToastGroup();

  group.insertAdjacentHTML('afterbegin', toast);

  return group.firstElementChild;
};

waitForElement('.TaskPaneToolbar.TaskPane-header', (el) => {
  if (!el.querySelector('.alc-extension__btn')) {
    const firstOptionElement = el.querySelector('.SubtleHeartButton.TaskPaneToolbar-button');

    firstOptionElement.insertAdjacentHTML("beforebegin", extensionBtn);

    el.querySelector('.alc-extension__btn').addEventListener('click', (event) => {
      const iconPath = el.querySelector('.alc-extension__icon-path');

      const taskUrl = window.location.href;
      let taskTitle = document.querySelector('[role="heading"][aria-level="2"] textarea')?.value?.trim();

      if (!taskTitle) {
        taskTitle = document.querySelector('.ReadOnlyTitleInput-name')?.textContent?.trim();
      }

      if (!taskTitle) {
        taskTitle = taskUrl.match(/\/task\/(\d+)/)?.[1] || taskUrl;
      }

      copyToClipboard(taskUrl, taskTitle, event.shiftKey);

      // Save to history before any UI work, so a UI failure can't skip it.
      const currentDate = new Date().toLocaleDateString();
      const currentTime = new Date().toLocaleTimeString([], {timeStyle: 'short'});

      linkHistory.addLink(
        {
          url: taskUrl,
          title: taskTitle,
          date: `${currentDate} ${currentTime}`,
        },
      ).then(() => {
        console.log(`The link ${taskUrl} was copied to the clipboard.`);
      });

      iconPath.classList.remove('alc-extension__icon-path_gray');
      iconPath.classList.add('alc-extension__icon-path_green');

      const toastElement = showToast();

      setTimeout(() => {
        iconPath.classList.remove('alc-extension__icon-path_green');
        iconPath.classList.add('alc-extension__icon-path_gray');

        if (!toastElement?.isConnected) {
          return;
        }

        toastElement.classList.remove('alc-extension-toast__enter');
        toastElement.classList.add('alc-extension-toast__exit');

        setTimeout(() => {
          toastElement.remove();
        }, 1000);
      }, 5000);
    });
  }
}, {
  once: false,
});
