const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const userscriptPath = path.join(__dirname, '..', 'zhihu-action-width-fix.user.js');
const userscript = fs.readFileSync(userscriptPath, 'utf8');
const actionSelectorSource = userscript.slice(
  userscript.indexOf('const ACTION_SELECTOR'),
  userscript.indexOf('const CONTENT_SELECTOR'),
);
const normalizeNestedActionSource = userscript.slice(
  userscript.indexOf('const normalizeNestedAction'),
  userscript.indexOf('const alignActionBar'),
);
const alignActionBarSource = userscript.slice(
  userscript.indexOf('const alignActionBar'),
  userscript.indexOf('const alignActionBars'),
);

test('搜索结果页不会把评论和时间控件扩成整行宽度', () => {
  assert.doesNotMatch(
    userscript,
    /\.SearchResult-Card\s+\.ContentItem-actions\s*>\s*\.ContentItem-action/,
    '嵌套操作行也带有 ContentItem-actions；该选择器会继续命中其评论和时间控件',
  );
  assert.doesNotMatch(
    userscript,
    /\.SearchResult-Card\s+\.RichContent-actions\s*>\s*\.ContentItem-action/,
    '嵌套操作行也可能带有 RichContent-actions；不要把其子控件设为 100% 宽',
  );
  assert.doesNotMatch(
    userscript,
    /querySelector\(['"]:scope\s*>\s*\.ContentItem-action['"]\)/,
    '普通操作栏的直接子元素可能是按钮；不能只凭 ContentItem-action 识别嵌套操作行',
  );
  assert.match(
    userscript,
    /:scope\s*>\s*\.ContentItem-actions\.ContentItem-action/,
    '嵌套操作行必须同时具有容器类和单项类',
  );
});

test('想法操作栏只校正外层并清除内层重复横向缩进', () => {
  assert.match(
    actionSelectorSource,
    /\.ContentItem-actions:not\(\.ContentItem-action\):not\(\.PinToolbar-actions\)/,
    '想法内层 PinToolbar-actions 不应再次按卡片宽度校正',
  );
  assert.match(
    normalizeNestedActionSource,
    /:scope\s*>\s*\.PinToolbar-actions/,
    '想法专用操作栏应作为嵌套操作行归一化',
  );
  for (const property of ['padding-left', 'padding-right']) {
    assert.match(
      normalizeNestedActionSource,
      new RegExp(`nested\\.style\\.setProperty\\('${property}',\\s*'0',\\s*'important'\\)`),
      `想法嵌套操作行应清除重复的 ${property}`,
    );
  }
});

test('搜索页宽屏规则在 SPA 首次进入前已经常驻', () => {
  assert.match(
    userscript,
    /\.SearchMain\s*\{[^}]*width:\s*inherit\s*!important;/s,
    '搜索主栏应继承容器宽度',
  );
  assert.match(
    userscript,
    /\.SearchMain\s*\+\s*div\s*\{[^}]*display:\s*none\s*!important;/s,
    '搜索右栏应由常驻 CSS 隐藏，以覆盖 SPA 首次进入',
  );
});

test('外层宽度修正不覆盖原生纵向间距', () => {
  for (const property of ['margin-bottom', 'padding-top', 'padding-bottom']) {
    assert.doesNotMatch(
      alignActionBarSource,
      new RegExp(`['"]?${property}['"]?\\s*[:,)]`),
      `外层宽度修正不应改写 ${property}`,
    );
  }
});

test('嵌套操作行清除重复继承的纵向样式', () => {
  for (const property of ['margin-bottom', 'padding-top', 'padding-bottom']) {
    assert.match(
      normalizeNestedActionSource,
      new RegExp(`nested\\.style\\.setProperty\\('${property}',\\s*'0',\\s*'important'\\)`),
      `嵌套操作行应清除 ${property}`,
    );
  }
});

test('搜索展开态的嵌套操作行不会占满外层并把收起按钮挤出', () => {
  assert.match(
    normalizeNestedActionSource,
    /querySelector\(':scope > \.ContentItem-rightButton'\)/,
    '只应在外层确实存在收起按钮时收窄内层操作行',
  );
  assert.match(
    normalizeNestedActionSource,
    /nested\.style\.setProperty\('width',\s*'auto',\s*'important'\)/,
    '搜索结果内层操作行应按按钮内容宽度布局',
  );
  assert.match(
    normalizeNestedActionSource,
    /nested\.style\.setProperty\('flex-shrink',\s*'1',\s*'important'\)/,
    '窗口变窄时内层操作行应允许为收起按钮保留空间',
  );
});
