// Entry point for the site.
(function () {
  "use strict";

  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  initScrollEngine();

  /*
   * Scroll engine.
   *
   * The .room element is a tall scroll track. Inside it, the .camera sticks to
   * the top of the viewport, and the .world (holding every stop) is moved so
   * the camera looks at the right place in the room for the current scroll
   * progress. Each stop's position comes from its data-x / data-y attributes,
   * measured in screens.
   *
   * The engine only runs when motion is welcome, the screen is wide and tall
   * enough, every stop's content fits on one screen, and the page is not
   * being printed. Otherwise the stops stay a normal vertical page (no class,
   * no transforms) and <html data-room-fallback="..."> says why.
   */
  function initScrollEngine() {
    var room = document.querySelector("[data-room]");
    if (!room) return;

    var camera = room.querySelector("[data-camera]");
    var world = room.querySelector("[data-world]");
    var stops = Array.prototype.slice.call(room.querySelectorAll("[data-stop]"));
    if (!camera || !world || stops.length === 0) return;

    var root = document.documentElement;
    var navLinks = Array.prototype.slice.call(room.querySelectorAll(".stop-nav a[href^='#']"));
    // Every in-room link to a stop (the nav plus cues such as "Scroll to
    // enter") moves the camera instead of jumping.
    var stopLinks = Array.prototype.slice.call(room.querySelectorAll("a[href^='#']"));
    // The room needs motion, a wide enough screen and a tall enough one
    // (landscape phones are wide but short). Otherwise: a vertical page.
    var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var screenQuery = window.matchMedia("(max-width: 48rem), (max-height: 30rem)");

    // Screens of scrolling per move between two stops, and the share of each
    // move spent holding still at either end (so each stop can be read).
    var SCREENS_PER_MOVE = 1.25;
    var HOLD = 0.2;
    // How far the camera pulls back mid-move (0 = no zoom).
    var PULL_BACK = 0.12;

    var points = stops.map(function (stop) {
      return {
        x: parseFloat(stop.getAttribute("data-x")) || 0,
        y: parseFloat(stop.getAttribute("data-y")) || 0
      };
    });

    var cols = 1;
    var rows = 1;
    points.forEach(function (p, i) {
      cols = Math.max(cols, p.x + 1);
      rows = Math.max(rows, p.y + 1);
      stops[i].style.setProperty("--stop-x", String(p.x));
      stops[i].style.setProperty("--stop-y", String(p.y));
    });
    world.style.setProperty("--world-cols", String(cols));
    world.style.setProperty("--world-rows", String(rows));

    var active = false;
    var ticking = false;
    var currentIndex = -1;
    var navIndex = -1;
    var trackTop = 0;
    var trackDistance = 1;
    var printing = false;
    // Window size ("WxH") at which some stop's content did not fit the camera.
    var noFitSize = "";
    var retryTimer = 0;

    function clamp(v, min, max) {
      return Math.min(max, Math.max(min, v));
    }

    function smoothstep(t) {
      return t * t * (3 - 2 * t);
    }

    function viewportSize() {
      return window.innerWidth + "x" + window.innerHeight;
    }

    function measure() {
      var vh = window.innerHeight;
      var moves = stops.length - 1;
      room.style.height = Math.round(vh * (1 + moves * SCREENS_PER_MOVE)) + "px";
      trackTop = room.getBoundingClientRect().top + window.pageYOffset;
      trackDistance = Math.max(1, room.offsetHeight - vh);
    }

    // With the engine on, does every stop's panel fit inside its screen?
    // offsetWidth/offsetHeight ignore the camera's transform, so this is
    // safe to call mid-move.
    function contentFits() {
      for (var i = 0; i < stops.length; i++) {
        var stop = stops[i];
        var panel = stop.querySelector(".stop__panel");
        if (!panel) continue;
        var cs = window.getComputedStyle(stop);
        var availH = stop.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        var availW = stop.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (panel.offsetHeight > availH + 1) return false;
        if (panel.offsetWidth > availW + 1) return false;
        if (panel.scrollWidth > panel.clientWidth + 1) return false;
      }
      return true;
    }

    function progress() {
      return clamp((window.pageYOffset - trackTop) / trackDistance, 0, 1);
    }

    function cameraAt(p) {
      var moves = stops.length - 1;
      if (moves < 1) {
        return { x: points[0].x, y: points[0].y, scale: 1, index: 0 };
      }
      var pos = p * moves;
      var i = Math.min(Math.floor(pos), moves - 1);
      var t = smoothstep(clamp((pos - i - HOLD) / (1 - 2 * HOLD), 0, 1));
      var a = points[i];
      var b = points[i + 1];
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        scale: 1 - PULL_BACK * Math.sin(Math.PI * t),
        index: Math.round(pos)
      };
    }

    // On the vertical page: the last stop whose top has passed a third of
    // the way down the screen (or the last stop once the page bottoms out,
    // since it may be too short to reach that line).
    function pageIndex() {
      var doc = document.documentElement;
      if (window.pageYOffset + window.innerHeight >= doc.scrollHeight - 2) {
        return stops.length - 1;
      }
      var line = window.innerHeight / 3;
      var index = 0;
      for (var i = 0; i < stops.length; i++) {
        if (stops[i].getBoundingClientRect().top <= line) index = i;
      }
      return index;
    }

    function markNav(index) {
      if (index === navIndex) return;
      navIndex = index;
      var id = index >= 0 ? stops[index].id : "";
      navLinks.forEach(function (link) {
        if (id && link.getAttribute("href") === "#" + id) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    function setActive(index) {
      if (index === currentIndex) return;
      currentIndex = index;
      stops.forEach(function (stop, i) {
        stop.classList.toggle("is-active", i === index);
      });
      markNav(index);
    }

    function render() {
      ticking = false;
      if (!active) {
        if (!printing) markNav(pageIndex());
        return;
      }
      var p = progress();
      var cam = cameraAt(p);
      world.style.transformOrigin =
        (cam.x + 0.5) * 100 + "% " + (cam.y + 0.5) * 100 + "%";
      world.style.transform =
        "translate3d(" + -cam.x * 100 + "%, " + -cam.y * 100 + "%, 0) " +
        "scale(" + cam.scale.toFixed(4) + ")";
      // Focus can scroll the clipped camera itself; keep it pinned.
      camera.scrollLeft = 0;
      camera.scrollTop = 0;
      root.style.setProperty("--room-progress", p.toFixed(4));
      setActive(cam.index);
    }

    function requestRender() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(render);
      }
    }

    function onResize() {
      if (active) {
        measure();
        // Content no longer fits this window: switch to the vertical page.
        if (!contentFits()) {
          sync();
          return;
        }
      } else if (noFitSize && noFitSize !== viewportSize()) {
        // The window changed since content last overflowed; try the room
        // again once resizing settles.
        window.clearTimeout(retryTimer);
        retryTimer = window.setTimeout(sync, 150);
      }
      requestRender();
    }

    function scrollToStop(index, smooth) {
      var moves = stops.length - 1;
      var top = trackTop + (moves ? index / moves : 0) * trackDistance;
      try {
        window.scrollTo({ top: top, behavior: smooth ? "smooth" : "instant" });
      } catch (e) {
        window.scrollTo(0, top);
      }
    }

    function indexForHash(hash) {
      if (!hash || hash.charAt(0) !== "#") return -1;
      var id = decodeURIComponent(hash.slice(1));
      for (var i = 0; i < stops.length; i++) {
        if (stops[i].id === id) return i;
      }
      return -1;
    }

    function onNavClick(event) {
      if (!active) return;
      var href = event.currentTarget.getAttribute("href");
      var index = indexForHash(href);
      if (index < 0) return;
      event.preventDefault();
      scrollToStop(index, true);
      if (window.history && window.history.pushState) {
        window.history.pushState(null, "", href);
      }
    }

    function onHashChange() {
      if (!active) return;
      var index = indexForHash(window.location.hash);
      if (index >= 0) scrollToStop(index, false);
    }

    // Keyboard users: tabbing into a stop moves the camera to it.
    function onFocusIn(event) {
      if (!active) return;
      var stop = event.target.closest ? event.target.closest("[data-stop]") : null;
      if (!stop) return;
      var index = stops.indexOf(stop);
      if (index >= 0 && index !== currentIndex) scrollToStop(index, false);
    }

    function enable() {
      if (active) return;
      active = true;
      root.classList.add("has-scroll-engine");
      measure();
      render();
    }

    function disable() {
      if (!active) return;
      active = false;
      root.classList.remove("has-scroll-engine");
      room.style.height = "";
      world.style.transform = "";
      world.style.transformOrigin = "";
      root.style.removeProperty("--room-progress");
      stops.forEach(function (stop) {
        stop.classList.remove("is-active");
      });
      currentIndex = -1;
      markNav(-1);
    }

    // Why the vertical page is showing, or "" when the room can be used.
    function fallbackReason() {
      if (printing) return "print";
      if (motionQuery.matches) return "reduced-motion";
      if (screenQuery.matches) return "small-screen";
      if (noFitSize && noFitSize === viewportSize()) return "content-too-tall";
      return "";
    }

    // The stop the visitor is at, or -1 at the very top of the page. On the
    // vertical page this is the stop the nav last showed, because by the
    // time a resize reaches sync() the page has already reflowed.
    function visitorStop() {
      if (window.pageYOffset < 1) return -1;
      if (active) return currentIndex;
      return navIndex >= 0 ? navIndex : pageIndex();
    }

    function goToStop(index) {
      if (active) {
        scrollToStop(index, false);
        return;
      }
      try {
        stops[index].scrollIntoView({ block: "start", behavior: "instant" });
      } catch (e) {
        stops[index].scrollIntoView(true);
      }
    }

    // Pick the room or the vertical page for the current window and
    // settings, keeping the visitor at the same stop when the mode changes.
    function sync() {
      window.clearTimeout(retryTimer);
      var wasActive = active;
      var keep = visitorStop();
      var reason = fallbackReason();
      if (!reason) {
        noFitSize = "";
        enable();
        if (!contentFits()) {
          noFitSize = viewportSize();
          reason = "content-too-tall";
          disable();
        }
      } else {
        disable();
      }
      if (reason) {
        root.setAttribute("data-room-fallback", reason);
      } else {
        root.removeAttribute("data-room-fallback");
      }
      if (active !== wasActive && keep >= 0) goToStop(keep);
      requestRender();
    }

    function onBeforePrint() {
      printing = true;
      sync();
    }

    function onAfterPrint() {
      printing = false;
      sync();
    }

    function watch(query) {
      if (query.addEventListener) {
        query.addEventListener("change", sync);
      } else if (query.addListener) {
        query.addListener(sync);
      }
    }

    window.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("load", onResize);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    world.addEventListener("focusin", onFocusIn);
    stopLinks.forEach(function (link) {
      link.addEventListener("click", onNavClick);
    });
    watch(motionQuery);
    watch(screenQuery);

    sync();
    onHashChange();
  }
})();
