# MyPass — Manifest V3 (现代 Chrome 版)

这是 [MyPass](https://github.com/cyfdecyf/mypass) Chrome 扩展的重构版本，适配最新版 Chrome。

> **基于原作者 [Chen Yufei (cyfdecyf)](https://github.com/cyfdecyf) 的 [MyPass](https://github.com/cyfdecyf/mypass)
> 重构，MIT 协议，© 2013 Chen Yufei。** 密码生成算法源自
> [One Shall Pass v2](https://github.com/maxtaco/oneshallpass)（Maxwell Krohn）。
> 完整许可见 [`LICENSE`](LICENSE)。本项目只是把它移植到 Manifest V3 并去除依赖，
> 算法与生成结果均未改变。

原版是 2013 年的 **Manifest V2** 扩展，用 CoffeeScript + Browserify 构建，依赖 jQuery 和
Bootstrap。当前 Chrome 已彻底停用 Manifest V2，且原仓库里的构建产物（`*-bundle.js`）是
`.gitignore` 掉的，没有构建工具链根本无法加载。

## 这次重构做了什么

- **Manifest V2 → V3**：`browser_action` → `action`，`manifest_version: 3`。
- **去掉构建步骤**：不再需要 Node / CoffeeScript / Browserify。源码就是可直接加载的
  原生 ES 模块（`type="module"`），改完即用。
- **去掉所有第三方依赖**：移除 jQuery、Bootstrap，以及自带的 CryptoJS。
  - 加解密改用浏览器**原生 Web Crypto**（`crypto.subtle` 的 PBKDF2-HMAC-SHA512 +
    HMAC-SHA512），不再捆绑 12 年前的 CryptoJS。
  - UI 改为原生 DOM + 轻量 CSS；站点自动补全用原生 `<datalist>` 代替 Bootstrap typeahead。
- **算法零改动**：密码生成结果与旧版**逐字节一致**（见下文「兼容性」），现有用户升级后
  生成的密码不会变。

## 目录结构

```
chrome-mv3/
├── manifest.json            # Manifest V3
├── LICENSE                  # MIT（保留原作者 © 2013 Chen Yufei）
├── popup.html               # 弹窗页面
├── options.html             # 选项页面
├── css/style.css            # 取代 Bootstrap 的极简样式
├── icons/                   # 图标（沿用原版）
└── js/
    ├── config.js            # 存储键、默认选项（与原版一致）
    ├── msgpack.js           # 与 purepack@0.0.16 字节级兼容的 msgpack 打包器
    ├── passwdgen.js         # 密码生成算法（基于原生 Web Crypto；移植自 passwdgen.coffee）
    ├── util.js              # 站点名解析、通知
    ├── storage.js           # chrome.storage.sync + localStorage（盐）
    ├── ui.js                # 共用 UI 逻辑
    ├── popup.js             # 弹窗入口
    └── options.js           # 选项页入口
```

## 安装（加载未打包扩展）

1. 打开 `chrome://extensions`
2. 右上角打开「开发者模式」
3. 点「加载已解压的扩展程序」，选择本 `chrome-mv3` 目录

## 兼容性（为什么密码不变）

密码算法链路：`PBKDF2-HMAC-SHA512(口令, 盐, 2^hashes 次)` 派生 512 位密钥 →
对 `msgpack(["OneShallPass v2.0", 盐, 站点, generation, i])` 做 `HMAC-SHA512` →
Base64 → 按规则筛选/替换符号。重构后：

1. **加解密用原生 Web Crypto**（`crypto.subtle`）替换 CryptoJS。已逐字节核对：
   - 派生密钥与 CryptoJS 的自定义 PBKDF2 循环结果完全一致（其 `key_mode=1` 即标准
     PBKDF2 的首个分块索引）；
   - 同一组输入下，最终密码与 CryptoJS 版**逐字节相同**（见下方回归值）。
2. **msgpack 打包**（`js/msgpack.js`）按 `purepack@0.0.16` 旧规范实现：字符串 `raw` +
   UTF-8、长度大端序。打包字节与手工推导的 purepack 输出逐字节相符。

回归基准（`盐=a@b.com`，`口令=correct horse battery staple`，`站点=google.com`，
`长度=16`，`generation=1`，`hashes=2^8`）：

| 符号数 | 生成密码 |
|---|---|
| 0 | `Vw2VgNXFa3CUcyK0` |
| 1 | `;w2VgNXFa3CUcyK0` |
| 2 | `;w2;gNXFa3CUcyK0` |

迁移到 Web Crypto 前后，以上三个值完全不变；弹窗完整交互流程（从当前标签解析站点 →
输入盐/口令 → 回车生成 → 自动保存站点选项 → 口令明文切换）端到端无报错。

存储格式（`chrome.storage.sync` 的站点选项、`localStorage` 里的盐、各键名）与原版保持一致，
因此以**相同扩展 ID** 发布后，老用户已同步的站点选项可无缝继续使用。

## 权限

| 权限 | 用途 |
|---|---|
| `activeTab` | 点开弹窗时临时读取**当前标签页的网址**，用于预填“站点”。不申请宽泛的 `tabs`，因此不会出现“读取你的浏览记录”提示。 |
| `storage` | 用 `chrome.storage.sync` 保存各站点的密码参数（符号数/长度/代数/哈希次数、可选用户名）。 |

**隐私**：MyPass 不收集、不上传任何数据，无网络请求、无统计追踪；口令绝不存储。
详见 [`../PRIVACY.md`](../PRIVACY.md)。

## 致谢 / Credits

- 原始 **MyPass**：[Chen Yufei (cyfdecyf)](https://github.com/cyfdecyf/mypass) —— MIT，© 2013。
- 密码算法 **One Shall Pass v2**：[Maxwell Krohn (maxtaco)](https://github.com/maxtaco/oneshallpass)。
- 图标：@naruil（沿用原版）。

本仓库（Manifest V3 移植与重构）同样以 MIT 协议发布，并保留上述全部署名。
