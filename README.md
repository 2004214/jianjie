# jianjie
# 改造说明：从 ITom 作品集 → 个人简介 3D 走廊网站

启动命令：
npm run dev
## 一、本次改造做了什么

原项目是 Tomasz "ITom" Szmajda 的英文 3D 作品集（4 扇门：Gallery / Studio / About / Contact，数据来自 Sanity CMS，含 PostHog 统计与 Google 字体）。

改造后成为**完全本地、离线可用**的中文个人简介站：

- 走廊改为 **5 扇门**，顺序：个人简介 → 竞赛 → 技能 → 学生干部经历 → 关于
- 四间专用房间（Gallery/Studio/About/Contact）合并为一个通用**公告栏房间**（`BulletinRoom`）
- 新增**网页内编辑模式**（`EditMode`），照片与文字保存在浏览器 localStorage
- 新增 `siteContent` 数据层与 `useSiteContent()` hook
- 移除 Sanity CMS、PostHog、Google Fonts、`functions/sanity-cdn`、`portfolio-itom` Sanity 子项目、`seo-plugin.js`

## 二、数据模型

```js
{
  meta: {
    name: '我的名字',      // 走廊欢迎区姓名
    subtitle: '欢迎来到我的个人空间',
    avatar: '',            // 预留（暂未使用）
  },
  sections: [
    {
      id: 'profile',        // profile / competition / skills / leadership / about
      title: '个人简介',    // 门牌、房间标题、地图均读取这里，编辑可同步
      icon: '👤',
      items: [
        { id: 'profile-1', title: '关于我', image: 'dataURL 或路径', description: '介绍文字' },
      ],
    },
  ],
}
```

存储位置：`localStorage['personal-site-content-v1']`。

## 三、关键文件与接口

| 文件 | 作用 |
| --- | --- |
| `src/data/siteContent.js` | 默认占位内容、localStorage 读写、校验导入 |
| `src/context/SiteContentContext.jsx` | Provider：`updateMeta / updateSection / addItem / updateItem / deleteItem / resetAll / exportData / importData / toggleEditMode` |
| `src/hooks/useSiteContent.js` | 对外 hook |
| `src/components/canvas/rooms/Bulletin/BulletinRoom.jsx` | 公告栏房间（卡片 → 点击放大） |
| `src/components/ui/EditMode.jsx` | 编辑面板 + 右下角入口 + `#edit` |
| `src/components/ui/GlobalOverlay.jsx` | 放大详情卡片（新增 `layout: 'bulletin'`：上图片下文字） |

场景接口变更：roomId 从 `gallery/studio/about/contact` 改为 `profile/competition/skills/leadership/about`，已同步到 `CorridorSegment`、`DoorSection`、`RoomInterior`、`TeleportRoom`、`NavigationUI`、`useDocumentMeta`、`ScreenReaderOverlay`。

## 四、3D 中文字体说明

3D 场景内的 Text 需要支持中文的字体文件。本项目将系统的 `simhei.ttf`（黑体）复制为 `public/fonts/SimHei.ttf`，用于：

- 走廊欢迎区姓名 / 副标题（`HeroText`）
- 五扇门的门牌（`DoorSection`）
- 公告栏标题与卡片（`BulletinRoom`）
- 入口鸭子气泡台词（`EntranceDoors`）

如需更换字体，替换该文件或修改对应组件的 `font` 路径即可。

## 五、验收清单

- [ ] `npm install && npm run dev` 后打开 `localhost:5173`，入口门可进入
- [ ] 走廊依次出现 5 扇门：个人简介 / 竞赛 / 技能 / 学生干部经历 / 关于
- [ ] 每扇门进入后是公告栏，点击卡片弹出放大详情（上图片下文字）
- [ ] `#edit` 或右下角按钮进入编辑模式：改名、改文字、传照片、增删条目
- [ ] 刷新页面后编辑内容仍在（localStorage）
- [ ] 导出 / 导入 JSON 可完整备份恢复；恢复默认可用
- [ ] DevTools 断网（Offline）下刷新，无网络报错、全部资源本地加载
- [ ] `npm run build` 构建成功

## 六、后续可选优化

- `meta.avatar` 接入走廊/入口头像（当前保留原手绘形象）
- 公告栏卡片缩略图（3D 卡片目前只显示标题，放大后才有图片）
- 本地文件存储（如 Tauri / Electron / 本地小服务）替代 localStorage，容量更大
