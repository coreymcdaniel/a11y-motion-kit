/* Demo interactions for a11y-motion-kit. Not part of the library. */
(function () {
  "use strict";

  var kit = window.A11yMotionKit;
  var root = document.documentElement;
  var status = document.getElementById("motion-status");
  var copyStatus = document.getElementById("copy-status");

  function systemReduced() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function updateStatus() {
    if (!status || !kit) return;
    var pref = kit.getMotionPreference();
    var reduced = kit.isReducedMotion();
    var label = pref === "system" ? "System" : pref === "full" ? "Full motion" : "Reduced motion";
    var effective = reduced ? "movement is off" : "animations play";
    var sys = pref === "system" ? (systemReduced() ? " (system asks for reduced motion)" : " (system allows motion)") : "";
    status.textContent = "Motion: " + label + sys + " — " + effective + ".";
  }

  document.querySelectorAll('input[name="motion"]').forEach(function (input) {
    input.addEventListener("change", function () {
      if (!input.checked || !kit) return;
      kit.setMotionPreference(input.value);
      updateStatus();
    });
  });

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    var onChange = function () { updateStatus(); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  function replaySamples() {
    document.querySelectorAll("[data-sample]").forEach(function (el) {
      el.classList.remove("amk-enter");
      void el.offsetWidth;
      el.classList.add("amk-enter");
    });
  }

  var replayBtn = document.getElementById("replay");
  if (replayBtn) {
    replayBtn.addEventListener("click", function () {
      replaySamples();
      if (kit) kit.replay();
    });
  }

  function bindSlider(id, outId, prop, unit) {
    var input = document.getElementById(id);
    var out = document.getElementById(outId);
    if (!input) return;
    var sync = function () {
      root.style.setProperty(prop, input.value + unit);
      if (out) out.textContent = input.value + " " + unit;
    };
    input.addEventListener("input", sync);
    sync();
  }

  bindSlider("duration", "duration-out", "--amk-duration", "ms");
  bindSlider("stagger", "stagger-out", "--amk-stagger", "ms");
  bindSlider("distance", "distance-out", "--amk-distance", "px");

  var snippets = {
    "fade-up": '<h2 class="amk-enter amk-fade-up">Fade up</h2>',
    "fade-in": '<p class="amk-enter amk-fade-in">Fade in</p>',
    "scale-in": '<div class="amk-enter amk-scale-in">Scale in</div>',
    "slide-start": '<div class="amk-enter amk-slide-start">Slide from start</div>',
    "slide-end": '<div class="amk-enter amk-slide-end">Slide from end</div>'
  };

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  function announce(message) {
    if (copyStatus) copyStatus.textContent = message;
  }

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-copy");
      var text = snippets[key];
      if (!text) return;
      var done = function (ok) {
        announce(ok ? "Copied the " + key + " snippet." : "Copy failed. Select the snippet in the README instead.");
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else {
        done(fallbackCopy(text));
      }
    });
  });

  updateStatus();
})();
