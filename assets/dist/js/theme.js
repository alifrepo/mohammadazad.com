/*!
 * alif-beprofessional v1.0.0
 * Modern HTML5 Portfolio Template
 * https://alfuix.com/doc/
 *
 * © 2025 Mohammad Azad & Alfuix
 */
document.addEventListener("DOMContentLoaded", function () {
  // -------------------------
  // Bootstrap Tooltip Init
  // -------------------------
  const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
  tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
  });

  // -------------------------
  // Back to Top Button
  // -------------------------
  const backToTopBtn = document.getElementById("backToTopBtn");

  if (backToTopBtn) {
    window.addEventListener("scroll", () => {
      if (window.scrollY > 500) {
        backToTopBtn.classList.remove("d-none");
        backToTopBtn.classList.add("d-flex");
      } else {
        backToTopBtn.classList.remove("d-flex");
        backToTopBtn.classList.add("d-none");
      }
    });

    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // -------------------------
  // Email links: they open the visitor's email app, but many computers have none set up and the click then
  // does nothing. So every mailto link also copies the address and says so in a small notice
  // -------------------------
  let toast = null;
  let toastTimer = 0;
  const notify = (html) => {
    if (!toast) {
      toast = document.createElement("div");
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.className = "position-fixed start-50 translate-middle-x d-inline-flex align-items-center gap-2 px-3 py-2 al-fs-14 rounded-pill border border-primary border-opacity-50 bg-body text-white";
      toast.style.cssText = "bottom:1.5rem;z-index:2000;box-shadow:0 12px 32px rgba(0,0,0,.5);opacity:0;transition:opacity .3s ease, transform .3s ease;pointer-events:none;";
      document.body.appendChild(toast);
    }
    toast.innerHTML = html;
    requestAnimationFrame(() => { toast.style.opacity = "1"; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.opacity = "0"; }, 3500);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!a) return;
    const email = decodeURIComponent(a.getAttribute("href").replace(/^mailto:/, "").split("?")[0]);
    const done = () => notify(`<i class="bi bi-check2-circle text-primary"></i> Email copied: <b>${email}</b>`);
    const show = () => notify(`<i class="bi bi-envelope text-primary"></i> Email me at <b>${email}</b>`);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(done, show);
    else show();
  });
});
