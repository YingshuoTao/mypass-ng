// Popup entry point, ported from src/popup.coffee.
import * as ui from './ui.js';

function callOnActivePage(callback) {
  // Opening the popup is a user invocation, so the "activeTab" permission grants
  // temporary access to the current tab (including its URL) for this query — no
  // broad "tabs" permission needed.
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    callback(tabs && tabs[0]);
  });
}

function init() {
  callOnActivePage((tab) => {
    // make sure when ui.init is called, site is already filled
    const site = ui.parse_site(tab && tab.url ? tab.url : '');
    document.getElementById('site').value = site;
    ui.init();
  });

  const on = (id, event, handler) => document.getElementById(id).addEventListener(event, handler);
  on('site', 'input', ui.site_update);
  on('site', 'keypress', ui.site_keypress);
  on('salt', 'input', ui.salt_update);
  on('passphrase', 'input', ui.delay_gen_passwd);
  on('passphrase', 'keypress', ui.passphrase_keypress);
  on('passwd', 'click', ui.passwd_onclick);
  // password options
  on('username', 'input', ui.username_update);
  on('num_symbol', 'change', ui.passwd_option_update);
  on('length', 'change', ui.passwd_option_update);
  on('generation', 'change', ui.passwd_option_update);
  on('hashes', 'change', ui.passwd_option_update);
}

// Module scripts run after the document is parsed; guard just in case.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
