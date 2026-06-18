// Storage layer, ported from the chrome.* half of src/lib/util.coffee.
//
// Site options live in chrome.storage.sync (synced across the user's Chrome
// instances); the salt lives in this page's localStorage. Keys and value
// formats are unchanged from the original extension, so an install published
// under the same extension ID keeps all previously synced site options.
//
// chrome.storage.sync still accepts the callback form under Manifest V3, so the
// callback-based signatures the UI relies on are preserved as-is.
import { config } from './config.js';
import { notify } from './util.js';

export const storage = {
  get_salt() {
    return localStorage[config.salt_key];
  },

  set_salt(salt) {
    localStorage[config.salt_key] = salt;
  },

  set(obj, msg, show_note = true) {
    chrome.storage.sync.set(obj, () => {
      if (chrome.runtime.lastError) {
        notify(`${msg} save error: ${chrome.runtime.lastError.message}`);
      } else if (msg !== '' && show_note) {
        notify(`${msg} saved.`);
      }
    });
  },

  // assumes the key is a single string
  get(key, cb) {
    chrome.storage.sync.get(key, (items) => {
      if (items && items[key] != null) {
        cb(items[key]);
        return;
      }
      cb(null);
    });
  },

  del(site) {
    chrome.storage.sync.remove(site, () => {
      if (chrome.runtime.lastError) {
        alert(`Error removing option for ${site}: ${chrome.runtime.lastError.message}`);
        return;
      }
      console.log(`Removed options for ${site}`);
    });
  },

  load_all_sites(cb) {
    chrome.storage.sync.get(null, (items) => {
      const sites = Object.keys(items).filter((site) => site !== config.options_key);
      cb(sites);
    });
  },

  load_all_site_options(cb) {
    chrome.storage.sync.get(null, (items) => {
      cb(items);
    });
  },
};
