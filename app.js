/* Draws the pages from content.js. Addresses look like #youth, #youth-sports and #about. */
{
  const view = document.getElementById("view");
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const icon = (name, cls = "") => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  const go = icon("arrow-right", "go");
  const P = FOUNDER;

  const src = e => `assets/events/${e.photo}.jpg`;
  const shown = place => EVENTS.filter(e => e.show.includes(place));
  const cover = place => shown(place).sort((a, b) => a.show.indexOf(place) - b.show.indexOf(place))[0];
  const pic = (e, eager) => `<img src="${src(e)}" alt="" style="object-position:${esc(e.at || "50% 50%")}"${eager ? "" : ' loading="lazy"'}>`;

  /* Photos that float at the top of a section */
  const floats = key => `<div class="floats">${EVENTS.filter(e => (e.float || []).includes(key)).slice(0, 4).map(e =>
    `<button data-photo="${esc(e.photo)}" data-place="${key}" aria-label="${esc(e.name)}, open photo">${pic(e, true)}</button>`).join("")}</div>`;

  const credit = `<p class="credit">Photos from <a href="${esc(P.facebook)}" target="_blank" rel="noopener">Dr Sanjay Korgaokar on Facebook</a></p>`;

  /* Photos that slide sideways */
  const events = (place, title) => {
    const list = shown(place);
    return `<section class="events"><div class="row"><h2>${title}</h2><div class="arrows">
        <button data-slide="-1" aria-label="Earlier photos">${icon("chevron-left")}</button><button data-slide="1" aria-label="More photos">${icon("chevron-right")}</button></div></div>
      <div class="rail" tabindex="0" role="group" aria-label="${title}">${list.map(e =>
      `<button data-photo="${esc(e.photo)}" data-place="${esc(place)}">${pic(e)}<span><strong>${esc(e.name)}</strong>${esc(e.about)}</span></button>`).join("")}</div>${credit}</section>`;
  };

  const work = () => P.work.map(w => `<a class="tile glass work" href="${esc(w.link)}" target="_blank" rel="noopener">${icon(w.icon)}
    <div><h2>${esc(w.name)}</h2><p>${esc(w.about)}</p><p class="source">${esc(w.source)}</p></div></a>`).join("");

  const door = key => `<a class="tile deep" style="--deep: var(--${key})" href="#${key}">${icon(key === "youth" ? "trophy" : "users")}
    <div class="end"><div><h2>${esc(SITE[key].name)}</h2><p>${esc(SITE[key].intro)}</p></div>${go}</div></a>`;

  const home = () => `<div class="top front"><div class="lead"><h1 tabindex="-1">Pedne Vikas Manch</h1>
      <p>Programmes for the youth and women of Pernem, Goa.</p></div>${floats("home")}</div>
    <div class="bento home">${door("youth")}${door("women")}
      <a class="tile portrait" href="#about"><img src="${esc(P.photo)}" alt="${esc(P.name)}">
        <div class="glass end"><div><h2>${esc(P.name)}</h2><p>Founder</p></div>${go}</div></a>
      ${work()}</div>`;

  const tile = (key, c, i) => {
    const n = i % 8, big = n === 0 || n === 6, photo = cover(`${key}-${c.id}`);
    const size = big ? "big" : n === 1 || n === 7 ? "wide" : "small";
    return `<a class="tile ${size} ${photo ? "photo" : big ? "deep" : "glass"}" href="#${key}-${c.id}">${photo ? pic(photo) : ""}${icon(c.icon)}
      <div><h2>${esc(c.name)}</h2><p>${esc(c.about)}</p></div></a>`;
  };

  const section = key => `<div class="top"><div class="lead"><h1 tabindex="-1">${esc(SITE[key].name)}</h1><p>${esc(SITE[key].intro)}</p>
      <a class="lede glass" href="#about"><img src="${esc(P.photo)}" alt=""><span><small>Programme run by</small>${esc(P.name)}</span></a></div>
      ${floats(key)}</div>
    <div class="bento section">${SITE[key].categories.map((c, i) => tile(key, c, i)).join("")}</div>
    ${events(key, "Recent events")}`;

  const details = a => {
    const rows = [["When", a.when], ["Where", a.where], ["Contact", a.contact]].filter(r => r[1]);
    return (rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>` : "")
      + (APPLY.whatsapp && !a.link ? `<button class="button apply" data-apply="${esc(a.name)}">Apply</button>` : "")
      + (/^https?:\/\//.test(a.link || "") ? `<a class="button" href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.linkText || "Register")}</a>` : "");
  };

  const category = (key, cat) => {
    const dated = cat.activities.some(a => a.when || a.where || a.contact);
    const place = `${key}-${cat.id}`, photo = cover(place), count = shown(place).length;
    return `<div class="top${photo ? "" : " plain"}"><div class="lead"><a class="back" href="#${key}">${icon("arrow-left")}${esc(SITE[key].name)}</a>
      <h1 tabindex="-1">${esc(cat.name)}</h1><p>${esc(cat.about)}${dated ? "" : " Dates and venues will be announced here."}</p></div>
      ${photo ? `<button class="cover" data-photo="${esc(photo.photo)}" data-place="${place}">${pic(photo, true)}<span><strong>${esc(photo.name)}</strong>${esc(photo.about)}</span></button>` : ""}</div>
    <div class="panel glass"><ul>${cat.activities.map(a => `<li><h3>${esc(a.name)}</h3><p>${esc(a.about)}</p>${details(a)}</li>`).join("")}</ul></div>
    ${count > 1 ? events(place, "From our events") : count ? credit : ""}
    <nav class="more" aria-label="More in ${esc(SITE[key].name)}">${SITE[key].categories.filter(c => c !== cat)
      .map(c => `<a class="glass" href="#${key}-${c.id}">${esc(c.name)}</a>`).join("")}</nav>`;
  };

  const about = () => `<div class="space"></div><div class="bento about">
      <div class="tile portrait"><img src="${esc(P.photo)}" alt="${esc(P.name)}"></div>
      <div class="tile glass bio"><h1 tabindex="-1">${esc(P.name)}</h1><p class="role">${esc(P.role)}</p><p>${esc(P.about)}</p>
        <a class="button" href="${esc(P.facebook)}" target="_blank" rel="noopener">Follow on Facebook</a></div>
      ${work()}</div>`;

  /* Arrow buttons beside sliding photos, for a mouse */
  const arrows = () => view.querySelectorAll(".events").forEach(s => {
    const r = s.querySelector(".rail"), [back, next] = s.querySelectorAll("[data-slide]");
    const set = () => {
      back.parentNode.hidden = r.scrollWidth <= r.clientWidth + 2;
      back.disabled = r.scrollLeft < 4;
      next.disabled = r.scrollLeft > r.scrollWidth - r.clientWidth - 4;
    };
    r.onscroll = set;
    set();
  });
  addEventListener("resize", arrows);

  const draw = moved => {
    const hash = location.hash.slice(1);
    const key = Object.keys(SITE).find(k => hash === k || hash.startsWith(k + "-"));
    const cat = key && SITE[key].categories.find(c => hash === `${key}-${c.id}`);
    const isAbout = hash === "about";
    document.documentElement.dataset.mood = key || "home";
    view.innerHTML = cat ? category(key, cat) : key ? section(key) : isAbout ? about() : home();
    document.title = (cat ? cat.name + " | " : key ? SITE[key].name + " | " : isAbout ? P.name + " | " : "") + "Pedne Vikas Manch";
    document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--s1").trim();
    document.querySelectorAll("[data-nav]").forEach(a =>
      a.dataset.nav === (key || (isAbout ? "about" : "home")) ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    arrows();
    if (moved) view.querySelector("h1").focus({ preventScroll: true });
  };

  /* Pop-ups. The phone's back button closes the pop-up instead of leaving the page. */
  const pop = d => { d.showModal(); history.pushState({ pop: true }, ""); };
  const popped = d => d.addEventListener("close", () => history.state?.pop && history.back());

  /* Full-screen photo viewer */
  const viewer = document.querySelector(".viewer");
  let set = [], at = 0;
  const put = i => {
    at = (i + set.length) % set.length;
    const e = set[at], img = viewer.querySelector("img");
    img.src = src(e);
    img.alt = e.name;
    viewer.querySelector("strong").textContent = e.name;
    viewer.querySelector("span").textContent = e.about;
  };
  popped(viewer);
  viewer.querySelector(".close").innerHTML = icon("x");
  viewer.querySelector(".prev").innerHTML = icon("chevron-left");
  viewer.querySelector(".next").innerHTML = icon("chevron-right");
  viewer.querySelector(".close").onclick = () => viewer.close();
  viewer.querySelector(".prev").onclick = () => put(at - 1);
  viewer.querySelector(".next").onclick = () => put(at + 1);
  viewer.addEventListener("click", ev => ev.target === viewer && viewer.close());
  viewer.addEventListener("keydown", ev => ev.key === "ArrowLeft" ? put(at - 1) : ev.key === "ArrowRight" && put(at + 1));
  let x0 = 0;
  viewer.addEventListener("touchstart", ev => x0 = ev.touches[0].clientX, { passive: true });
  viewer.addEventListener("touchend", ev => { const dx = ev.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) put(at + (dx < 0 ? 1 : -1)); });

  /* Application form. It opens WhatsApp with the details filled in and stores nothing. */
  const sheet = document.querySelector(".sheet"), form = sheet.querySelector("form"), ask = sheet.querySelector(".ask");
  let applyFor = "";
  const typed = () => [...form.elements].some(f => f.name && f.value.trim());
  const asking = on => { ask.hidden = !on; form.hidden = on; if (on) ask.querySelector(".keep").focus(); };
  const leave = () => typed() ? asking(true) : sheet.close();
  popped(sheet);
  sheet.querySelector(".close").innerHTML = icon("x");
  sheet.querySelector(".close").onclick = leave;
  sheet.addEventListener("click", ev => ev.target === sheet && leave());
  sheet.addEventListener("cancel", ev => { if (typed()) { ev.preventDefault(); asking(true); } });
  ask.querySelector(".keep").onclick = () => asking(false);
  ask.querySelector(".discard").onclick = () => { form.reset(); sheet.close(); };
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const f = form.elements, text = `Application: ${applyFor}\nName: ${f.name.value.trim()}\nVillage: ${f.village.value.trim()}\nMobile: ${f.phone.value.trim()}`;
    open(`https://wa.me/${APPLY.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    form.reset();
    sheet.close();
  });
  addEventListener("beforeunload", ev => sheet.open && typed() && ev.preventDefault());

  addEventListener("popstate", () => {
    if (viewer.open) viewer.close();
    if (sheet.open) { if (typed()) { history.pushState({ pop: true }, ""); asking(true); } else sheet.close(); }
  });

  view.addEventListener("click", ev => {
    const b = ev.target.closest("[data-photo], [data-slide], [data-apply]");
    if (!b) return;
    if (b.dataset.slide) {
      const r = b.closest(".events").querySelector(".rail");
      r.scrollBy({ left: b.dataset.slide * r.clientWidth * .8, behavior: "smooth" });
    } else if (b.dataset.apply) {
      applyFor = b.dataset.apply;
      sheet.querySelector(".for").textContent = applyFor;
      asking(false);
      pop(sheet);
    } else {
      const place = b.dataset.place;
      set = place === "home" ? EVENTS.filter(e => (e.float || []).includes("home")) : shown(place);
      put(set.findIndex(e => e.photo === b.dataset.photo));
      viewer.classList.toggle("one", set.length < 2);
      pop(viewer);
    }
  });

  /* Light that follows the pointer across a tile */
  view.addEventListener("pointermove", ev => {
    const t = ev.target.closest("a.tile");
    if (!t || ev.pointerType !== "mouse") return;
    const r = t.getBoundingClientRect();
    t.style.setProperty("--x", `${ev.clientX - r.left}px`);
    t.style.setProperty("--y", `${ev.clientY - r.top}px`);
  });

  /* Moving between pages. A link opens a page at the top; Back returns to where you were.
     A tile's photo grows into the photo at the top of the page it opens. */
  history.scrollRestoration = "manual";
  const places = {};
  let here = location.hash, byLink = false;
  addEventListener("scroll", () => { if (location.hash === here) places[here] = scrollY; }, { passive: true });
  document.addEventListener("click", ev => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a) return;
    byLink = a.hash !== location.hash;
    if (!byLink) { ev.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); }
  });
  const mark = hash => {
    const img = [...view.querySelectorAll("a.tile > img")].find(i => i.parentNode.hash === hash);
    if (img) img.style.viewTransitionName = "cover";
    return img;
  };
  addEventListener("hashchange", () => {
    const from = here, top = byLink ? 0 : places[location.hash] || 0;
    byLink = false;
    here = location.hash;
    const show = () => { draw(true); scrollTo(0, top); };
    if (!document.startViewTransition) return show();
    if (!view.querySelector(".cover")) mark(here);
    let back;
    const move = document.startViewTransition(() => { show(); if (!view.querySelector(".cover")) back = mark(from); });
    move.ready.catch(() => {}); // a quick second tap skips the animation
    move.finished.finally(() => back && (back.style.viewTransitionName = ""));
  });

  document.querySelectorAll(".tabs a").forEach(a => a.insertAdjacentHTML("afterbegin", icon(a.dataset.icon)));
  draw(false);
}
