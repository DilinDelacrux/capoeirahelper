# Roda Lab - Capoeira PWA

Roda Lab 是一个纯前端 Capoeira 学习 PWA。当前没有构建工具，直接用原生 JavaScript ES Modules、CSS、静态 JSON 数据和 Service Worker。项目适合部署到 GitHub Pages、Cloudflare Pages、EdgeOne Pages 等静态托管服务。

## 当前状态

- 仓库：`https://github.com/DilinDelacrux/CapoeiraApp.git`
- 主分支：`main`
- 当前推荐 Pages 地址：`https://dilindelacrux.github.io/CapoeiraApp/`
- 本地开发服务：`node server.js`，默认 `http://127.0.0.1:4173`
- 手机局域网测试：双击 `mobile.cmd`，或运行 `.\mobile.ps1`，脚本会打印手机可访问的 LAN URL
- PWA：已有 `manifest.webmanifest` 和 `sw.js`，但 Android Chrome 完整安装通常需要 HTTPS；局域网 HTTP 不一定显示“安装应用”

## 运行方式

```powershell
cd E:\_codex_temp\capoeira-pwa
node server.js
```

手机局域网测试：

```powershell
.\mobile.ps1
```

脚本会监听 `0.0.0.0:4173`，并输出类似：

```text
http://192.168.x.x:4173
```

手机和电脑必须在同一个 Wi-Fi。

## 部署

这是静态站，不需要构建。

GitHub Pages 推荐设置：

- `Settings` -> `Pages`
- `Source`: `Deploy from a branch`
- `Branch`: `main`
- `Folder`: `/root`

推送：

```powershell
git push
```

## 功能模块

### 首页

首页提供入口卡片：知识、动作、歌曲、节奏，以及辅助工具。

辅助工具包括：

- `#berimbauTuner` Berimbau 调音器
- `#metronome` 节拍器
- `#lessonPlanner` 课程清单和运行模式
- `#rodaTimer` Roda 换人计时
- `#warmupChecklist` 热身动作清单

### Knowledge 知识库

入口：`#knowledge`

当前分类：

- 历史
- Roda
- 文化
- 葡语入门
- 歌曲与音乐

当前重点内容：

- 历史卡片按 `The Little Capoeira Book` 的结构改写：引言、起源、奴隶制时期、奴隶解放时期、宾巴与帕斯蒂尼亚、近年、20 世纪 70/80 年代、现代 capoeira
- 文化卡片：`Malícia`、`Malandragem`、`Mandinga`
- 音乐卡片：歌曲类型、记谱法、Berimbau 调音
- Roda 卡片：先观察再进入、倾听音乐与伙伴

知识索引：`assets/data/knowledge.json`

文章正文：`assets/data/knowledge/<chapter-key>.json`

修改知识内容后，如果手机或部署环境缓存明显没刷新，更新 `js/data.js` 里的 `knowledge.json?v=<n>`。

### Songs 歌曲

入口：`#songs`

数据：`assets/data/songs.json`

当前约 32 首歌，支持搜索、筛选、歌词中葡英显示、完成度标记和默认伴奏。

### Rhythms 节奏

入口：`#rhythms`

数据：`assets/data/rhythms.json`

当前约 12 条节奏数据。播放器使用 Web Audio 和 `assets/audio/` 中的采样，支持分轨启停、BPM、当前拍高亮。

### Actions 动作

入口：`#actions`

数据：`assets/data/actions.json`

动作详情以 GIF 演示和说明为主，支持分类、搜索、收藏。

### Berimbau 调音器

入口：`#berimbauTuner`

文件：`js/views/berimbau-tuner.js`

当前规则：

- 和弦调音：Gunga = `B♭ / A#` 233.08Hz，Médio = D，Viola = F，使用浏览器 Web Audio 纯音
- 相邻调音：只播放 Gunga 采样 `assets/audio/berimbau-gunga-open.wav`，Médio/Viola 靠耳朵调相邻关系
- 已兼容 `window.webkitAudioContext`

## 路由

主要 hash 路由在 `js/router.js`：

- `#home`
- `#knowledge`
- `#knowledge/<chapter-key>`
- `#actions`
- `#action/<action-id>`
- `#songs`
- `#song/<song-id>`
- `#rhythms`
- `#rhythm/<rhythm-id>`
- `#berimbauTuner`
- `#metronome`
- `#lessonPlanner`
- `#rodaTimer`
- `#warmupChecklist`

## 数据文件

- `assets/data/knowledge.json`：知识索引
- `assets/data/knowledge/*.json`：知识正文，`body` 是 HTML 字符串
- `assets/data/songs.json`：歌曲与歌词
- `assets/data/rhythms.json`：节奏谱
- `assets/data/samples.json`：音频采样配置
- `assets/data/actions.json`：动作数据
- `assets/data/knowledge-cards.json`：首页知识推荐映射

## PWA 注意事项

- Android Chrome 完整安装通常要求 HTTPS。
- GitHub Pages 地址可以用于安装测试。
- 局域网 `http://192.168.x.x:4173` 适合功能测试，但不保证出现“安装应用”。
- 当前 manifest 只有 SVG icon；如果 Android Chrome 安装体验不完整，下一步补 `192x192` 和 `512x512` PNG 图标。

## 开发注意

- 项目无构建步骤，改文件后刷新即可。
- 改 JSON 后先跑：

```powershell
node -e "JSON.parse(require('fs').readFileSync('assets/data/knowledge.json','utf8')); console.log('ok')"
```

- 改 JS 后先跑：

```powershell
node --check js/data.js
node --check js/router.js
```

- 每次修改后按用户习惯提交本地 git。

## 最近重要改动

- 新增 GitHub Pages/PWA 部署路径说明
- 新增 `mobile.ps1` / `mobile.cmd` 用于手机局域网测试
- 重写历史知识卡片，按 `The Little Capoeira Book` 结构组织
- 新增并整理 `Malícia`、`Malandragem`、`Mandinga` 三张文化卡片
- 新增 `记谱法` 知识卡片
- 新增 Berimbau 调音器模块
- 新增课程清单运行模式、热身清单、Roda 计时器、节拍器