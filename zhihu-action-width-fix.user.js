// ==UserScript==
// @name         知乎操作栏宽度修正
// @namespace    local.zhihu-action-width-fix
// @version      0.8.2
// @description  修复知乎美化导致的操作栏错位，以及首次进入搜索页时宽屏布局未生效。
// @match        https://www.zhihu.com/*
// @run-at       document-idle
// @grant        GM_addStyle
// ==/UserScript==

(function () {
  'use strict';

  GM_addStyle(`
    /* 知乎美化只按首次加载路径注入搜索页规则，常驻规则用于覆盖 SPA 跳转。 */
    .SearchMain {
      width: inherit !important;
    }

    .SearchMain + div {
      display: none !important;
    }

    .TopstoryItem .ContentItem-actions:not(.ContentItem-action):not(.PinToolbar-actions),
    .TopstoryItem .RichContent-actions:not(.ContentItem-action),
    .List-item .ContentItem-actions:not(.ContentItem-action):not(.PinToolbar-actions),
    .List-item .RichContent-actions:not(.ContentItem-action) {
      box-sizing: border-box !important;
      transform: none !important;
    }
  `);

  const ACTION_SELECTOR = [
    '.TopstoryItem .ContentItem-actions:not(.ContentItem-action):not(.PinToolbar-actions)',
    '.TopstoryItem .RichContent-actions:not(.ContentItem-action)',
    '.List-item .ContentItem-actions:not(.ContentItem-action):not(.PinToolbar-actions)',
    '.List-item .RichContent-actions:not(.ContentItem-action)',
  ].join(',');

  const CONTENT_SELECTOR = [
    '.ContentItem-title',
    '.QuestionItem-title',
    '.ContentItem-meta',
    '.RichContent',
    '.RichText',
  ].join(',');

  const isVisible = (element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const findLayoutRoot = (actions) => {
    const searchCard = actions.closest('.SearchResult-Card');
    const contentItem = actions.closest('.ContentItem');
    if (searchCard && contentItem) return contentItem;

    return actions.closest('.TopstoryItem, .List-item, .Card');
  };

  const findContentInsets = (card, cardRect) => {
    const content = Array.from(card.querySelectorAll(CONTENT_SELECTOR)).find(isVisible);
    if (!content) return { left: 16, right: 16 };

    const contentRect = content.getBoundingClientRect();
    return {
      left: clamp(Math.round(contentRect.left - cardRect.left), 0, 40),
      right: clamp(Math.round(cardRect.right - contentRect.right), 0, 40),
    };
  };

  const normalizeNestedAction = (actions) => {
    const nested = actions.querySelector(
      [
        ':scope > .ContentItem-actions.ContentItem-action',
        ':scope > .RichContent-actions.ContentItem-action',
        ':scope > .PinToolbar-actions',
      ].join(','),
    );
    if (!nested) return;

    nested.style.setProperty('box-sizing', 'border-box', 'important');
    nested.style.setProperty('margin-left', '0', 'important');
    nested.style.setProperty('margin-right', '0', 'important');
    nested.style.setProperty('transform', 'none', 'important');

    if (nested.classList.contains('PinToolbar-actions')) {
      // 想法卡片已经由外层操作栏提供正文缩进，内层不再重复增加横向 padding。
      nested.style.setProperty('width', '100%', 'important');
      nested.style.setProperty('max-width', '100%', 'important');
      nested.style.setProperty('padding-left', '0', 'important');
      nested.style.setProperty('padding-right', '0', 'important');
      return;
    }

    const rightButton = actions.querySelector(':scope > .ContentItem-rightButton');
    if (rightButton) {
      // 搜索结果的“收起”按钮是内层操作行的并列项，内层不能独占外层宽度。
      nested.style.setProperty('width', 'auto', 'important');
      nested.style.setProperty('max-width', '100%', 'important');
      nested.style.setProperty('min-width', '0', 'important');
      nested.style.setProperty('flex-shrink', '1', 'important');
    } else {
      nested.style.setProperty('width', '100%', 'important');
      nested.style.setProperty('max-width', '100%', 'important');
    }

    nested.style.setProperty('margin-bottom', '0', 'important');
    nested.style.setProperty('padding-top', '0', 'important');
    nested.style.setProperty('padding-bottom', '0', 'important');
  };

  const alignActionBar = (actions) => {
    const card = findLayoutRoot(actions);
    if (!card || !isVisible(actions)) return;

    const cardRect = card.getBoundingClientRect();
    if (cardRect.width <= 0) return;

    const computed = getComputedStyle(actions);
    const cardLeft = Math.round(cardRect.left);
    const cardWidth = Math.round(cardRect.width);
    const inset = findContentInsets(card, cardRect);
    actions.style.setProperty('box-sizing', 'border-box', 'important');
    actions.style.setProperty('width', `${cardWidth}px`, 'important');
    actions.style.setProperty('max-width', `${cardWidth}px`, 'important');
    actions.style.setProperty('padding-left', `${inset.left}px`, 'important');
    actions.style.setProperty('padding-right', `${inset.right}px`, 'important');
    actions.style.setProperty('transform', 'none', 'important');

    normalizeNestedAction(actions);

    if (computed.position === 'fixed') {
      actions.style.setProperty('left', `${cardLeft}px`, 'important');
      actions.style.setProperty('right', 'auto', 'important');
      actions.style.setProperty('margin-left', '0', 'important');
      actions.style.setProperty('margin-right', '0', 'important');
      return;
    }

    const parent = actions.parentElement;
    if (!parent) return;

    const parentRect = parent.getBoundingClientRect();
    const marginLeft = Math.round(cardRect.left - parentRect.left);

    actions.style.setProperty('left', 'auto', 'important');
    actions.style.setProperty('right', 'auto', 'important');
    actions.style.setProperty('margin-left', `${marginLeft}px`, 'important');
    actions.style.setProperty('margin-right', '0', 'important');
  };

  const alignActionBars = () => {
    document.querySelectorAll(ACTION_SELECTOR).forEach(alignActionBar);
  };

  let alignQueued = false;
  const queueAlign = () => {
    if (alignQueued) return;
    alignQueued = true;
    requestAnimationFrame(() => {
      alignQueued = false;
      alignActionBars();
    });
  };

  alignActionBars();
  window.addEventListener('scroll', queueAlign, { passive: true });
  window.addEventListener('resize', queueAlign);

  new MutationObserver(queueAlign).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style'],
  });
})();
