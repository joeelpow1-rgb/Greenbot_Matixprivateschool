import { applyProgressEvent } from './progress-state.mjs';

export function createAccountProgress({ getGuestProgress, onProgress, onReady, clearGuestProgress }) {
  const panel = document.getElementById('progress-account');
  const main = document.querySelector('main');
  const accountButton = document.getElementById('progress-account-action');
  const retryButton = document.getElementById('progress-account-retry');
  const status = document.getElementById('progress-account-status');
  const email = document.getElementById('progress-account-email');
  let identity;
  let user;
  let cloud;
  let loading;
  let syncing;
  let navigating = false;
  let outboxPrefix;
  const outbox = new Map();

  const setStatus = (text, state, retry = false) => {
    status.textContent = text;
    panel.dataset.sync = state;
    retryButton.hidden = !retry;
  };

  async function request(body) {
    const response = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Mr-Green-Account': user.id },
      body: JSON.stringify(body),
      keepalive: body.action === 'save',
      signal: AbortSignal.timeout(12_000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Progress could not sync.');
    return result;
  }

  function readOutbox() {
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(outboxPrefix)) continue;
        const value = JSON.parse(localStorage.getItem(key));
        if (value?.event?.id && key === outboxPrefix + value.event.id) outbox.set(value.event.id, value);
      }
    } catch {}
  }

  const pending = () => [...outbox.values()].sort((first, second) => first.time - second.time).map(({ event }) => event);
  const renderProgress = () => onProgress(pending().reduce(applyProgressEvent, cloud));

  function load() {
    if (loading) return loading;
    setStatus('Loading your saved progress…', 'busy');
    loading = (async () => {
      try {
        const result = await request({ action: 'load', guest: getGuestProgress() });
        cloud = result.progress;
        if (result.importedGuest) clearGuestProgress();
        readOutbox();
        renderProgress();
        onReady(result.profile);
        main.inert = false;
        if (outbox.size) void sync();
        else setStatus('Progress saved to your Google account.', 'saved');
      } catch {
        panel.open = true;
        setStatus('Your saved progress could not load. Please retry.', 'error', true);
      }
    })().finally(() => { loading = null; });
    return loading;
  }

  function sync(refresh = false) {
    if (!user) return Promise.resolve(true);
    if (!cloud) return Promise.resolve(false);
    if (syncing) return syncing;
    if (!outbox.size && !refresh) return Promise.resolve(true);
    setStatus(outbox.size ? 'Saving your progress…' : 'Checking your saved progress…', 'busy');
    syncing = (async () => {
      try {
        do {
          const events = pending().slice(0, 20);
          const result = await request({ action: 'save', events });
          cloud = result.progress;
          for (const { id } of events) {
            outbox.delete(id);
            try { localStorage.removeItem(outboxPrefix + id); } catch {}
          }
          renderProgress();
        } while (outbox.size);
        setStatus('Progress saved to your Google account.', 'saved');
        return true;
      } catch {
        setStatus('Couldn’t sync your progress. Reconnect and retry.', 'error', true);
        return false;
      }
    })().finally(() => { syncing = null; });
    return syncing;
  }

  async function start() {
    main.inert = true;
    let callbackFailed = false;
    try {
      identity = await import('/identity-sdk.mjs');
      try {
        const callbackError = new URLSearchParams(location.hash.slice(1)).has('error');
        await identity.handleAuthCallback();
        callbackFailed = callbackError;
      } catch {
        callbackFailed = true;
      }
      if (callbackFailed) history.replaceState(null, '', location.pathname + location.search);
      user = await identity.getUser();
      if (user || callbackFailed) document.getElementById('intro-splash').classList.add('hidden');
      identity.onAuthChange((event, nextUser) => {
        if (!navigating && ['login', 'logout'].includes(event) && nextUser?.id !== user?.id) location.reload();
      });
      accountButton.disabled = false;
    } catch {
      setStatus('Google sign-in is unavailable right now. You can still play as a guest.', 'error');
    }

    if (user) {
      outboxPrefix = `mr-green-progress:${user.id}:`;
      email.textContent = user.email ?? 'Signed in with Google';
      email.hidden = false;
      accountButton.textContent = 'Sign out';
      await load();
    } else {
      if (callbackFailed) {
        panel.open = true;
        setStatus('Google sign-in didn’t finish. You can try again.', 'error');
      } else {
        try {
          if (sessionStorage.getItem('mr-green-unsynced-signout')) {
            sessionStorage.removeItem('mr-green-unsynced-signout');
            panel.open = true;
            setStatus('Some progress couldn’t sync. Sign in again here with the same account to retry.', 'error');
          }
        } catch {}
      }
      onReady();
      main.inert = false;
    }
  }

  accountButton.addEventListener('click', async () => {
    accountButton.disabled = true;
    if (user) {
      navigating = true;
      main.inert = true;
      if (loading) await loading;
      main.inert = true;
      const saved = await sync();
      if (!saved && outbox.size) {
        try { sessionStorage.setItem('mr-green-unsynced-signout', 'true'); } catch {}
      }
      try {
        await identity.logout();
        location.reload();
      } catch {
        navigating = false;
        main.inert = !cloud;
        accountButton.disabled = false;
        setStatus('Couldn’t sign out. Please try again.', 'error');
      }
      return;
    }

    setStatus('Connecting to Google…', 'busy');
    try {
      const settings = await identity.getSettings();
      if (!settings.providers.google) {
        setStatus('Google sign-in is not enabled for this site yet. You can keep playing as a guest.', 'error');
        accountButton.disabled = false;
        return;
      }
      identity.oauthLogin('google');
    } catch (error) {
      if (error?.message === 'Redirecting to OAuth provider') return;
      accountButton.disabled = false;
      setStatus('Couldn’t connect to Google. Please try again.', 'error');
    }
  });

  retryButton.addEventListener('click', () => cloud ? sync(true) : load());
  window.addEventListener('online', () => { if (user && !navigating) cloud ? sync() : load(); });
  document.addEventListener('visibilitychange', () => {
    if (user && cloud && !navigating && document.visibilityState === 'visible') void sync(true);
  });

  return {
    start,
    sync,
    getAccountId: () => user?.id,
    record(change) {
      if (!cloud) return;
      const event = { id: crypto.randomUUID(), ...change };
      const entry = { event, time: Date.now() };
      outbox.set(event.id, entry);
      try { localStorage.setItem(outboxPrefix + event.id, JSON.stringify(entry)); } catch {}
      void sync();
    },
  };
}
