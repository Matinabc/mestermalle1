// منطق صفحه. تنظیمات در config.js و داده‌های منو در menu.js است.
const fa = n => String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
const $ = id => document.getElementById(id);
const norm = s => String(s).replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\u064B-\u065F\u0670\u200c\u200d\s]/g,"").toLowerCase();
const itemOf = key => { const [c,i] = key.split(":"); const cat = MENU.find(x => x.id === c); return {cat, it:cat.items[+i]}; };

/* ---------- stars ---------- */
(function(){
  const sky = $("sky"); const frag = document.createDocumentFragment();
  for (let i = 0; i < 46; i++){
    const s = document.createElement("i"), z = 1 + Math.random() * 2.6;
    s.style.cssText = `top:${Math.random()*100}%;left:${Math.random()*100}%;width:${z}px;height:${z}px;--d:${3 + Math.random()*4}s;--delay:${Math.random()*5}s`;
    frag.appendChild(s);
  }
  sky.appendChild(frag);
})();

/* ---------- top bar + progress ---------- */
const bar = $("top-bar"), prog = $("prog");
function onScroll(){
  bar.classList.toggle("solid", scrollY > 30);
  const h = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${h > 0 ? Math.min(scrollY / h, 1) : 0})`;
}
onScroll(); addEventListener("scroll", onScroll, {passive:true});

/* ---------- reveal on scroll ---------- */
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } });
}, {threshold:.12}) : null;
document.querySelectorAll(".reveal").forEach(el => io ? io.observe(el) : el.classList.add("in"));

/* ---------- toast ---------- */
const toast = $("toast"); let tt;
function say(msg){ toast.textContent = msg; toast.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("show"), 2000); }

/* ---------- cart ---------- */
const cart = new Map();
const total = () => [...cart].reduce((s,[k,q]) => s + itemOf(k).it[1] * q, 0);
const count = () => [...cart.values()].reduce((a,b) => a + b, 0);

function setQty(key, q){
  if (q <= 0) cart.delete(key); else cart.set(key, q);
  refresh();
}
function refresh(){
  document.querySelectorAll(".add").forEach(b => {
    const q = cart.get(b.dataset.key) || 0;
    b.dataset.qty = q; b.querySelector(".q").textContent = fa(q);
  });
  const n = count();
  $("cbCount").textContent = fa(n);
  $("cbTotal").textContent = fa(total()) + " هزار";
  $("cartBar").classList.toggle("show", n > 0);
  if ($("sheet").open){ n ? renderLines() : $("sheet").close(); }
}
function bump(btn){ btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop"); }

function renderLines(){
  const ul = $("lines"); ul.innerHTML = "";
  cart.forEach((q, key) => {
    const {it} = itemOf(key);
    const li = document.createElement("li"); li.className = "line";
    li.innerHTML =
      `<span class="ln">${it[0]}</span>` +
      `<span class="step"><button type="button" aria-label="کم کردن">−</button><span>${fa(q)}</span><button type="button" aria-label="زیاد کردن">+</button></span>` +
      `<span class="lp">${fa(it[1] * q)}</span>`;
    const [minus, plus] = li.querySelectorAll("button");
    minus.onclick = () => setQty(key, q - 1);
    plus.onclick = () => setQty(key, q + 1);
    ul.appendChild(li);
  });
  $("sheetTotal").textContent = fa(total()) + " هزار تومان";
  const text = orderText();
  const wa = $("waOrder");
  if (CONFIG.whatsapp){ wa.hidden = false; wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`; }
}
function orderText(){
  const lines = [...cart].map(([k,q]) => { const {it} = itemOf(k); return `${fa(q)}× ${it[0]} — ${fa(it[1]*q)}`; });
  return `سفارش ${CONFIG.name}\n` + lines.join("\n") + `\nجمع: ${fa(total())} هزار تومان`;
}
$("cartBar").onclick = () => { renderLines(); $("sheet").showModal(); };
$("sheetClose").onclick = () => $("sheet").close();
$("sheet").addEventListener("click", e => { if (e.target === $("sheet")) $("sheet").close(); });
$("clearCart").onclick = () => { cart.clear(); refresh(); $("sheet").close(); };
$("copyOrder").onclick = async () => {
  try { await navigator.clipboard.writeText(orderText()); say("لیست کپی شد"); }
  catch(e){ say("کپی نشد"); }
};

/* ---------- picks (change ids / indexes freely) ---------- */
[["torshi",0],["shami",2],["chicken",0],["bandari",0],["potato",0]].forEach(([c,i]) => {
  const cat = MENU.find(x => x.id === c), it = cat.items[i];
  const d = document.createElement("div"); d.className = "pick";
  d.innerHTML = `<div><small>${cat.title}</small><strong>${it[0]}</strong></div>` +
    `<div class="pr"><b>${fa(it[1])}<span>هزار تومان</span></b>` +
    `<button class="add" type="button" data-key="${c}:${i}" aria-label="افزودن ${it[0]}"><span>+</span><span class="q"></span></button></div>`;
  $("rail").appendChild(d);
});

