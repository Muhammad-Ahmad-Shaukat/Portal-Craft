(function () {
  if (window.__acctWishlistLoaded) return;
  window.__acctWishlistLoaded = true;
  var ENDPOINT = "/apps/account-extras/wishlist";

  function setState(btn, saved) {
    btn.setAttribute("aria-pressed", saved ? "true" : "false");
    var label = btn.querySelector(".acct-wishlist__label");
    if (label) label.textContent = saved ? btn.dataset.labelSaved : btn.dataset.labelAdd;
  }

  function init() {
    var buttons = document.querySelectorAll("[data-acct-wishlist]");
    if (!buttons.length) return;

    fetch(ENDPOINT, { credentials: "same-origin" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || data.enabled === false) {
          buttons.forEach(function (b) { b.closest(".acct-wishlist").style.display = "none"; });
          return;
        }
        var ids = (data.ids || []).map(function (id) { return String(id).split("/").pop(); });
        buttons.forEach(function (b) { setState(b, ids.indexOf(String(b.dataset.productId)) !== -1); });
      })
      .catch(function () {});

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.dataset.loggedIn !== "true") {
          window.location.href = btn.dataset.loginUrl;
          return;
        }
        btn.disabled = true;
        var body = new FormData();
        body.append("productId", btn.dataset.productId);
        fetch(ENDPOINT, { method: "POST", body: body, credentials: "same-origin" })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (data && data.error === "login_required") window.location.href = btn.dataset.loginUrl;
            else if (data && typeof data.saved === "boolean") setState(btn, data.saved);
          })
          .catch(function () {})
          .finally(function () { btn.disabled = false; });
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
