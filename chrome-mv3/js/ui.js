// Popup/options UI logic, ported from src/ui.coffee.
//
// Differences from the original: jQuery and Bootstrap's typeahead are gone.
// Site suggestions now use a native <datalist>, and the passphrase plain-text
// toggle flips input.type instead of swapping the element. The save/load
// option state machine and password-generation flow are preserved.

import { config } from './config.js';
import { storage } from './storage.js';
import { parse_site, notify, NO_NOTE } from './util.js';
import { PasswdGenerator } from './passwdgen.js';

export { parse_site };

const passwdgen = new PasswdGenerator();

const $ = (id) => document.getElementById(id);
// Tolerate missing elements: the options page shares these helpers but has no
// #site / #username / #generation fields. Returning undefined for a missing
// element mirrors jQuery's old $('#missing').val() behaviour the port relies on.
const val = (id) => { const e = $(id); return e ? e.value : undefined; };
const setVal = (id, v) => { const e = $(id); if (e) e.value = v; };

let knownSites = new Set();

function gather_input() {
  return {
    salt: val('salt'),
    site: val('site'),
    passphrase: val('passphrase'),
    num_symbol: Number(val('num_symbol')),
    length: Number(val('length')),
    generation: Number(val('generation')),
    itercnt: 1 << Number(val('hashes')),
  };
}

// ------------------------------------------------------------------
// Save/Load default and site password options
// ------------------------------------------------------------------

export function update_passwd_options(opt) {
  setVal('username', opt.uname != null ? opt.uname : '');
  if (opt.nsym != null) setVal('num_symbol', opt.nsym);
  if (opt.len != null) setVal('length', opt.len);
  if (opt.gen != null) setVal('generation', opt.gen);
  if (opt.hashes != null) setVal('hashes', opt.hashes);
}

function save_options(site, msg, show_note = true) {
  if (site === '') return;
  const opt = {
    nsym: val('num_symbol'),
    len: val('length'),
    gen: val('generation'),
    hashes: val('hashes'),
  };
  const username = val('username');
  if (username != null && username !== '') opt.uname = username;
  const obj = {};
  obj[site] = JSON.stringify(opt);
  storage.set(obj, msg, show_note);
}

export function save_default_options() {
  save_options(config.options_key, 'Password options');
}

export function load_default_options() {
  storage.get(config.options_key, (json) => {
    let opt = config.options.default;
    if (json != null) opt = JSON.parse(json);
    update_passwd_options(opt);
    console.log(`default options ${JSON.stringify(opt)}`);
    load_site_options(set_tabindex);
  });
}

// Ugly hack. For gen_passwd to know whether options are loaded, saved, etc.
const OPTION_STATE = { NOT_FOUND: 1, LOADED: 2, SAVED: 3, CHANGED: 4 };
let site_option_state = OPTION_STATE.NOT_FOUND;

function save_site_options(show_note = true) {
  const site = val('site');
  save_options(site, `Options for <b>${site}</b>`, show_note);
  site_option_state = OPTION_STATE.SAVED;
}

function load_site_options(cb = null) {
  const site = val('site');
  if (!site) { if (cb) cb(); return; } // no #site element (options page) or empty
  if (site_option_state === OPTION_STATE.LOADED || site_option_state === OPTION_STATE.SAVED) {
    if (cb) cb();
    return;
  }
  console.log(`loading options for ${site}`);
  storage.get(site, (json) => {
    if (json != null) {
      site_option_state = OPTION_STATE.LOADED;
      const opt = JSON.parse(json);
      console.log(`loaded options for ${site}: ${json}`);
      update_passwd_options(opt);
      if (not_enough_input()) notify(`Option for <b>${site}</b> loaded.`);
    } else {
      site_option_state = OPTION_STATE.NOT_FOUND;
    }
    if (cb) cb();
  });
}

// ------------------------------------------------------------------
// Event handlers
// ------------------------------------------------------------------

function not_enough_input() {
  return val('site') === '' || val('salt') === '' || val('passphrase') === '';
}

// Save site options and generate password.
export async function gen_passwd(show_note = true) {
  const site = val('site');

  let opt_msg = '';
  let options_saved = false;
  // make sure we save password options even if password is not generated
  if (site !== '') {
    if (site_option_state === OPTION_STATE.LOADED) {
      opt_msg = 'Using loaded options.';
    } else if (site_option_state === OPTION_STATE.NOT_FOUND || site_option_state === OPTION_STATE.CHANGED) {
      save_site_options(NO_NOTE);
      options_saved = true;
      opt_msg += 'Options also saved.';
    }
  }

  if (not_enough_input()) {
    if (options_saved) notify(`Options for <b>${site}</b> saved.`);
    return false;
  }

  const input = gather_input();
  const p = await passwdgen.generate(input);
  setVal('passwd', p);

  const msg = `Password for <b>${site}</b> generated. <br />`;
  if (show_note) notify(`${msg} ${opt_msg}`);
  return true;
}

let lastInputTime = 0;
const delayTime = 500;

function delay_call(cb, delay = delayTime) {
  const triggerTime = lastInputTime = Date.now();
  setTimeout(() => {
    if (triggerTime === lastInputTime) cb();
  }, delay);
}

export function site_update() {
  // update lastInputTime here, so the delayed gen_passwd will not trigger
  lastInputTime = Date.now();
  site_option_state = OPTION_STATE.CHANGED;

  // Equivalent of the old typeahead "updater": when the field holds a site we
  // already have options for (e.g. picked from the datalist), load them and
  // generate right away.
  const site = val('site');
  if (knownSites.has(site)) {
    site_option_state = OPTION_STATE.NOT_FOUND; // allow load_site_options to run
    load_site_options(() => gen_passwd());
  }
}

export function site_keypress(e) {
  if (e.key === 'Enter') gen_passwd();
}

export function delay_gen_passwd() {
  delay_call(gen_passwd);
}

export function salt_update() {
  storage.set_salt(val('salt'));
  delay_gen_passwd();
}

export function username_update() {
  if (val('site') === '') return;
  delay_call(save_site_options);
}

export function passwd_option_update() {
  const site = val('site');
  if (site === '') return;
  site_option_state = OPTION_STATE.CHANGED;
  gen_passwd();
}

export function passwd_onclick() {
  $('passwd').select();
}

export function passphrase_keypress(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    toggle_passphrase();
  }
}

function toggle_passphrase() {
  const pp = $('passphrase');
  if (pp.value === '') return;
  pp.type = pp.type === 'password' ? 'text' : 'password';
  pp.focus();
  // do not auto select; put cursor at the end
  const end = pp.value.length;
  pp.setSelectionRange(end, end);
}

// ------------------------------------------------------------------
// Initialization
// ------------------------------------------------------------------

function set_site_typeahead() {
  storage.load_all_sites((sites) => {
    knownSites = new Set(sites);
    const list = $('site-list');
    if (!list) return;
    list.innerHTML = '';
    for (const s of sites) {
      const opt = document.createElement('option');
      opt.value = s;
      list.appendChild(opt);
    }
  });
}

function set_tabindex() {
  let index = 1;
  for (const id of ['salt', 'passphrase', 'site', 'passwd', 'username']) {
    const e = $(id);
    if (e && e.value === '') {
      e.tabIndex = index;
      if (index === 1) e.focus();
      index++;
    }
  }
}

export function init() {
  console.log('ui init');

  site_option_state = OPTION_STATE.NOT_FOUND;

  const stored_salt = storage.get_salt();
  if (stored_salt != null) setVal('salt', stored_salt);

  load_default_options();
  set_site_typeahead();
}
