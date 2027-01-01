# Flow 浅色助手

给桌面版 Google Flow 首页和项目编辑器用的非官方 Chrome / Edge 扩展。默认使用雾蓝主题和简体中文。只想先看中文，可以直接打开 [Flow 中文入口](https://flow.google.com/?hl=zh-CN)。

## 安装到这台电脑或其他电脑

1. [从 GitHub 下载项目 ZIP](https://github.com/Castor6/flow-custom-theme/archive/refs/heads/main.zip)，解压到准备长期保留的目录。找到 `flow-custom-theme-main/extension` 文件夹，里面应该直接能看到 `manifest.json`。如果已克隆仓库，直接用仓库里的 `extension` 文件夹。
2. 在 Chrome 地址栏打开 `chrome://extensions`，或在 Edge 打开 `edge://extensions`。
3. 开启「开发者模式」或「开发人员模式」，点击「加载已解压的扩展程序」或「加载解压缩」，选择第 1 步的文件夹。安装后要保留这个文件夹。
4. 在扩展菜单固定「Flow 浅色助手」，点「打开 Flow」。已打开的旧页面在保存草稿后手动刷新一次。

官方图文步骤见 [Chrome 加载本地扩展](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world?hl=zh-cn#load-unpacked) 和 [Edge 旁加载扩展](https://learn.microsoft.com/zh-cn/microsoft-edge/extensions/getting-started/extension-sideloading)。日常使用无需 Node.js 或单独的翻译服务。

![扩展设置](docs/settings.png)

## 使用

- **配色**可选雾蓝、纸白、暖白或原主题。切换后，已经加载扩展的 Flow 标签页会立即更新。
- **优先使用简体中文**通过 `hl=zh-CN` 请求 Flow 自己的本地化界面。扩展只给未指定语言的首页和项目链接添加参数，保留已有查询参数和锚点。要临时看英文可以打开 [Flow 英文入口](https://flow.google.com/?hl=en)。
- **切换语言**不会强制重载编辑器。关闭中文后，点击「打开 Flow」从无语言参数的首页重新进入。原链接如果带有 `hl=zh-CN`，刷新后仍会显示中文。
- **补译范围**包括首页推荐横幅、14 个快速操作的说明、部分操作名称和智能体设置。新功能和服务端文案可能还有英文，模型名称保留原文。
- **恢复原站**可选择「原主题」并关闭中文，或在浏览器扩展管理页停用扩展，保存草稿后从 [Flow 默认入口](https://flow.google.com/) 重新打开。「恢复默认」按钮恢复的是扩展的雾蓝和中文设置。

## 实际页面预览

以下为登录状态下的局部预览，已避开账号、项目名和作品。预览图片不会打入扩展包。

![浅色主题下的 Google 应用图标](docs/google-apps.png)

![独立输入框的圆角和浅色阴影](docs/composer.png)

![Flow 首页的提示框、推荐和快速流程](docs/home.png)

![项目编辑器的智能体模式选择与提示框](docs/editor.png)

## 多台电脑和更新

- 每台电脑都需要加载一次扩展。只复制 `extension` 文件夹即可得到相同的默认设置。
- 扩展通过 [storage.sync](https://developer.chrome.com/docs/extensions/reference/api/storage#property-sync) 只保存配色和中文开关。实际同步取决于浏览器、账号与同步设置。Chrome 和 Edge 之间按各自的设置使用，不依赖跨浏览器同步。
- 本地版手动更新。解压新版本覆盖原文件夹，在扩展管理页点击该扩展的「重新加载」，再刷新 Flow。不要同时加载两个版本。
- 如果需要让更多设备随版本自动更新，可以按 [Chrome 官方分发流程](https://developer.chrome.com/docs/extensions/how-to/distribute?hl=zh-cn) 发布。选择 [不公开列出](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution) 后，知道商店链接的人都能安装。当前版本没有发布到任何商店。

## 权限和实现

- 站点权限仅限 `https://flow.google.com/*`。首页和项目页都支持多账号路径，例如 `/u/2/` 和 `/u/2/project/…`。语言规则仅处理这些位置的顶层 GET 导航，不改写接口、生成请求或媒体下载。
- 复用 Flow 自带的 `light-theme` 配色，单独调整提示框、导航和弹窗。没有对页面、图片、视频、画布应用反色滤镜。
- 只在简体中文界面，对指定组件中的已知界面文案做本地替换，跳过编辑区、项目标题和素材内容。扩展没有外部翻译请求、远程脚本、遥测或 API 密钥。
- Flow 改版时，优先核对 `extension/theme.css` 的组件选择器和 `extension/translations.js` 的界面文案。扩展清单的 [key](https://developer.chrome.com/docs/extensions/reference/manifest/key) 是公开标识材料，便于从不同目录加载时保持同一扩展 ID。

## 开发与验证

扩展源码可以直接加载。需要独立的本地构建目录时，运行 `npm run build`，在浏览器中加载 `dist/flow-light/`。后续更新时重新构建并在扩展管理页点击「重新加载」即可。

下面的命令仅供维护和自动化测试使用，需要 Node.js 22 和 npm。

```powershell
npm ci
npx playwright-core install chromium
npm test
npm run pack:extension
```

打包后，`dist/` 下会生成只包含扩展文件的 ZIP。将它解压到其他电脑后，可直接加载包含 `manifest.json` 的解压目录。

指定已安装的桌面浏览器复测，或通过 `FLOW_TEST_DIR` 指向解压后的目录。

```powershell
$env:FLOW_TEST_CHANNEL = 'chrome'
npm test
$env:FLOW_TEST_CHANNEL = 'msedge'
npm test
Remove-Item Env:FLOW_TEST_CHANNEL
```

测试使用独立临时浏览器配置和本地模拟页面，覆盖语言路由、动态补译、原文恢复、草稿保护和多标签页换色。正式版 Chrome 通过测试实例的扩展加载接口运行。打包脚本仅收录运行时文件，Windows 使用系统的 tar.exe，其他平台使用 zip。
