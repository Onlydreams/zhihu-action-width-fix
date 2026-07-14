# AGENTS.md

## 项目范围

这是一个零构建、零运行时依赖的 Tampermonkey Userscript 项目。权威实现是仓库根目录的 `zhihu-action-width-fix.user.js`。

## 修改原则

- 保持最小改动，不引入打包器、框架或依赖，除非需求明确要求。
- 修复应针对知乎真实 DOM 和几何关系，避免用固定像素或 `calc(...)` 猜测卡片宽度。
- 修改选择器前，检查推荐流、列表页、搜索结果页，以及折叠、展开、fixed / sticky 状态，防止只修一个入口。
- 保留 `requestAnimationFrame` 合并更新，避免在 scroll、resize 和 MutationObserver 回调中直接重复测量布局。
- 不增加知乎 API 调用、账号数据读取、自动交互或额外网络请求。
- 注释只说明布局差异、兼容性原因或非显然边界。

## 版本与文档

- 修改可观察行为时，更新 Userscript 头部的 `@version`。
- 同步更新 `README.md` 中的当前版本、行为说明和验证矩阵。
- 在 `CHANGELOG.md` 记录面向用户的变化。
- 不要把博客文章中的旧版内嵌源码反向覆盖仓库当前实现。

## 验证要求

每次修改至少运行：

```powershell
node --check .\zhihu-action-width-fix.user.js
node --test --test-isolation=none .\test\userscript-source.test.js
```

涉及选择器、尺寸或位置逻辑时，还需在 Tampermonkey 中手工验证：

1. 推荐流折叠态；
2. 推荐流展开后的非 fixed 状态；
3. 页面底部 fixed / sticky 状态；
4. 搜索结果页折叠态和展开态；
5. 从推荐页通过顶部搜索框首次进入搜索页，确认右栏无需刷新即可隐藏；
6. 浏览器窗口缩放后的重新对齐。

无法完成浏览器实测时，应明确记录未验证项，不把语法检查表述为功能验证。
