// Site-name parsing and small UI helpers, ported from src/lib/util.coffee.
import { config } from './config.js';

export const SHOW_NOTE = true;
export const NO_NOTE = false;

function host_is_ip(host) {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  for (const pt of parts) {
    if (pt.length === 0 || pt.length > 3) return false;
    const n = Number(pt);
    if (Number.isNaN(n) || n < 0 || n > 255) return false;
  }
  return true;
}

const top_level_dm = {
  net: true, org: true, edu: true, com: true, ac: true, co: true,
};

function parse_hostname(url) {
  try {
    return new URL(url).hostname;
  } catch (e) {
    return '';
  }
}

function host2domain(host) {
  if (host_is_ip(host)) return ''; // IP address has no domain
  const lastDot = host.lastIndexOf('.');
  if (lastDot === -1) return ''; // simple host name has no domain

  const parts = host.split('.');
  const n = parts.length;
  if (n > 2 && top_level_dm[parts[n - 2]]) {
    return parts.slice(n - 3, n).join('.');
  }
  return parts.slice(n - 2, n).join('.');
}

export function parse_site(url) {
  if (!url) return '';
  if (url.substr(0, 9) === 'chrome://') return '';
  if (url.substr(0, 7) === 'file://') return '';
  return host2domain(parse_hostname(url));
}

// Write a message into the #info box (and the console, like the original).
export function notify(msg) {
  console.log(msg.replace(/<[^>]*>/g, ''));
  const info = document.getElementById('info');
  if (info) info.innerHTML = msg;
}
