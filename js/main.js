// Entry point for the site.
(function () {
  "use strict";

  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Contact runs first: it can change the door's layout, which the scroll
  // engine measures when it decides between the room and the vertical page.
  initContact();
  initScrollEngine();
  initProjects();
  watchFonts();

  /*
   * Web fonts (Fraunces and Inter, see index.html) arrive after the first
   * layout and change the size of the text. When they do, the scroll engine
   * checks again that every stop still fits on one screen.
   */
  function watchFonts() {
    var fonts = document.fonts;
    if (!fonts) return;
    // "loadingdone" and fonts.ready often fire together; check once per frame.
    var pending = false;
    function changed() {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(function () {
        pending = false;
        document.dispatchEvent(new CustomEvent("room:contentchange"));
      });
    }
    if (fonts.addEventListener) fonts.addEventListener("loadingdone", changed);
    if (fonts.ready && fonts.ready.then) fonts.ready.then(changed);
  }

  /*
   * Contact (door out).
   *
   * A contact link whose href still holds a [PLACEHOLDER] is turned into
   * plain text, so an unfilled row is never a broken link. Once the email is
   * a real mailto: address, a "Copy" button appears beside it (only where the
   * browser allows copying), for visitors without a mail app set up.
   */
  function initContact() {
    var links = document.querySelectorAll("[data-contact-link]");
    Array.prototype.forEach.call(links, function (link) {
      if (/[\[\]]/.test(link.getAttribute("href") || "")) {
        link.removeAttribute("href");
        link.classList.add("contact__link--placeholder");
      }
    });

    var button = document.querySelector("[data-copy-email]");
    var status = document.querySelector("[data-copy-status]");
    if (!button) return;
    var link = button.parentNode.querySelector("[data-contact-link]");
    var href = link ? link.getAttribute("href") || "" : "";
    var address = href.replace(/^mailto:/i, "").split("?")[0];
    try {
      address = decodeURIComponent(address);
    } catch (e) {
      // Keep it as written.
    }
    var canCopy = window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText;
    if (!/^mailto:/i.test(href) || !/^[^\s@]+@[^\s@]+$/.test(address) || !canCopy) return;

    // Only the visible word changes ("Copy" / "Copied"). The hidden " email
    // address" after it completes the name screen readers hear, and the
    // spoken name always starts with the word on screen (for voice control).
    var word = button.querySelector("[data-copy-word]") || button;
    var label = word.textContent;
    var resetTimer = 0;
    function report(buttonText, message) {
      word.textContent = buttonText;
      if (status) status.textContent = message;
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(function () {
        word.textContent = label;
        if (status) status.textContent = "";
      }, 4000);
    }

    button.hidden = false;
    button.addEventListener("click", function () {
      navigator.clipboard.writeText(address).then(function () {
        report("Copied", "Email address copied.");
      }, function () {
        report(label, "Couldn\u2019t copy. The address is " + address + ".");
      });
    });
  }

  /*
   * Engineering shelf.
   *
   * Reads data/projects.json and renders one card per project from the
   * <template data-project-template> in index.html. Until (or unless) that
   * works, the list keeps its fallback item, a link to GitHub. All text goes
   * in with textContent, and only http(s) and relative links are used.
   * Once the cards are in, a "room:contentchange" event asks the scroll
   * engine to check that the shelf still fits on one screen.
   */
  function initProjects() {
    var list = document.querySelector("[data-projects]");
    var template = document.querySelector("template[data-project-template]");
    if (!list || !template || !template.content || !window.fetch) return;

    function text(value) {
      return typeof value === "string" ? value.trim() : "";
    }

    function safeUrl(value) {
      var url = text(value);
      if (!url) return "";
      // Relative paths are fine; absolute URLs must be http(s).
      if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:\/\//i.test(url)) return "";
      return url;
    }

    function fill(el, value) {
      var t = text(value);
      if (el) el.textContent = t;
      return t;
    }

    function card(project, index) {
      var node = template.content.firstElementChild.cloneNode(true);
      var article = node.querySelector(".project");
      var title = node.querySelector(".project__title");
      var titleId = "project-" + (index + 1) + "-title";
      fill(title, project.title);
      title.id = titleId;
      article.setAttribute("aria-labelledby", titleId);

      var role = fill(node.querySelector(".project__role"), project.role);
      var years = fill(node.querySelector(".project__years"), project.years);
      if (!role && !years) node.querySelector(".project__meta").remove();

      if (!fill(node.querySelector(".project__summary"), project.summary)) {
        node.querySelector(".project__summary").remove();
      }

      var img = node.querySelector(".project__image");
      var image = project.image;
      var src = image && typeof image === "object" ? safeUrl(image.src) : "";
      if (src) {
        img.src = src;
        img.alt = text(image.alt);
        img.hidden = false;
        if (!img.alt && window.console) {
          // Shown as decoration (screen readers skip it) until alt is added.
          window.console.warn("data/projects.json: the image for \u201c" + text(project.title) +
            "\u201d has no alt text. Add \"alt\": \"what the photo shows\".");
        }
      } else {
        img.remove();
      }

      var tagList = node.querySelector(".project__tags");
      (Array.isArray(project.tags) ? project.tags : []).forEach(function (tag) {
        var t = text(tag);
        if (!t) return;
        var li = document.createElement("li");
        li.textContent = t;
        tagList.appendChild(li);
      });
      if (!tagList.children.length) tagList.remove();

      var linkBox = node.querySelector(".project__links");
      (Array.isArray(project.links) ? project.links : []).forEach(function (link) {
        if (!link || typeof link !== "object") return;
        var href = safeUrl(link.url);
        var label = text(link.label) || href;
        if (!href) return;
        var a = document.createElement("a");
        a.href = href;
        a.textContent = label;
        // Name the project too, so "Code" makes sense out of context.
        a.setAttribute("aria-label", label + ": " + text(project.title));
        linkBox.appendChild(a);
      });
      if (!linkBox.children.length) linkBox.remove();

      return node;
    }

    window.fetch("data/projects.json", { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        var projects = (data && Array.isArray(data.projects) ? data.projects : [])
          .filter(function (p) { return p && typeof p === "object" && text(p.title); });
        if (!projects.length) return;
        var frag = document.createDocumentFragment();
        projects.forEach(function (project, i) {
          frag.appendChild(card(project, i));
        });
        list.textContent = "";
        list.appendChild(frag);
        list.setAttribute("data-project-count", String(projects.length));
        document.dispatchEvent(new CustomEvent("room:contentchange"));
      })
      .catch(function () {
        // Keep the GitHub fallback; nothing else to do.
      });
  }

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
    // The scroll cue fades with --room-progress. It is set on the cue alone:
    // a custom property changed on <html> every frame would make the browser
    // restyle the whole page on every frame of scrolling.
    var cue = room.querySelector(".enter-cue");
    var cueProgress = "";
    var navLinks = Array.prototype.slice.call(room.querySelectorAll(".stop-nav a[href^='#']"));
    // Every link to a stop (the nav, cues such as "Scroll to enter", and the
    // skip link) moves the camera instead of jumping.
    var stopLinks = Array.prototype.slice.call(
      document.querySelectorAll(".skip-link[href^='#'], [data-room] a[href^='#']")
    );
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
    // Whether sync() has run once.
    var synced = false;
    // The stop being focused by focusStop(), which moves the camera itself.
    var focusTarget = null;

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
      // Reads first, then writes, so nothing forces an extra layout.
      // Focus can scroll the clipped camera itself; keep it pinned.
      if (camera.scrollLeft !== 0) camera.scrollLeft = 0;
      if (camera.scrollTop !== 0) camera.scrollTop = 0;
      var p = progress();
      var cam = cameraAt(p);
      world.style.transformOrigin =
        (cam.x + 0.5) * 100 + "% " + (cam.y + 0.5) * 100 + "%";
      world.style.transform =
        "translate3d(" + -cam.x * 100 + "%, " + -cam.y * 100 + "%, 0) " +
        "scale(" + cam.scale.toFixed(4) + ")";
      // The cue is fully faded by 10% of the way in; stop updating it there.
      var cp = Math.min(p, 0.1).toFixed(4);
      if (cue && cp !== cueProgress) {
        cueProgress = cp;
        cue.style.setProperty("--room-progress", cp);
      }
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

    // A stop's content changed after load (the shelf rendering its cards,
    // images arriving): check the fit again for this window.
    function onContentChange() {
      if (active) {
        measure();
        if (!contentFits()) {
          sync();
          return;
        }
      } else if (noFitSize) {
        // The old content didn't fit; the new content might.
        noFitSize = "";
        sync();
        return;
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
      focusStop(index);
    }

    // Move keyboard focus to a stop, as following a link to it on a normal
    // page would. Without this, "Back to the entrance" keeps focus on a link
    // the camera has just left, off screen. The stop is focusable only until
    // focus leaves it, so mouse clicks on its text never focus it.
    function focusStop(index) {
      var stop = stops[index];
      if (!stop.hasAttribute("tabindex")) {
        stop.setAttribute("tabindex", "-1");
        stop.addEventListener("blur", function onBlur() {
          stop.removeAttribute("tabindex");
          stop.removeEventListener("blur", onBlur);
        });
      }
      focusTarget = stop;
      try {
        stop.focus({ preventScroll: true });
      } catch (e) {
        // Focus is a convenience; the camera is already moving.
      }
      focusTarget = null;
    }

    function onHashChange() {
      if (!active) return;
      var index = indexForHash(window.location.hash);
      if (index >= 0) scrollToStop(index, false);
    }

    // Keyboard users: tabbing into a stop moves the camera to it.
    function onFocusIn(event) {
      // A stop focused by focusStop() is already being walked to smoothly.
      if (!active || event.target === focusTarget) return;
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
      if (cue) cue.style.removeProperty("--room-progress");
      cueProgress = "";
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
      var reason = fallbackReason();
      // Where the visitor is only matters if the mode might change. Skip it
      // (it needs a layout) on the first run, when the page has not been
      // scrolled yet and the hash is handled after sync(), and when staying
      // on the vertical page.
      var keep = synced && (active || !reason) ? visitorStop() : -1;
      synced = true;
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
    document.addEventListener("room:contentchange", onContentChange);
    // A project photo that loads late can make the shelf taller.
    world.addEventListener("load", function (event) {
      if (event.target && event.target.tagName === "IMG") onContentChange();
    }, true);
    // Text made larger or more spaced out without resizing the window (text-only
    // zoom, a minimum font size, a reader's own style sheet) can make a panel
    // too tall for its screen; then the vertical page takes over instead of
    // the text being cut off. Checked a frame later, outside the observer.
    if (window.ResizeObserver) {
      var sizeCheck = false;
      var panelObserver = new window.ResizeObserver(function () {
        if (!active || sizeCheck) return;
        sizeCheck = true;
        window.requestAnimationFrame(function () {
          sizeCheck = false;
          if (active) onContentChange();
        });
      });
      stops.forEach(function (stop) {
        var panel = stop.querySelector(".stop__panel");
        if (panel) panelObserver.observe(panel);
      });
    }
    stopLinks.forEach(function (link) {
      link.addEventListener("click", onNavClick);
    });
    watch(motionQuery);
    watch(screenQuery);

    sync();
    onHashChange();
  }
})();
