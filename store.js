(() => {
  "use strict";

  const CART_KEY = "fatstore_cart_v1";
  const MAX_PER_GAME = 5;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const loadCart = () => {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); }
    catch { return []; }
  };
  const saveCart = (items) => localStorage.setItem(CART_KEY, JSON.stringify(items));
  const fmtVnd = (n) => Number(n || 0).toLocaleString("vi-VN") + "₫";
  const parsePrice = (text) => Number(String(text || "").replace(/[^\d]/g, "")) || 0;

  // Toast helper
  let toastWrap = document.querySelector(".toast-wrap");
  if (!toastWrap) {
    toastWrap = document.createElement("div");
    toastWrap.className = "toast-wrap";
    document.body.appendChild(toastWrap);
  }
  function toast(msg, kind = "ok") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = msg;
    toastWrap.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  // 1. Highlight active nav link from current URL
  const page = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll("nav a").forEach((a) => {
    a.classList.toggle("active", a.getAttribute("href") === page);
  });

  // 2. Cart Drawer & Button
  const nav = document.querySelector("header .container");
  if (nav && !document.getElementById("cart-open-btn")) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "cart-open-btn";
    btn.className = "cart-toggle-btn";
    btn.innerHTML = 'Giỏ hàng <span class="cart-badge" id="cart-count">0</span>';
    nav.appendChild(btn);

    const backdrop = document.createElement("div");
    backdrop.className = "cart-backdrop";
    backdrop.id = "cart-backdrop";
    const drawer = document.createElement("aside");
    drawer.className = "cart-drawer";
    drawer.id = "cart-drawer";
    drawer.innerHTML = `
      <div class="cart-head">
        <h3>Giỏ hàng FatStore</h3>
        <button type="button" class="btn btn-outline" id="cart-close-btn">Đóng</button>
      </div>
      <div class="cart-items" id="cart-items"></div>
      <div class="cart-foot">
        <div class="cart-total"><span>Tổng cộng</span><span id="cart-total">0₫</span></div>
        <button type="button" class="btn btn-amber" id="cart-checkout-btn">Thanh toán</button>
        <button type="button" class="btn btn-danger" id="cart-clear-btn">Xóa toàn bộ giỏ</button>
      </div>`;
    document.body.append(backdrop, drawer);

    const toggleCart = (open) => {
      drawer.classList.toggle("open", open);
      backdrop.classList.toggle("open", open);
    };
    btn.addEventListener("click", () => toggleCart(true));
    backdrop.addEventListener("click", () => toggleCart(false));
    document.getElementById("cart-close-btn").addEventListener("click", () => toggleCart(false));
    document.getElementById("cart-checkout-btn").addEventListener("click", () => {
      const items = loadCart();
      if (!items.length) return toast("Cảnh báo: Giỏ hàng đang trống!", "warn");
      const total = items.reduce((s, x) => s + x.price * x.qty, 0);
      if (confirm(`Xác nhận đặt mua ${items.reduce((s, x) => s + x.qty, 0)} sản phẩm với tổng tiền ${fmtVnd(total)}?`)) {
        saveCart([]);
        renderCart();
        toggleCart(false);
        toast("Đặt hàng thành công! Cảm ơn bạn đã mua tại FatStore.", "ok");
      }
    });
    document.getElementById("cart-clear-btn").addEventListener("click", () => {
      if (!loadCart().length) return toast("Giỏ hàng đã trống.", "warn");
      if (confirm("Cảnh báo: Bạn chắc chắn muốn xóa toàn bộ sản phẩm khỏi giỏ hàng?")) {
        saveCart([]);
        renderCart();
        toast("Đã xóa toàn bộ giỏ hàng.", "warn");
      }
    });
  }

  function renderCart() {
    const items = loadCart();
    const countEl = document.getElementById("cart-count");
    const listEl = document.getElementById("cart-items");
    const totalEl = document.getElementById("cart-total");
    if (!countEl || !listEl || !totalEl) return;

    countEl.textContent = String(items.reduce((s, x) => s + x.qty, 0));
    totalEl.textContent = fmtVnd(items.reduce((s, x) => s + x.price * x.qty, 0));

    if (!items.length) {
      listEl.innerHTML = '<div class="empty-msg">Chưa có game nào trong giỏ hàng.</div>';
      return;
    }
    listEl.innerHTML = items.map((it, i) => `
      <div class="cart-item">
        <div><strong>${it.title}</strong><small>${fmtVnd(it.price)} × ${it.qty}</small></div>
        <div class="cart-qty">
          <button type="button" data-act="dec" data-i="${i}">−</button>
          <span>${it.qty}</span>
          <button type="button" data-act="inc" data-i="${i}">+</button>
        </div>
      </div>`).join("");

    listEl.querySelectorAll("button[data-act]").forEach((b) => {
      b.addEventListener("click", () => {
        const list = loadCart();
        const idx = Number(b.dataset.i);
        if (!list[idx]) return;
        if (b.dataset.act === "inc") {
          if (list[idx].qty >= MAX_PER_GAME) return toast(`Giới hạn tối đa ${MAX_PER_GAME} bản cho mỗi tựa game!`, "warn");
          list[idx].qty++;
        } else {
          list[idx].qty--;
          if (list[idx].qty <= 0) list.splice(idx, 1);
        }
        saveCart(list);
        renderCart();
      });
    });
  }

  function addToCart(title, price) {
    const list = loadCart();
    const existing = list.find((x) => x.title === title);
    if (existing) {
      if (existing.qty >= MAX_PER_GAME) return toast(`Cảnh báo: Mỗi game chỉ mua tối đa ${MAX_PER_GAME} bản!`, "warn");
      existing.qty++;
    } else {
      list.push({ title, price, qty: 1 });
    }
    saveCart(list);
    renderCart();
    toast(`Đã thêm "${title}" vào giỏ hàng.`, "ok");
  }

  renderCart();

  // 3. Inject Add-to-cart buttons + Preorder handler + subtle 3D tilt
  document.querySelectorAll(".game-card").forEach((card) => {
    const title = card.querySelector("h3")?.textContent?.trim();
    const priceText = card.querySelector(".new-price")?.textContent;
    const price = parsePrice(priceText);
    const btn = card.querySelector("a.btn");

    if (btn && btn.textContent.toLowerCase().includes("đặt trước")) {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        if (confirm(`Xác nhận đăng ký thông báo & đặt trước "${title}"?`)) {
          toast(`Đã ghi nhận đặt trước "${title}".`, "ok");
        }
      });
    } else if (title && price > 0) {
      let actions = card.querySelector(".card-actions");
      if (!actions) {
        actions = document.createElement("div");
        actions.className = "card-actions";
        if (btn) actions.appendChild(btn);
        card.querySelector(".game-card-content")?.appendChild(actions);
      }
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn btn-amber";
      addBtn.textContent = "+ Giỏ";
      addBtn.addEventListener("click", () => addToCart(title, price));
      actions.appendChild(addBtn);
    }

    // Subtle 3D tilt (reduced motion safe)
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(hover: hover)").matches) {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    }
  });

  // 4. Live Search / Filter / Sort on games.html
  const grid = document.querySelector(".featured-games .game-grid");
  if (grid && page === "games.html") {
    const cards = Array.from(grid.querySelectorAll(".game-card"));
    const toolbar = document.createElement("div");
    toolbar.className = "store-toolbar";
    toolbar.innerHTML = `
      <input type="search" id="game-search" placeholder="Tìm tên game (Cyberpunk, Elden Ring...)" />
      <div class="filter-chips">
        <button type="button" class="chip active" data-filter="all">Tất cả</button>
        <button type="button" class="chip" data-filter="sale">Giảm giá</button>
        <button type="button" class="chip" data-filter="hot">Hot</button>
        <button type="button" class="chip" data-filter="new">Mới</button>
      </div>
      <select id="game-sort">
        <option value="default">Sắp xếp: Mặc định</option>
        <option value="asc">Giá tăng dần</option>
        <option value="desc">Giá giảm dần</option>
      </select>`;
    grid.parentElement.insertBefore(toolbar, grid);

    let filter = "all";
    const apply = () => {
      const q = document.getElementById("game-search").value.trim().toLowerCase();
      const sort = document.getElementById("game-sort").value;
      const list = cards.slice().sort((a, b) => {
        const pa = parsePrice(a.querySelector(".new-price")?.textContent);
        const pb = parsePrice(b.querySelector(".new-price")?.textContent);
        return sort === "asc" ? pa - pb : sort === "desc" ? pb - pa : 0;
      });
      let visible = 0;
      list.forEach((c) => {
        const t = c.querySelector("h3")?.textContent.toLowerCase() || "";
        const matchQ = !q || t.includes(q);
        const matchF = filter === "all" || c.classList.contains(filter);
        c.style.display = matchQ && matchF ? "" : "none";
        if (matchQ && matchF) visible++;
        grid.appendChild(c);
      });
      if (visible === 0) toast("Không tìm thấy tựa game phù hợp.", "warn");
    };
    document.getElementById("game-search").addEventListener("input", apply);
    document.getElementById("game-sort").addEventListener("change", apply);
    toolbar.querySelectorAll(".chip").forEach((ch) => {
      ch.addEventListener("click", () => {
        toolbar.querySelectorAll(".chip").forEach((x) => x.classList.remove("active"));
        ch.classList.add("active");
        filter = ch.dataset.filter;
        apply();
      });
    });
  }

  // 5. Strict Form Validation on login.html & register.html
  const form = document.querySelector(".form-container form");
  if (form) {
    const alertBox = document.createElement("div");
    alertBox.className = "form-alert";
    form.prepend(alertBox);
    const showAlert = (msg, kind) => {
      alertBox.className = `form-alert show ${kind}`;
      alertBox.textContent = msg;
    };

    const pw = form.querySelector("#password");
    const cpw = form.querySelector("#confirm-password");
    let meterBar = null;
    if (pw && cpw) {
      const meter = document.createElement("div");
      meter.className = "pw-meter";
      meterBar = document.createElement("span");
      meter.appendChild(meterBar);
      pw.insertAdjacentElement("afterend", meter);
      pw.addEventListener("input", () => {
        const v = pw.value;
        let score = 0;
        if (v.length >= 6) score += 35;
        if (v.length >= 10) score += 20;
        if (/[A-Z]/.test(v) && /[0-9]/.test(v)) score += 25;
        if (/[^a-zA-Z0-9]/.test(v)) score += 20;
        meterBar.style.width = score + "%";
        meterBar.style.background = score >= 75 ? "#10b981" : score >= 45 ? "#f59e0b" : "#f43f5e";
      });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = form.querySelector("#email");
      const user = form.querySelector("#username");
      if (email && !EMAIL_RE.test(email.value.trim())) {
        return showAlert("Lỗi: Email không đúng định dạng (VD: user@gmail.com).", "err");
      }
      if (user && user.value.trim().length < 3) {
        return showAlert("Lỗi: Tên đăng nhập phải có ít nhất 3 ký tự.", "err");
      }
      if (pw && pw.value.length < 6) {
        return showAlert("Lỗi: Mật khẩu phải có tối thiểu 6 ký tự.", "err");
      }
      if (cpw && pw.value !== cpw.value) {
        return showAlert("Cảnh báo: Xác nhận mật khẩu không khớp!", "err");
      }
      showAlert(cpw ? "Tài khoản hợp lệ! Đăng ký mô phỏng thành công." : "Đăng nhập mô phỏng thành công!", "ok");
      toast(cpw ? "Đăng ký thành công!" : "Chào mừng quay lại FatStore!", "ok");
    });
  }
})();
