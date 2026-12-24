/* Draws the pages from content.js. Addresses look like #youth and #youth-sports. */
{
  const view = document.getElementById("view");
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const figure = `<svg viewBox="0 0 200 220" fill="currentColor" aria-hidden="true"><circle cx="100" cy="46" r="26"/><path d="M4 30C42 58 76 84 100 118 124 84 158 58 196 30 176 82 138 112 124 220H76C62 112 24 82 4 30Z"/></svg>`;

  const door = key => `<a class="door ${key}" href="#${key}">${figure}
    <strong>${esc(SITE[key].name)}</strong><span>${esc(SITE[key].intro)}</span><b>Enter</b></a>`;

  const home = () => `<section class="hero">
      <img src="assets/logo.png" alt="Pedne Vikas Manch logo" width="640" height="640">
      <h1 tabindex="-1">Pedne Vikas Manch</h1><p>Choose where you would like to go.</p>
    </section><section class="doors" aria-label="Sections">${door("youth")}${door("women")}</section>`;

  const section = key => `<div class="${key}"><div class="head">
      <a class="back" href="#home">Back to home</a>
      <h1 tabindex="-1">${esc(SITE[key].name)}</h1><p>${esc(SITE[key].intro)}</p></div>
    <div class="grid">${SITE[key].categories.map(c => `<a class="tile" href="#${key}-${c.id}">
      <h2>${esc(c.name)}</h2><p>${esc(c.about)}</p>
      <ul>${c.activities.slice(0, 3).map(a => `<li>${esc(a.name)}</li>`).join("")}</ul>
      <b>${c.activities.length > 3 ? `See all ${c.activities.length} activities` : "See activities"}</b></a>`).join("")}</div></div>`;

  const details = a => {
    const rows = [["When", a.when], ["Where", a.where], ["Contact", a.contact]].filter(r => r[1]);
    const link = /^https?:\/\//.test(a.link || "") ? `<a class="go" href="${esc(a.link)}">Register</a>` : "";
    if (!rows.length && !link) return `<p class="soon">Details coming soon</p>`;
    return (rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>` : "") + link;
  };

  const category = (key, cat) => `<div class="${key}"><div class="head">
      <a class="back" href="#${key}">Back to ${esc(SITE[key].name)}</a>
      <h1 tabindex="-1">${esc(cat.name)}</h1><p>${esc(cat.about)}</p></div>
    <ul class="list">${cat.activities.map(a => `<li><h2>${esc(a.name)}</h2><p>${esc(a.about)}</p>${details(a)}</li>`).join("")}</ul>
    <div class="more"><h2>More in ${esc(SITE[key].name)}</h2><div>${SITE[key].categories.filter(c => c !== cat)
      .map(c => `<a href="#${key}-${c.id}">${esc(c.name)}</a>`).join("")}</div></div></div>`;

  const show = moved => {
    const hash = location.hash.slice(1);
    const key = Object.keys(SITE).find(k => hash === k || hash.startsWith(k + "-"));
    const cat = key && SITE[key].categories.find(c => hash === `${key}-${c.id}`);
    view.innerHTML = cat ? category(key, cat) : key ? section(key) : home();
    document.title = (cat ? cat.name + " | " : key ? SITE[key].name + " | " : "") + "Pedne Vikas Manch";
    document.querySelectorAll("[data-nav]").forEach(a =>
      a.dataset.nav === key ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    if (moved) { scrollTo(0, 0); view.querySelector("h1").focus({ preventScroll: true }); }
  };
  addEventListener("hashchange", () => show(true));
  show(false);
}
