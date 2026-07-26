# 知乎操作栏宽度修正

一个配合“知乎美化”“知乎增强”使用的本地 Userscript，修复知乎推荐流、内容列表和搜索结果页中“赞同 / 评论 / 分享”操作栏的宽度与位置错位，并补齐首次进入搜索页时缺失的宽屏布局。

当前版本：`0.8.2`

## 强依赖

> [!IMPORTANT]
> 本脚本**不能独立使用**，强依赖下列两个脚本同时安装并启用：
>
> - [知乎增强](https://greasyfork.org/zh-CN/scripts/419081-zhihu-enhancement)
> - [知乎美化](https://greasyfork.org/zh-CN/scripts/412212-%E7%9F%A5%E4%B9%8E%E7%BE%8E%E5%8C%96)
>
> 本项目只修复这两个脚本叠加使用后产生的操作栏布局问题，不提供它们本身的功能。

## 适用场景

同时启用会调整知乎卡片结构或样式的脚本后，可能出现：

- 普通卡片底部操作栏与卡片正文宽度不一致；
- 页面底部的 fixed / sticky 操作栏比卡片更宽或左右偏移；
- 展开内容后，非 fixed 操作栏仍沿用错误的位置；
- 搜索结果页操作栏出现额外边距、内边距或嵌套栏宽度异常。
- 搜索结果展开后，“收起”按钮被内层操作行挤到卡片右侧之外；
- 个人主页动态流中的想法操作栏因双层缩进而向右错位；
- 从推荐页首次进入搜索页时，右侧“大家都在搜”等信息仍然显示，刷新后才消失。

本脚本只补正本地页面布局，不替代“知乎美化”或“知乎增强”，也不负责内容过滤和功能增强。如果页面没有上述问题，无需安装。

## 安装

1. 在 Chrome 或 Edge 中安装 Tampermonkey。
2. 安装并启用 [知乎增强](https://greasyfork.org/zh-CN/scripts/419081-zhihu-enhancement) 和 [知乎美化](https://greasyfork.org/zh-CN/scripts/412212-%E7%9F%A5%E4%B9%8E%E7%BE%8E%E5%8C%96)。
3. 打开 [`zhihu-action-width-fix.user.js`](./zhihu-action-width-fix.user.js) 的源码。
4. 在 Tampermonkey 中新建脚本，用该文件完整内容替换编辑器内容并保存。
5. 确保本脚本在上述两个依赖脚本之后运行，然后刷新知乎页面。

更新时再次复制仓库中的脚本内容，覆盖 Tampermonkey 里的旧版本即可。

## 工作原理

脚本不再用固定 CSS 猜测宽度，而是在页面状态变化后动态测量：

1. 常驻注入搜索页主栏和右栏规则，覆盖知乎 SPA 跳转时“知乎美化”未重新注入搜索页宽屏 CSS 的情况；
2. 找到操作栏对应的 `.TopstoryItem`、`.List-item`、`.Card` 或搜索结果内容容器；
3. 读取容器真实的 `left`、`width` 和正文左右缩进；
4. 对普通、展开和 fixed 操作栏分别同步宽度、边距与位置；
5. 归一化搜索结果页和想法卡片的嵌套操作栏，消除重复间距，并为展开态的“收起”按钮保留空间；
6. 在滚动、窗口缩放以及 DOM 的 class/style 变化后，通过 `requestAnimationFrame` 合并并重新执行校正。

## 数据与权限

- 匹配范围：`https://www.zhihu.com/*`
- Userscript 权限：仅 `GM_addStyle`
- 不读取账号信息；
- 不调用知乎接口；
- 不发送网络请求；
- 不执行关注、点赞、屏蔽等账号操作。

## 已知边界

脚本依赖知乎当前 DOM 类名和卡片结构。知乎改版，或其他脚本修改布局策略后，可能需要调整选择器和测量逻辑。

出现回归时，优先检查：

- `.ContentItem-actions`
- `.RichContent-actions`
- `.ContentItem-action`
- `.Sticky`
- `.is-fixed`
- `.is-bottom`
- `.TopstoryItem`
- `.List-item`
- `.SearchResult-Card`
- `.Card`

## 验证

先做语法检查：

```powershell
node --check .\zhihu-action-width-fix.user.js
node --test --test-isolation=none .\test\userscript-source.test.js
```

然后在知乎网页手工检查以下状态：

- 推荐流卡片折叠态；
- 推荐流卡片展开后的普通操作栏；
- 滚动到底部出现的 fixed / sticky 操作栏；
- 搜索结果页的折叠态与展开态；
- 个人主页动态流中的想法卡片；
- 从推荐页通过顶部搜索框首次进入搜索页，确认无需刷新即可隐藏右栏并扩展主栏；
- 调整浏览器窗口宽度后重新对齐。

文章所述 v0.6.0 曾于 2026-07-05 在 Tampermonkey + Chrome/Edge 环境验证；仓库当前脚本为后续的 v0.8.2，增加了搜索结果页和想法卡片处理，并修复了嵌套操作栏及“收起”按钮溢出、个人主页想法操作栏错位及 SPA 首次进入搜索页时宽屏规则缺失的问题。

## 版本记录

见 [CHANGELOG.md](./CHANGELOG.md)。
