// Options page entry point, ported from src/options.coffee.
import { config } from './config.js';
import * as ui from './ui.js';
import { storage } from './storage.js';

function makeRow(site, opt) {
  const tr = document.createElement('tr');
  const cells = [
    site,
    opt.uname != null ? opt.uname : '',
    opt.nsym != null ? opt.nsym : '',
    opt.len != null ? opt.len : '',
    opt.gen != null ? opt.gen : '',
    opt.hashes != null ? opt.hashes : '',
  ];
  for (const c of cells) {
    const td = document.createElement('td');
    td.textContent = String(c); // textContent: site names can't inject markup
    tr.appendChild(td);
  }

  const td = document.createElement('td');
  const btn = document.createElement('button');
  btn.className = 'btn btn-mini';
  btn.textContent = 'del';
  let confirmed = false;
  btn.addEventListener('click', () => {
    if (!confirmed) {
      btn.textContent = 'ok?';
      confirmed = true;
      return;
    }
    storage.del(site);
    tr.remove();
  });
  td.appendChild(btn);
  tr.appendChild(td);
  return tr;
}

function load_all_site_options() {
  const tbody = document.getElementById('site-opt');
  // pass null to get all stored objects
  storage.load_all_site_options((items) => {
    for (const site of Object.keys(items)) {
      if (site === config.options_key || site === config.salt_key) continue;
      const opt = JSON.parse(items[site]);
      tbody.appendChild(makeRow(site, opt));
    }
  });
}

function init() {
  ui.load_default_options();
  load_all_site_options();
  for (const id of ['num_symbol', 'length', 'hashes']) {
    document.getElementById(id).addEventListener('change', ui.save_default_options);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
