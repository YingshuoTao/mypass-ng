# Privacy Policy — MyPass (Manifest V3)

_Last updated: 2026-06-18_

MyPass is a browser extension that generates a different password for each
website from a single passphrase you type. It runs **entirely on your device**.

## Data we collect

**None.** MyPass does not collect, transmit, sell, or share any personal or
usage data. There are:

- **No** remote servers and **no** network requests of any kind.
- **No** analytics, telemetry, tracking, advertising, or cookies.
- **No** account, sign-in, or third-party services.

## What is stored, and where

Everything stays in your own browser:

- **Per-site password options** (symbol count, length, generation, hash
  iterations, and an optional user name) are saved with
  `chrome.storage.sync`. If you have Chrome Sync enabled, Google syncs this
  data across your own signed-in Chrome instances; it is never sent to us.
- **Your "salt"** (a non-secret label you choose) is stored in the
  extension's local `localStorage`.
- **Your passphrase is never stored** — not on disk, not in memory beyond the
  moment of generation, and never transmitted. That is why you re-type it each
  time.

Generated passwords are derived deterministically (PBKDF2-HMAC-SHA512 +
HMAC-SHA512, the One Shall Pass v2 algorithm) and are not saved anywhere.

## Permissions

- **`activeTab`** — When you open the popup, the extension reads the **current
  tab's URL** only, to pre-fill the "site" field. It does not use the broad
  `tabs` permission and cannot read your browsing history.
- **`storage`** — To save the per-site options described above.

## Data deletion

Remove a site's saved options from the extension's Options page, or clear all
data by removing the extension. Synced data is governed by your Google account's
Chrome Sync settings.

## Contact

Questions or issues: https://github.com/YingshuoTao/mypass-ng/issues

## Attribution

MyPass is a Manifest V3 port of the original
[MyPass](https://github.com/cyfdecyf/mypass) by Chen Yufei (MIT, © 2013). The
password algorithm is [One Shall Pass v2](https://github.com/maxtaco/oneshallpass)
by Maxwell Krohn.

---

### 中文摘要

MyPass 完全在本地运行：**不收集、不上传任何数据**，无网络请求、无统计追踪。各站点的
密码参数存于 `chrome.storage.sync`（由你自己的 Chrome 账号同步），“盐”存于本地
`localStorage`；**口令绝不存储**。`activeTab` 仅用于读取当前标签网址来预填站点，
`storage` 仅用于保存上述参数。
