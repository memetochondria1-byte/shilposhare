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
    const bodyClass = document.body.className;
    const stageElement = document.querySelector("#ss3d-stage");
    const stage = document.querySelector("#ss3d-stage canvas");
    const fallback = document.querySelector(".visual .ss-modular-factory img, .visual .machine-svg");
    const sceneScriptRequested = performance.getEntriesByType("resource").some(e => e.name.includes("/js/scene.js"));
    const canvasPresent = !!document.getElementById("ss3d-canvas");
    const stageOk = document.body.classList.contains("ss3d-ready") && !!stage && rect(stage).width > 0 && rect(stage).height > 0;
    const fallbackOk = document.body.classList.contains("ss3d-fallback") && !!fallback && getComputedStyle(fallback).display !== "none" && getComputedStyle(fallback).visibility !== "hidden";
    const sceneDebug = { sceneScriptRequested, canvasPresent, stagePresent:!!stageElement };
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overlaps,
      headings,
      controls,
      stageOk, fallbackOk, sceneDebug, bodyClass,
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
  report(`${prefix} threejs-stage`, data.stageOk, data.stageOk ? "Three.js canvas visible" : JSON.stringify({bodyClass:data.bodyClass,...data.sceneDebug}));
  if (data.fallbackOk) report(`${prefix} svg-fallback`, true, "SVG fallback visible");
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
      page.on("console", msg => { if (msg.type() === "error") errors.push("console: " + msg.text()); });
      page.on("pageerror", error => errors.push("pageerror: " + error.message));
      await page.addInitScript(t => localStorage.setItem("shilposhare-theme", t), theme);
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
      await waitFor3D(page);
      await page.evaluate(() => document.fonts.ready);
      await scrollLazy(page);
      if ([1440,390].includes(width)) {
        const file = path.join(outDir, `${width}-${theme}-bn.png`);
        await page.screenshot({ path:file, fullPage:true, animations:"disabled" });
        report(`screenshot ${path.basename(file)}`, fs.existsSync(file), file);
      }
      for (const language of ["bn","en"]) {
        const actual = await page.locator("html").getAttribute("lang");
        if (actual !== language) await page.locator("#langToggle").click();
        await page.waitForFunction(lang => document.documentElement.lang === lang, language);
        await page.waitForTimeout(80);
        await inspect(page, width, theme, language);
      }
      report(`width=${width} theme=${theme} console-errors`, errors.length === 0, errors.slice(0,8).join("; ") || "none");
      await page.close();
    }
    const fallbackPage = await browser.newPage({ viewport:{width:390,height:844}, deviceScaleFactor:1 });
    const fallbackErrors = [];
    fallbackPage.on("console", msg => {
      const expectedWebGLFailure = msg.text().includes("THREE.WebGLRenderer: Error creating WebGL context.");
      if (msg.type() === "error" && !msg.text().startsWith("[ShilpoShare 3D]") && !expectedWebGLFailure) fallbackErrors.push(msg.text());
    });
    fallbackPage.on("pageerror", error => fallbackErrors.push(error.message));
    await fallbackPage.addInitScript(() => {
      localStorage.setItem("shilposhare-theme","dark");
      const nativeGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        if (typeof type === "string" && /^(webgl2?|experimental-webgl)$/.test(type)) return null;
        return nativeGetContext.call(this,type,...args);
      };
    });
    await fallbackPage.goto(`http://127.0.0.1:${port}/`, { waitUntil:"domcontentloaded" });
    try {
      await fallbackPage.waitForFunction(() => document.body.classList.contains("ss3d-fallback"), null, { timeout:8500 });
    } catch {}
    const fallbackVisible = await fallbackPage.evaluate(() => {
      const img = document.querySelector(".visual .ss-modular-factory img");
      const svg = document.querySelector(".visual .machine-svg");
      const visible = el => {
        if (!el) return false;
        const r=el.getBoundingClientRect(), s=getComputedStyle(el);
        return r.width>0 && r.height>0 && s.display!=="none" && s.visibility!=="hidden";
      };
      return document.body.classList.contains("ss3d-fallback") &&
        !document.querySelector("#ss3d-stage") && (visible(img) || visible(svg));
    });
    report("forced SVG fallback", fallbackVisible, fallbackVisible ? "fallback image visible and failed stage removed" : "fallback did not activate or image is hidden");
    report("forced SVG fallback console-errors", fallbackErrors.length===0, fallbackErrors.slice(0,5).join("; ") || "no unexpected errors");
    await fallbackPage.close();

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
