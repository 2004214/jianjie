# 个人简介 3D 走廊网站

一个**完全本地运行**的交互式 3D 个人简介网站（React Three Fiber + Vite）。

走进一条手绘风格的 3D 走廊，走廊两侧共 **5 扇门**，按顺序对应 5 个板块：

1. **个人简介** — 关于我、教育背景
2. **竞赛** — 竞赛经历与获奖情况
3. **技能** — 技能特长与作品
4. **学生干部经历** — 组织、职责与成绩
5. **关于** — 联系方式、兴趣爱好

每扇门后都是一个**公告栏房间**：公告栏上的信息卡片点击后会放大成详情卡片，上方展示照片，下方展示介绍文字。

## ✨ 功能特点

- 3D 走廊 + 开门动画 + 地图传送 + 音效，全部本地资源，**断网可完整运行**
- 每条信息支持 **1 张主图 + 介绍文字**
- 网页内**编辑模式**：上传照片、修改文字、增删条目
- 数据保存在浏览器 localStorage，支持**导出 / 导入 JSON 备份**
- 移除了 Sanity CMS、PostHog 统计、Google 字体等全部联网依赖

## 🚀 本地运行

需要 Node.js 20+：

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:5173` 即可。

构建生产版本：

```bash
npm run build
npm run preview
```

## ✏️ 编辑模式（添加照片 / 修改文字）

进入编辑模式有两种方式：

- 点击右下角的 **✎ 编辑** 按钮
- 网址加上 `#edit`（如 `http://localhost:5173/#edit`）

编辑面板中你可以：

- 修改**姓名 / 称呼**和**副标题**（会同步到走廊欢迎区）
- 展开每个板块，**新增 / 删除 / 编辑**信息条目
- 为条目**上传照片**（自动压缩为最长边 1200px 的 JPEG，节省存储空间）
- **导出数据**：把全部内容保存为 JSON 文件
- **导入数据**：从备份 JSON 恢复内容
- **恢复默认**：清空编辑内容，回到占位示例

> 注意：内容保存在本机浏览器的 localStorage 中。换浏览器、清除浏览器数据会丢失编辑内容，请养成**定期导出备份**的习惯。

## 📁 目录结构

```
src/
├── data/siteContent.js          # 默认内容 + localStorage 读写
├── context/SiteContentContext.jsx  # 内容状态与编辑模式
├── hooks/useSiteContent.js      # 内容 hook
├── components/canvas/rooms/Bulletin/  # 公告栏房间
├── components/ui/EditMode.jsx   # 编辑模式面板
└── components/ui/GlobalOverlay.jsx    # 放大详情卡片
```

详细改造说明见 [docs/改造说明.md](docs/改造说明.md)。
