(function() {
  const box = document.getElementById("photoBox"), img = box.querySelector("img"), cap = box.querySelector("figcaption");
  let last = null;
  const show = (src, alt, credit, from) => {
    last = from || null;
    img.src = src;
    img.alt = alt;
    cap.textContent = alt + (credit ? ` · ${tr("Photo:")} ${credit}` : "");
    box.classList.add("ab-open");
    box.querySelector("button").focus();
  };
  window.openPhotoBox = show;
  const open = f => show(f.dataset.full, f.querySelector("img").alt, f.querySelector(".ab-cr").textContent, f);
  const close = () => {
    box.classList.remove("ab-open");
    if (last) last.focus();
  };
  document.querySelectorAll(".ab-real-photo").forEach((f => {
    f.addEventListener("click", (e => {
      e.stopPropagation();
      open(f);
    }));
    f.addEventListener("keydown", (e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(f);
      }
    }));
  }));
  box.addEventListener("click", (e => {
    e.stopPropagation();
    close();
  }));
  document.addEventListener("keydown", (e => {
    if (e.key === "Escape" && box.classList.contains("ab-open")) {
      e.stopImmediatePropagation();
      close();
    }
  }), true);
})();