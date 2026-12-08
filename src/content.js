// Amazing Amazon — LibGen search shortcuts on Amazon book pages.
// Version 2.4.0 — converted from the GreasyFork userscript
// "Amazing Amazon LibGen integration" v2.3.3 (MIT) by klaufir / VeigaPunk.
// Fork changes in this build: unbloated and privacy-hardened.
//   - Removed: unused ISBN extraction, prototype extensions,
//     debug logging, userscript self-update headers.
//   - No permissions at all (the v2.1.0 store build's `tabs` permission
//     was unused — this code calls no chrome.* API).
//   - No network calls, no data storage, no background, or remote code.
//     The only network contact is the browser navigating to libgen.li
//     when the user clicks a search button.
// Runs fully local in the browser.
(function () {
  'use strict';

  // Tiny local book icon (inline SVG data URI, no network request).
  // Replaces the ~2-3 KB base64 LibGen logo from the userscript.
  var LIBGEN_ICON = 'data:image/svg+xml,' +
    '%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' ' +
    'stroke=\'%230a4d8c\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E' +
    '%3Cpath d=\'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z\'/%3E' +
    '%3Cpath d=\'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z\'/%3E%3C/svg%3E';

  // Local template helper (replaces the old prototype extensions).
  // Returns null when a required placeholder has no value.
  function templateKeys(template) {
    var keys = [];
    var regex = /{(\w+)}/g;
    var match;
    while ((match = regex.exec(template)) !== null) {
      if (keys.indexOf(match[1]) === -1) keys.push(match[1]);
    }
    return keys;
  }

  function formatUrl(template, data) {
    var keys = templateKeys(template);
    for (var i = 0; i < keys.length; i++) {
      if (data[keys[i]] == null || data[keys[i]] === '') return null;
    }
    return template.replace(/{(\w+)}/g, function (_match, key) {
      return encodeURIComponent(data[key]);
    });
  }

  function hasAnyCategory(nodeIds, categories) {
    var categorySet = new Set(categories);
    for (var i = 0; i < nodeIds.length; i++) {
      if (categorySet.has(nodeIds[i])) return true;
    }
    return false;
  }

  var SEARCH_ENGINES = {
    'libgen.li': {
      'Author + Title':
        'https://libgen.li/index.php?req={author}%20{title}&columns%5B%5D=t&columns%5B%5D=a&objects%5B%5D=f&objects%5B%5D=e&objects%5B%5D=s&objects%5B%5D=a&objects%5B%5D=p&objects%5B%5D=w&topics%5B%5D=l&topics%5B%5D=c&topics%5B%5D=f&topics%5B%5D=a&topics%5B%5D=m&topics%5B%5D=r&topics%5B%5D=s&res=100&filesuns=all',
      'Title':
        'https://libgen.li/index.php?req={title}&columns%5B%5D=t&objects%5B%5D=f&objects%5B%5D=e&objects%5B%5D=s&objects%5B%5D=a&objects%5B%5D=p&objects%5B%5D=w&topics%5B%5D=l&topics%5B%5D=c&topics%5B%5D=f&topics%5B%5D=a&topics%5B%5D=m&topics%5B%5D=r&topics%5B%5D=s&res=100&filesuns=all',
      'Author':
        'https://libgen.li/index.php?req={author}&columns%5B%5D=a&objects%5B%5D=f&objects%5B%5D=e&objects%5B%5D=s&objects%5B%5D=a&objects%5B%5D=p&objects%5B%5D=w&topics%5B%5D=l&topics%5B%5D=c&topics%5B%5D=f&topics%5B%5D=a&topics%5B%5D=m&topics%5B%5D=r&topics%5B%5D=s&res=100&filesuns=all'
    }
  };

  function getNodeId(aElem) {
    if (!aElem || !aElem.href) return null;
    try {
      return new URLSearchParams(new URL(aElem.href).search).get('node');
    } catch (e) {
      return null;
    }
  }

  function getNodeIds() {
    var nodeIds = Array.from(
      document.querySelectorAll('div#wayfinding-breadcrumbs_feature_div a')
    ).map(getNodeId);
    var subNavIds = Array.from(
      document.querySelectorAll('div#nav-subnav a')
    ).map(getNodeId);
    return nodeIds.concat(subNavIds).filter(function (e) { return !!e; });
  }

  function hasBookCategory() {
    var bookCategories = [
      '154606011', '283155', '341689031', '266239', '530886031', '186606',
      '695398031', '301061', '2980423011', '916520', '976389031', '1634753031'
    ];
    return hasAnyCategory(getNodeIds(), bookCategories);
  }

  function hasBookElements() {
    return (
      document.querySelector('div#nav-progressive-subnav div.celwidget div a')
        ?.getAttribute('data-id') === '/amz-books/store' ||
      !!document.querySelector('span.book_details-fiona_pages') ||
      !!document.querySelector('span.book_details-isbn10') ||
      !!document.querySelector('span.book_details-isbn13')
    );
  }

  function getTitleElem() {
    return document.getElementById('productTitle') ||
      document.getElementById('title') ||
      document.getElementById('ebooksTitle');
  }

  function getAuthor() {
    return Array.from(document.querySelectorAll('span.author a'))
      .map(function (e) { return e.innerText; }).join(', ') ||
      Array.from(document.querySelectorAll('div.authorName'))
        .map(function (e) { return e.innerText; }).join(', ');
  }

  function getTitle() {
    var titleElem = getTitleElem();
    return (titleElem.innerText || '').split('(')[0].split('[')[0].trim();
  }

  // Only title + author are read now. The userscript also extracted
  // ISBN-10/13, but no search rule ever used them, so that code is gone.
  function getPageData() {
    var pageData = { author: getAuthor(), title: getTitle() };
    return Object.fromEntries(
      Object.entries(pageData).filter(function (entry) { return !!entry[1]; })
    );
  }

  function createIconElement() {
    var img = document.createElement('img');
    img.setAttribute('src', LIBGEN_ICON);
    img.setAttribute('alt', '');
    img.style.height = '1.25em';
    return img;
  }

  function ensureStyles() {
    if (document.getElementById('libgen-search-styles')) return;
    var style = document.createElement('style');
    style.id = 'libgen-search-styles';
    style.textContent = [
      '.libgen-search-box{margin:0 0 12px 0;padding:10px 12px;border:1px solid #d5d9d9;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(15,17,17,.08);}',
      '.libgen-search-header{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:8px;}',
      '.libgen-search-title{line-height:1.1;color:#0f1111;}',
      '.libgen-search-row{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;margin:6px 0;transform:translateX(-10px);}',
      '.libgen-search-btn{margin:0;}',
      '.libgen-search-btn .a-button-text{white-space:nowrap;padding:0 10px;line-height:29px;color:#2162a1;}',
      '.ebooks_mobile .libgen-search-box{margin:12px;}'
    ].join('');
    (document.head || document.documentElement).appendChild(style);
  }

  function createMainDiv() {
    ensureStyles();
    var existingOuterDiv = document.getElementById('libgen-search-root');
    if (existingOuterDiv) return existingOuterDiv;

    var outerDiv = document.createElement('div');
    outerDiv.id = 'libgen-search-root';
    outerDiv.className = 'a-size-base libgen-search-box';

    var dp = document.getElementById('dp');
    if (dp && dp.className.trim() === 'ebooks_mobile') {
      dp.insertBefore(outerDiv, document.getElementsByClassName('a-container')[0]);
    } else {
      var title = getTitleElem();
      title.parentNode.prepend(outerDiv);
    }

    var headingDiv = document.createElement('div');
    headingDiv.className = 'libgen-search-header';

    var headingSpan = document.createElement('span');
    headingSpan.innerText = 'LibGen Search';
    headingSpan.className = 'a-size-large libgen-search-title';

    headingDiv.appendChild(createIconElement());
    headingDiv.appendChild(headingSpan);
    outerDiv.appendChild(headingDiv);
    return outerDiv;
  }

  function createEngineDiv(outerDiv, engineId) {
    var existing = document.getElementById(engineId);
    if (existing) existing.remove();
    var engineDiv = document.createElement('div');
    engineDiv.className = 'libgen-search-row';
    engineDiv.id = engineId;
    outerDiv.appendChild(engineDiv);
  }

  function createLink(href, text) {
    var button = document.createElement('span');
    button.className = 'a-button a-button-base a-button-small libgen-search-btn';
    var buttonInner = document.createElement('span');
    buttonInner.className = 'a-button-inner';
    var a = document.createElement('a');
    a.href = href;
    a.innerText = text;
    a.className = 'a-button-text';
    buttonInner.appendChild(a);
    button.appendChild(buttonInner);
    return button;
  }

  function initializeUI() {
    if (!hasBookCategory() && !hasBookElements()) return false;

    var titleElem = getTitleElem();
    if (!titleElem) return false;

    var pageData = getPageData();
    if (!Object.keys(pageData).length) return false;

    var outerMainDiv = createMainDiv();

    for (var searchEngineName in SEARCH_ENGINES) {
      createEngineDiv(outerMainDiv, searchEngineName);
      var rules = SEARCH_ENGINES[searchEngineName];
      for (var ruleName in rules) {
        var linkUrl = formatUrl(rules[ruleName], pageData);
        if (linkUrl) {
          document.getElementById(searchEngineName)
            .appendChild(createLink(linkUrl, ruleName));
        }
      }
    }
    return true;
  }

  var attempts = 0;
  var maxAttempts = 80;
  var retryDelayMs = 150;
  var pollTimer = null;
  var observer = null;

  function stopRetrying() {
    if (pollTimer) clearInterval(pollTimer);
    if (observer) observer.disconnect();
  }

  if (!initializeUI()) {
    pollTimer = setInterval(function () {
      attempts += 1;
      if (initializeUI() || attempts >= maxAttempts) stopRetrying();
    }, retryDelayMs);

    observer = new MutationObserver(function () {
      if (initializeUI()) stopRetrying();
    });
    observer.observe(document.documentElement || document, {
      childList: true,
      subtree: true
    });
  }
})();
