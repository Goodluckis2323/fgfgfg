(function(){
  "use strict";

  const STORAGE_KEY = "stem-store-demo-cart-v1";
  const PRODUCT = {
    id: "stem-mg-555",
    title: "Шуруповёрт STEM MG 555",
    price: 8500,
    status: "Ожидается поступление"
  };
  let cart = [];
  let toastTimer = null;
  let focusBeforeDrawer = null;

  const $ = (id) => document.getElementById(id);
  const money = (amount) => new Intl.NumberFormat("ru-RU", {maximumFractionDigits:0}).format(amount) + " ₸";
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter((item) => item && item.id === PRODUCT.id && Number.isInteger(item.qty) && item.qty > 0)
                  .map((item) => ({id: PRODUCT.id, qty: Math.min(10, item.qty)}));
    } catch (_) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (_) {}
    updateCart();
  }
  function count() { return cart.reduce((sum, item) => sum + item.qty, 0); }
  function subtotal() { return cart.reduce((sum, item) => sum + (item.id === PRODUCT.id ? PRODUCT.price : 0) * item.qty, 0); }

  function toast(message) {
    const box = $("toast");
    box.textContent = message;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), 3200);
  }

  function showDrawer() {
    focusBeforeDrawer = document.activeElement;
    const drawer = $("cart-drawer");
    $("overlay").hidden = false;
    $("overlay").classList.add("visible");
    document.body.classList.add("locked");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    setTimeout(() => $("close-cart").focus(), 100);
  }
  function closeDrawer() {
    const drawer = $("cart-drawer");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    $("overlay").classList.remove("visible");
    document.body.classList.remove("locked");
    setTimeout(() => { $("overlay").hidden = true; }, 280);
    if (focusBeforeDrawer && typeof focusBeforeDrawer.focus === "function") focusBeforeDrawer.focus();
  }

  function updateCart() {
    const countItems = count();
    $("cart-count").textContent = String(countItems);
    $("drawer-count").textContent = String(countItems);
    $("cart-total").textContent = money(subtotal());
    $("checkout-total").textContent = money(subtotal());
    $("cart-footer").hidden = countItems === 0;

    const body = $("cart-items");
    body.replaceChildren();
    if (countItems === 0) {
      const empty = el("div", "empty-cart");
      empty.appendChild(el("div", "", "↗"));
      empty.appendChild(el("h3", "", "Пока пусто"));
      empty.appendChild(el("p", "", "Выбранные товары появятся здесь."));
      const link = el("a", "button button-primary", "Смотреть каталог");
      link.href = "#catalog";
      link.addEventListener("click", closeDrawer);
      empty.appendChild(link);
      body.appendChild(empty);
      return;
    }

    cart.forEach((item) => {
      const line = el("div", "cart-line");
      line.appendChild(el("div", "cart-thumbnail", "STEM"));
      const info = el("div", "cart-info");
      info.appendChild(el("h4", "", PRODUCT.title));
      info.appendChild(el("p", "", "Демо • товар сейчас не продаётся"));
      info.appendChild(el("strong", "", money(PRODUCT.price * item.qty)));
      const controls = el("div", "cart-controls");
      const minus = el("button", "", "−");
      minus.type = "button";
      minus.setAttribute("aria-label", "Уменьшить количество");
      minus.addEventListener("click", () => modifyQuantity(-1));
      const qty = el("span", "", String(item.qty));
      const plus = el("button", "", "+");
      plus.type = "button";
      plus.setAttribute("aria-label", "Увеличить количество");
      plus.addEventListener("click", () => modifyQuantity(1));
      const remove = el("button", "cart-remove", "Удалить");
      remove.type = "button";
      remove.addEventListener("click", () => {cart = [];saveCart();});
      controls.append(minus, qty, plus, remove);
      info.appendChild(controls);
      line.appendChild(info);
      body.appendChild(line);
    });
  }

  function addDemoProduct() {
    const row = cart.find((item) => item.id === PRODUCT.id);
    if (row) {
      if (row.qty >= 10) { toast("В демонстрации доступно не более 10 единиц."); return; }
      row.qty++;
    } else cart.push({id: PRODUCT.id, qty: 1});
    saveCart();
    $("product-dialog").close();
    showDrawer();
    toast("Товар добавлен в демонстрационную корзину.");
  }
  function modifyQuantity(delta) {
    const row = cart.find((item) => item.id === PRODUCT.id);
    if (!row) return;
    row.qty += delta;
    if (row.qty <= 0) cart = [];
    else row.qty = Math.min(10, row.qty);
    saveCart();
  }

  function openModal(id) {
    const dialog = $(id);
    if (dialog && !dialog.open) dialog.showModal();
  }
  function closeModal(id) {
    const dialog = $(id);
    if (dialog && dialog.open) dialog.close();
  }
  function openProduct() { openModal("product-dialog"); }

  function setupFilters() {
    const filters = [...document.querySelectorAll(".filter")];
    const product = document.querySelector(".product-card");
    const coming = document.querySelector(".catalog-coming");
    const grid = $("product-grid");
    const empty = el("div", "catalog-empty");
    empty.style.cssText = "padding:44px 22px;background:#f1f6fb;border:1px solid #e0ebf3;border-radius:16px;grid-column:1/-1;text-align:center";
    empty.appendChild(el("h3", "", "Скоро здесь появятся товары"));
    empty.appendChild(el("p", "", "Мы пока готовим эту категорию. Следите за новостями STEM."));
    empty.hidden = true;
    grid.appendChild(empty);

    filters.forEach((filter) => filter.addEventListener("click", () => {
      filters.forEach((f) => {f.classList.remove("active"); f.setAttribute("aria-pressed","false");});
      filter.classList.add("active");
      filter.setAttribute("aria-pressed","true");
      const value = filter.dataset.filter;
      product.hidden = !(value === "all" || value === "tools");
      coming.hidden = value !== "all";
      empty.hidden = !(value === "home" || value === "accessories");
    }));
  }

  function setupSearch() {
    const input = $("catalog-search");
    const results = $("search-results");
    const showResults = () => {
      const query = input.value.trim().toLowerCase();
      results.replaceChildren();
      if (!query || ["stem","mg","555","дрель","шуруп","инструмент","аккумулятор"].some((word) => word.includes(query) || query.includes(word))) {
        const button = el("button","search-result",PRODUCT.title + "  →");
        button.addEventListener("click", () => {
          closeModal("search-dialog");
          openProduct();
        });
        results.appendChild(button);
      } else {
        results.appendChild(el("p", "no-search", "По вашему запросу пока нет товаров."));
      }
    };
    input.addEventListener("input", showResults);
    $("search-trigger").addEventListener("click", () => {input.value = "";showResults();openModal("search-dialog");setTimeout(() => input.focus(),100);});
  }

  function setupDialogs() {
    ["product-dialog","checkout-dialog","success-dialog","search-dialog"].forEach((id) => {
      const dialog = $(id);
      dialog.addEventListener("click",(event) => {if (event.target === dialog) dialog.close();});
    });
    document.querySelectorAll("[data-close]").forEach((button) => {
      button.addEventListener("click", () => closeModal(button.dataset.close));
    });
    $("product-details-button").addEventListener("click", openProduct);
    $("feature-details-button").addEventListener("click", openProduct);
    $("demo-add").addEventListener("click", addDemoProduct);
    $("checkout-trigger").addEventListener("click", () => {
      closeDrawer();
      $("checkout-total").textContent = money(subtotal());
      openModal("checkout-dialog");
    });
    $("checkout-form").addEventListener("submit",(event) => {
      event.preventDefault();
      // Deliberately no server request, payment or personal-data collection.
      cart = [];
      saveCart();
      closeModal("checkout-dialog");
      openModal("success-dialog");
    });
    $("cart-trigger").addEventListener("click",showDrawer);
    $("close-cart").addEventListener("click",closeDrawer);
    $("overlay").addEventListener("click",closeDrawer);
  }

  function setupMobileMenu() {
    const toggle = $("mobile-toggle");
    const menu = $("mobile-menu");
    toggle.addEventListener("click", () => {
      const opened = toggle.getAttribute("aria-expanded") === "true";
      menu.hidden = opened;
      toggle.setAttribute("aria-expanded", String(!opened));
      toggle.setAttribute("aria-label", opened ? "Открыть меню" : "Закрыть меню");
    });
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click",()=>{
      menu.hidden = true;
      toggle.setAttribute("aria-expanded","false");
    }));
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $("cart-drawer").classList.contains("open")) closeDrawer();
    if (event.key === "Tab" && $("cart-drawer").classList.contains("open")) {
      const drawer = $("cart-drawer");
      const buttons = [...drawer.querySelectorAll("a,button,input,select")].filter((node) => !node.disabled && node.offsetParent !== null);
      if (!buttons.length) return;
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {event.preventDefault();last.focus();}
      else if (!event.shiftKey && document.activeElement === last) {event.preventDefault();first.focus();}
    }
  });

  function init() {
    $("copyright-year").textContent = String(new Date().getFullYear());
    cart = readCart();
    updateCart();
    setupFilters();
    setupSearch();
    setupDialogs();
    setupMobileMenu();
  }
  document.addEventListener("DOMContentLoaded", init);
})();