"use strict";

const LANG = document.documentElement.lang === "ar" ? "ar" : "en";

const isRTL = () => document.documentElement.dir === "rtl";

const i18nNorm = s => String(s).replace(/\s+/g, " ").trim();

const tr = s => LANG === "ar" && typeof I18N_AR !== "undefined" && s && I18N_AR[i18nNorm(s)] || s;

document.querySelectorAll(".ab-langswitch a").forEach((a => a.addEventListener("click", (() => {
  const mid = window.innerHeight / 2;
  const sec = [ ...document.querySelectorAll("main [id], header[id], footer[id]") ].find((el => {
    const r = el.getBoundingClientRect();
    return r.top <= mid && r.bottom > mid;
  }));
  if (sec) a.href = `${a.getAttribute("href").split("#")[0]}#${sec.id}`;
}))));