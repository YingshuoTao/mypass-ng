# Chrome Web Store — listing content (copy-paste)

Upload package: `mypass-mv3.zip` (built from `chrome-mv3/`).
Privacy policy URL: `https://github.com/YingshuoTao/mypass-ng/blob/master/PRIVACY.md`

## Name
MyPass

## Summary (short, ≤132 chars)
Generate a different strong password for every site from one passphrase — all local, nothing stored or uploaded.

## Description
Generate a different, strong password for every website from a single
passphrase — without ever storing or uploading anything.

MyPass derives passwords deterministically in your browser using
PBKDF2-HMAC-SHA512 + HMAC-SHA512 (the One Shall Pass v2 algorithm). The same
passphrase + site always yields the same password, so there is nothing to sync
or back up, and nothing to leak.

Features
• One passphrase → unique password per site
• Configurable length, number of symbols, "generation", and hash iterations
• Per-site options saved (and optionally synced) via Chrome storage
• Current site auto-filled from the active tab
• 100% local: no servers, no network requests, no tracking, no accounts
• Your passphrase is never stored

Open source (MIT): https://github.com/YingshuoTao/mypass-ng

## Category
Productivity

## Language
English (works in any language)

## Single purpose (required field)
MyPass generates website passwords locally from a user-supplied passphrase. That
is its only purpose.

## Permission justifications (required)
- activeTab: When the user opens the popup, the extension reads only the current
  tab's URL to pre-fill the "site" field so the user doesn't have to type it. No
  broad host or tabs access is requested.
- storage: Saves per-site password options (symbol count, length, generation,
  hash iterations, optional user name) so they persist and sync across the
  user's own Chrome via chrome.storage.sync.

## Data usage disclosures (Privacy practices tab)
Check "I do NOT collect or use user data" for all categories. MyPass makes no
network requests and transmits nothing. Tick the three certification boxes:
- Not selling/transferring data to third parties (true)
- Not using data for unrelated purposes (true)
- Not using data to determine creditworthiness/lending (true)

## Screenshots
At least one 1280×800 (or 640×400) image — a screenshot of the popup is enough.

## Credits / attribution
Manifest V3 port of MyPass by Chen Yufei (cyfdecyf), MIT © 2013
(https://github.com/cyfdecyf/mypass). Password algorithm: One Shall Pass v2 by
Maxwell Krohn (https://github.com/maxtaco/oneshallpass). Icon by @naruil.