/* ---------- simple category menu ---------- */
const acc = $("acc");
const categoryNav = $("categoryNav");
let activeCategory = MENU[0]?.id || "all";

function renderCategoryNav(){
  const categories = [{id:"all", title:"همه"}, ...MENU];
  categoryNav.innerHTML = "";
  categories.forEach(cat => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-chip" + (cat.id === activeCategory ? " active" : "");
    button.textContent = cat.title;
    button.setAttribute("aria-pressed", String(cat.id === activeCategory));
    button.onclick = () => {
      activeCategory = cat.id;
      renderCategoryNav();
      filterMenu();
    };
    categoryNav.appendChild(button);
  });
}

MENU.forEach(cat => {
  const sec = document.createElement("section");
  sec.className = "cat";
  sec.dataset.category = cat.id;
  sec.innerHTML = `<h3 class="cat-heading">${cat.title}</h3><ul></ul>`;
  const ul = sec.querySelector("ul");
  cat.items.forEach(([name, price, desc], i) => {
    const li = document.createElement("li"); li.className = "it";
    li.dataset.s = norm(name + " " + (desc || "") + " " + cat.title);
    li.innerHTML =
      `<div><div class="name">${name}</div>${desc ? `<p class="desc">${desc}</p>` : ""}</div>` +
      `<div class="buy"><span class="price">${fa(price)}<small>هزار</small></span>` +
      `<button class="add" type="button" data-key="${cat.id}:${i}" aria-label="افزودن ${name}"><span>+</span><span class="q"></span></button></div>`;
    ul.appendChild(li);
  });
  acc.appendChild(sec);
});

function filterMenu(){
  const q = norm($("q").value);
  let any = false;
  acc.querySelectorAll(".cat").forEach(sec => {
    const categoryMatches = activeCategory === "all" || sec.dataset.category === activeCategory;
    let hits = 0;
    sec.querySelectorAll(".it").forEach(li => {
      const matches = !q || li.dataset.s.includes(q);
      li.hidden = !matches || (!q && !categoryMatches);
      if (!li.hidden) hits++;
    });
    sec.hidden = hits === 0;
    if (hits) any = true;
  });
  $("empty").hidden = any;
  $("categoryHint").hidden = !!q;
  if (q) $("categoryHint").textContent = "نتایج جستجو در همه دسته‌ها نمایش داده می‌شود.";
  else $("categoryHint").textContent = activeCategory === "all" ? "نمایش همه غذاها" : "";
}
renderCategoryNav();
filterMenu();

document.addEventListener("click", e => {
  const b = e.target.closest(".add"); if (!b) return;
  setQty(b.dataset.key, (cart.get(b.dataset.key) || 0) + 1); bump(b);
});

/* ---------- search ---------- */
$("q").addEventListener("input", filterMenu);

/* ---------- find: map, route, optional contact buttons ---------- */
(function(){
  const {lat, lng, zoom} = CONFIG;
  $("map").src = `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&hl=fa&output=embed`;
  $("route").href = CONFIG.googleLink || `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  const box = $("actions");
  const add = (label, href) => { const a = document.createElement("a"); a.className = "btn"; a.textContent = label; a.href = href; a.target = "_blank"; a.rel = "noopener"; box.appendChild(a); };
  if (CONFIG.phone) add("تماس", "tel:" + CONFIG.phone);
  if (CONFIG.whatsapp) add("واتساپ", "https://wa.me/" + CONFIG.whatsapp);
  if (CONFIG.instagram) add("اینستاگرام", CONFIG.instagram);
  if (CONFIG.hours){ $("hours").hidden = false; $("hours").textContent = CONFIG.hours; }

  $("copy").onclick = async () => {
    try { await navigator.clipboard.writeText(CONFIG.address); say("آدرس کپی شد"); }
    catch(e){ say("کپی نشد؛ آدرس را دستی انتخاب کنید"); }
  };

  // structured data for search engines
  const ld = {
    "@context":"https://schema.org","@type":"Restaurant",
    name: CONFIG.name, servesCuisine:"ساندویچ و فست‌فود",
    address:{"@type":"PostalAddress",addressLocality:"قم",addressCountry:"IR",streetAddress:CONFIG.address},
    geo:{"@type":"GeoCoordinates",latitude:lat,longitude:lng}
  };
  if (CONFIG.phone) ld.telephone = CONFIG.phone;
  const s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(ld);
  document.head.appendChild(s);
})();

refresh();
