#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const argv = process.argv.slice(2);
function arg(name, fallback) {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
}
const root = path.resolve(arg("--dir", process.cwd()));
const outDir = path.resolve(arg("--out", path.join(process.cwd(), "artifacts/layout")));
const allowFail = argv.includes("--allow-fail");
const widths = [1920, 1440, 1280, 1024, 768, 412, 390, 360];
const themes = ["dark", "light"];
const figureSelector = ".ss-3d-machine,.ss-machine-accent,.ss-gallery-machine,.ss-modular-factory,.visual";
const contentTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".woff": "font/woff", ".woff2": "font/woff2",
  ".ttf": "font/ttf", ".ico": "image/x-icon"
};
const results = [];
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = path.resolve(root, relative);
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403).end("Forbidden"); return;
  }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": contentTypes[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  });
});
function report(label, pass, detail = "") {
  const item = { label, pass, detail };
  results.push(item);
  process.stdout.write(`${pass ? "PASS" : "FAIL"} ${label}${detail ? " — " + detail : ""}\n`);
}
async function waitFor3D(page) {
  try {
    await page.waitForFunction(() =>
      document.body.classList.contains("ss3d-ready") ||
      document.body.classList.contains("ss3d-fallback"), null, { timeout: 8500 });
  } catch {}
}
async function inspect(page, width, theme, language) {
  const data = await page.evaluate(({ figureSelector }) => {
    const rect = el => {
      const r = el.getBoundingClientRect();
      return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom };
    };
    const figures = [...document.querySelectorAll(figureSelector)].filter(el => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
    });
    const textNodes = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6,p,span,small,strong,label,a,button,input,select,textarea,summary,th,td,li")]
      .filter(el => {
        if (el.closest(figureSelector)) return false;
        if (el.closest("#ss3d-stage")) return false;
        if (el.closest('[aria-hidden="true"]')) return false;
        const s = getComputedStyle(el), r = el.getBoundingClientRect();
        return s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0;
      });
    const overlaps = [];
    for (const fig of figures) {
      const fr = rect(fig);
      for (const node of textNodes) {
        const tr = rect(node);
        const w = Math.min(fr.right,tr.right)-Math.max(fr.x,tr.x);
        const h = Math.min(fr.bottom,tr.bottom)-Math.max(fr.y,tr.y);
        if (w > 4 && h > 4) overlaps.push({
          figure: fig.className?.baseVal || fig.className || fig.id || fig.tagName.toLowerCase(),
          text: node.id ? "#" + node.id : node.tagName.toLowerCase() + (node.className?.baseVal || node.className ? "." + String(node.className?.baseVal || node.className).trim().replace(/\s+/g,".") : ""),
          width: Math.round(w), height: Math.round(h),
          figureRect:fr, textRect:tr,
          figurePosition:getComputedStyle(fig).position,
          figureGridRow:getComputedStyle(fig).gridRow,
          figureGridColumn:getComputedStyle(fig).gridColumn
        });
      }
    }
    const headings = [...document.querySelectorAll("main section h2")].map(el => {
      const wrap = el.closest(".wrap");
      if (!wrap) return null;
      return { heading: el.id || el.textContent.trim().slice(0,36), delta: Math.abs(rect(el).x - rect(wrap).x) };
    }).filter(Boolean);
    const controls = [...document.querySelectorAll("button,form a,input,select,textarea")].filter(el => {
      const s = getComputedStyle(el);
      return s.display !== "none" && s.visibility !== "hidden" && el.getClientRects().length;
    }).map(el => ({ selector: el.id ? "#" + el.id : el.tagName.toLowerCase() + (el.className ? "." + String(el.className).trim().replace(/\s+/g,".") : ""), height: rect(el).height }));
    const heroFigure = document.querySelector("#demo.hero .visual .ss-modular-factory img");
    const heroFigureStyle = heroFigure ? getComputedStyle(heroFigure) : null;
    const heroFigureRect = heroFigure ? rect(heroFigure) : null;
    const heroFigureOk = !!heroFigure && heroFigureRect.width > 0 && heroFigureRect.height > 0 &&
      heroFigureStyle.display !== "none" && heroFigureStyle.visibility !== "hidden";
    const legacySceneRequested = performance.getEntriesByType("resource").some(e => e.name.includes("/js/scene.js"));
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overlaps,
      headings,
      controls,
      heroFigureOk, heroFigureRect, legacySceneRequested,
      theme: document.documentElement.dataset.theme,
      language: document.documentElement.lang,
      heroLayout:(() => {
        const hero=document.querySelector("#demo"), copy=hero?.querySelector(".copy"),
          visual=hero?.querySelector(".visual"), factories=hero?.querySelector("#factories");
        return {
          heroDisplay:hero?getComputedStyle(hero).display:null,
          copyDisplay:copy?getComputedStyle(copy).display:null,
          visualPosition:visual?getComputedStyle(visual).position:null,
          visualGridRow:visual?getComputedStyle(visual).gridRow:null,
          visualRect:visual?rect(visual):null,
          factoriesGridRow:factories?getComputedStyle(factories).gridRow:null,
          factoriesRect:factories?rect(factories):null
        };
      })()
    };
  }, { figureSelector });
  const prefix = `width=${width} theme=${theme} lang=${language}`;
  report(`${prefix} horizontal-overflow`, data.scrollWidth <= data.innerWidth, `scrollWidth=${data.scrollWidth}, viewport=${data.innerWidth}`);
  report(`${prefix} figure-overlap`, data.overlaps.length === 0, data.overlaps.slice(0,12).map(x => `${x.figure} [${x.figurePosition}; row ${x.figureGridRow}; ${Math.round(x.figureRect.x)},${Math.round(x.figureRect.y)} ${Math.round(x.figureRect.width)}×${Math.round(x.figureRect.height)}] ↔ ${x.text} [${Math.round(x.textRect.x)},${Math.round(x.textRect.y)} ${Math.round(x.textRect.width)}×${Math.round(x.textRect.height)}] (${x.width}×${x.height}px)`).join("; ") || "no intersections >4px");
  const misaligned = data.headings.filter(x => x.delta > 2);
  report(`${prefix} heading-alignment`, misaligned.length === 0, misaligned.map(x => `${x.heading}: ${x.delta.toFixed(1)}px`).join("; ") || `${data.headings.length} headings within 2px`);
  if (width <= 768) {
    const small = data.controls.filter(x => x.height < 44);
    report(`${prefix} touch-targets`, small.length === 0, small.map(x => `${x.selector}: ${x.height.toFixed(1)}px`).join("; ") || `${data.controls.length} visible controls ≥44px`);
  } else {
    report(`${prefix} touch-targets`, true, "not required above 768px");
  }
  report(`${prefix} theme-language`, data.theme === theme && data.language === language, `actual=${data.theme}/${data.language}`);
  if(width<=767) report(`${prefix} hero-flow-geometry`, !!data.heroLayout.visualRect && !!data.heroLayout.factoriesRect && data.heroLayout.visualRect.bottom <= data.heroLayout.factoriesRect.y + 1, JSON.stringify(data.heroLayout));
  report(`${prefix} modular-hero-figure`, data.heroFigureOk, data.heroFigureOk ? JSON.stringify(data.heroFigureRect) : "current modular factory image is not visible");
  report(`${prefix} legacy-scene-removed`, !data.legacySceneRequested, data.legacySceneRequested ? "obsolete scene.js was requested" : "obsolete scene.js is not loaded");
  return data;
}
async function scrollLazy(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(240, Math.floor((await page.evaluate(() => innerHeight)) * .68));
  for (let y = 0; y < height; y += step) {
    await page.evaluate(y => window.scrollTo(0, y), y);
    await page.waitForTimeout(55);
  }
  await page.waitForTimeout(850);
  await page.evaluate(() => window.scrollTo({ top:0, left:0, behavior:"instant" }));
  await page.waitForTimeout(850);
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"] });
  try {
    for (const width of widths) for (const theme of themes) {
      const height = width <= 767 ? 844 : 900;
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      const fontResponses = [];
      const legacyFontRequests = [];
      const adorBoldResponses = [];
      page.on("request", request => {
        if (request.url().includes("li-ador-noirrit-av2-basic.woff2")) legacyFontRequests.push(request.url());
      });
      page.on("response", response => {
        if (/fonts.*(googleapis|gstatic).*com/.test(response.url())) {
          fontResponses.push({ url: response.url(), status: response.status() });
        }
        if (response.url().includes("ador-bold.ttf")) adorBoldResponses.push({ url: response.url(), status: response.status() });
      });
      page.on("requestfailed", request => {
        if (/fonts.*(googleapis|gstatic).*com/.test(request.url())) errors.push("font request failed: " + request.url());
      });
      page.on("console", msg => { if (msg.type() === "error") errors.push("console: " + msg.text()); });
      page.on("pageerror", error => errors.push("pageerror: " + error.message));
      await page.addInitScript(t => localStorage.setItem("shilposhare-theme", t), theme);
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      await waitFor3D(page);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => document.fonts.load('700 16px "Ador"', "ShilpoShare Escrow Gazipur"));
      report("width=" + width + " theme=" + theme + " Ador Bold font request 200", adorBoldResponses.some(item => item.status === 200), JSON.stringify(adorBoldResponses));
      if (width === 1920 && theme === "dark") {
        const fontState = await page.evaluate(() => ({
          family: getComputedStyle(document.body).fontFamily,
          interBold: document.fonts.check('700 16px "Inter"', "Escrow protected Verified factory Gazipur Narayanganj EN"),
          bengaliBold: document.fonts.check('700 16px "Noto Sans Bengali"', "বাংলা শিল্প"),
          loadedFaces: [...document.fonts].filter(face => face.status === "loaded").map(face => face.family)
        }));
        report("bold Latin font ready", fontState.interBold, fontState.family + "; loaded=" + fontState.loadedFaces.join(", "));
        report("bold Bengali font ready", fontState.bengaliBold, "loaded=" + fontState.loadedFaces.join(", "));
        report("Google Fonts CSS response 200", fontResponses.some(item => item.url.includes("fonts.googleapis.com") && item.status === 200), JSON.stringify(fontResponses.filter(item => item.url.includes("fonts.googleapis.com"))));
        report("Google Fonts binary response 200", fontResponses.some(item => item.url.includes("fonts.gstatic.com") && item.status === 200), JSON.stringify(fontResponses.filter(item => item.url.includes("fonts.gstatic.com"))));
      }
      await scrollLazy(page);
      for (const language of ["bn","en"]) {
        const actual = await page.locator("html").getAttribute("lang");
        if (actual !== language) await page.locator("#langToggle").click();
        await page.waitForFunction(lang => document.documentElement.lang === lang, language);
        await page.waitForTimeout(80);
        await inspect(page, width, theme, language);
        if ([1440,390].includes(width)) {
          const file = path.join(outDir, `${width}-${theme}-${language}.png`);
          await page.screenshot({ path:file, fullPage:true, animations:"disabled" });
          report(`screenshot ${path.basename(file)}`, fs.existsSync(file), file);
        }
        const typographyState = await page.evaluate(async () => {
          const logo = [...document.querySelectorAll('.brand-name')].find(el => el.textContent.includes('ShilpoShare'));
          const hero = document.querySelector('h1');
          const sectionHeading = document.querySelector('main section h2') || document.querySelector('h2');
          const paragraph = [...document.querySelectorAll('p')].find(el => el.textContent.trim());
          if (!logo || !hero || !sectionHeading || !paragraph) return { found:false };
          const sample = 'ShilpoShare Escrow Gazipur';
          await document.fonts.load('700 16px "Ador"', sample);
          const family = el => getComputedStyle(el).fontFamily;
          const hasAdor = el => family(el).split(',').map(value => value.trim().replace(/[\"']/g, '')).includes('Ador');
          const bodyFamily = family(paragraph);
          return { found:true, logoFamily:family(logo), heroFamily:family(hero), h2Family:family(sectionHeading), bodyFamily,
            logoAdor:hasAdor(logo), heroAdor:hasAdor(hero), h2Ador:hasAdor(sectionHeading),
            loaded:document.fonts.check('700 16px "Ador"', sample), bodyReadable:bodyFamily.includes('Inter') && bodyFamily.includes('Noto Sans Bengali') };
        });
        report('width=' + width + ' theme=' + theme + ' lang=' + language + ' logo-hero-h2-Ador-loaded', typographyState.found && typographyState.logoAdor && typographyState.heroAdor && typographyState.h2Ador && typographyState.loaded, JSON.stringify(typographyState));
        report('width=' + width + ' theme=' + theme + ' lang=' + language + ' body-uses-Inter-Noto', typographyState.found && typographyState.bodyReadable, JSON.stringify(typographyState));
      }
      report(`width=${width} theme=${theme} no-legacy-font-requests`, legacyFontRequests.length === 0, legacyFontRequests.join(", ") || "no legacy font requests");
      report(`width=${width} theme=${theme} console-errors`, errors.length === 0, errors.slice(0,8).join("; ") || "none");
      await page.close();
    }
    report("legacy forced-WebGL fallback test removed", true, "the site now uses the modular factory figure, not the retired Three.js fallback");


    const summary = {
      root, widths, themes, total: results.length,
      passed: results.filter(x => x.pass).length,
      failed: results.filter(x => !x.pass).length,
      results
    };
    fs.writeFileSync(path.join(outDir,"layout-results.json"), JSON.stringify(summary,null,2));
    console.log(`\nSUMMARY ${summary.passed}/${summary.total} checks passed; ${summary.failed} failed.`);
    if (summary.failed && !allowFail) process.exitCode = 1;
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
