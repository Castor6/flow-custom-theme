import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const target = new URL("../extension/icons/", import.meta.url);
await mkdir(target, { recursive: true });

const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage();
  for (const size of [16, 32, 48, 128]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body{margin:0}</style>
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
        <defs>
          <clipPath id="frame"><rect width="64" height="64" rx="16"/></clipPath>
          <linearGradient id="sky" x2="0" y2="100%">
            <stop stop-color="#d6eaff"/><stop offset="1" stop-color="#f2f6ff"/>
          </linearGradient>
        </defs>
        <g clip-path="url(#frame)">
          <rect width="64" height="64" fill="url(#sky)"/>
          <circle cx="40" cy="23" r="12" fill="#ffad3b"/>
          <path d="M-2 25C18 21 29 44 66 32V65H-2Z" fill="#699fe1"/>
          <path d="M-2 44C20 45 38 28 66 29V65H-2Z" fill="#fff"/>
          <path d="M-2 51C19 50 39 33 66 35V65H-2Z" fill="#245da9"/>
        </g>
      </svg>`);
    await page.screenshot({ path: fileURLToPath(new URL(size + ".png", target)), omitBackground: true });
  }
} finally {
  await browser.close();
}
