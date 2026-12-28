// Saves the game for offline play and runs the update button.
const READY = '✓ Ready to play without internet';

export function startOffline(status, button) {
  if (!('serviceWorker' in navigator)) return;
  const workers = navigator.serviceWorker;
  let updating = false;

  // Reload once the new version has taken over, but only if someone asked for it.
  workers.addEventListener('controllerchange', () => { if (updating) location.reload(); });

  const offer = () => {
    button.textContent = 'Update ready! Tap to update';
    button.classList.add('ready');
  };
  const finish = (text) => {
    updating = false;
    status.textContent = text;
    button.disabled = false;
  };
  const useNew = (worker) => worker.postMessage('use-new-version');

  const watch = (worker) => {
    let installed = false;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        installed = true;
        if (updating) useNew(worker);
        else if (workers.controller) offer();
      }
      // An old version also becomes redundant when it is replaced. That is not a failure.
      if (worker.state === 'redundant' && !installed && updating) {
        finish('The update did not finish. Check the Wi-Fi and try again.');
      }
    });
  };

  async function update(registration) {
    button.disabled = true;
    updating = true;
    status.textContent = 'Checking for updates…';
    if (registration.waiting) return useNew(registration.waiting);
    try {
      await registration.update();
    } catch {
      return finish('Could not check. Connect to Wi-Fi and try again.');
    }
    if (registration.waiting) return useNew(registration.waiting);
    if (registration.installing) status.textContent = 'Getting the new version…';
    else finish('✓ You have the newest version');
  }

  status.textContent = 'Getting ready for offline play…';
  // updateViaCache: 'none' stops an old saved copy from hiding a new version.
  workers.register('sw.js', { updateViaCache: 'none' }).then(async (registration) => {
    registration.addEventListener('updatefound', () => watch(registration.installing));
    if (registration.installing) watch(registration.installing);
    if (registration.waiting && workers.controller) offer();
    button.addEventListener('click', () => update(registration));
    await workers.ready;
    if (!updating) status.textContent = READY;
    button.hidden = false;
  }).catch(() => {
    status.textContent = 'Not saved for offline yet. Connect to Wi-Fi and open again.';
  });
}
