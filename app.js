
const products = [
  { id: "p1", name: "Bluetooth Headphones", price: 899, category: "Electronics", desc: "Compact and lightweight for daily use." },
  { id: "p2", name: "Wireless Mouse", price: 349, category: "Electronics", desc: "Silent click, ergonomic design." },
  { id: "p3", name: "Thermos (500ml)", price: 279, category: "Lifestyle", desc: "Keeps drinks hot/cold, leak-proof lid." },
  { id: "p4", name: "A5 Notebook", price: 79, category: "Stationery", desc: "Lined pages, hardcover." },
  { id: "p5", name: "USB-C Cable", price: 129, category: "Accessories", desc: "Fast charging support, braided durability." },
  { id: "p6", name: "Laptop Stand", price: 499, category: "Accessories", desc: "Adjustable angle, aluminum body." }
];

const els = {
  productGrid: document.getElementById("productGrid"),
  productCount: document.getElementById("productCount"),
  searchInput: document.getElementById("searchInput"),

  cartEmpty: document.getElementById("cartEmpty"),
  cartList: document.getElementById("cartList"),
  cartItemsPill: document.getElementById("cartItemsPill"),

  subtotalText: document.getElementById("subtotalText"),
  shippingText: document.getElementById("shippingText"),
  totalText: document.getElementById("totalText"),

  clearCartBtn: document.getElementById("clearCartBtn"),
  checkoutBtn: document.getElementById("checkoutBtn"),
  checkoutNote: document.getElementById("checkoutNote"),
};

const money = (n) => `₺${Number(n).toLocaleString("en-US")}`;

function loadCart(){
  try{
    const raw = localStorage.getItem("cart_v1");
    if(!raw) return {};
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === "object") ? parsed : {};
  } catch {
    return {};
  }
}

function saveCart(cart){
  localStorage.setItem("cart_v1", JSON.stringify(cart));
}

let cart = loadCart(); // { [productId]: qty }

function cartItemCount(){
  return Object.values(cart).reduce((a,b)=>a+b, 0);
}

function computeTotals(){
  let subtotal = 0;
  for(const [pid, qty] of Object.entries(cart)){
    const p = products.find(x => x.id === pid);
    if(p) subtotal += p.price * qty;
  }
  // Simple shipping rule for mockup:
  const shipping = subtotal === 0 ? 0 : (subtotal >= 1500 ? 0 : 79);
  return { subtotal, shipping, total: subtotal + shipping };
}

function setCartVisibility(){
  const has = cartItemCount() > 0;
  els.cartEmpty.hidden = has;
  els.cartList.hidden = !has;
  els.checkoutBtn.disabled = !has;
  els.clearCartBtn.disabled = !has;
}

function renderProducts(filterText=""){
  const q = filterText.trim().toLowerCase();
  const filtered = q
    ? products.filter(p => (p.name + " " + p.category).toLowerCase().includes(q))
    : products;

  els.productCount.textContent = `${filtered.length} products`;

  els.productGrid.innerHTML = filtered.map(p => {
    const inCartQty = cart[p.id] || 0;
    return `
      <article class="card" data-id="${p.id}">
        <div class="card__top">
          <div>
            <h3 class="card__title">${escapeHtml(p.name)}</h3>
            <p class="card__desc">${escapeHtml(p.desc)}</p>
          </div>
          <span class="badge">${escapeHtml(p.category)}</span>
        </div>
        <div class="card__bottom">
          <div class="price">${money(p.price)}</div>
          <button class="btn btn--primary" type="button" data-action="add">
            ${inCartQty ? `In cart (${inCartQty})` : "Add to cart"}
          </button>
        </div>
      </article>
    `;
  }).join("");

  els.productGrid.querySelectorAll("button[data-action='add']").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const card = e.currentTarget.closest(".card");
      const pid = card?.getAttribute("data-id");
      if(!pid) return;
      addToCart(pid, 1);
    });
  });
}

function renderCart(){
  const ids = Object.keys(cart);
  if(ids.length === 0){
    els.cartList.innerHTML = "";
    updateSummary();
    setCartVisibility();
    updatePills();
    return;
  }

  els.cartList.innerHTML = ids.map(pid => {
    const p = products.find(x => x.id === pid);
    if(!p) return "";
    const qty = cart[pid];
    const line = p.price * qty;

    return `
      <div class="cart-item" data-id="${pid}">
        <div class="cart-item__row">
          <div>
            <p class="cart-item__title">${escapeHtml(p.name)}</p>
            <p class="cart-item__meta">${escapeHtml(p.category)} • ${money(p.price)} / item</p>
          </div>
          <div><strong>${money(line)}</strong></div>
        </div>

        <div class="qty" aria-label="Quantity controls">
          <button class="btn" type="button" data-action="dec" aria-label="Decrease">−</button>
          <div class="count" aria-label="Quantity">${qty}</div>
          <button class="btn" type="button" data-action="inc" aria-label="Increase">+</button>
          <button class="btn btn--ghost" type="button" data-action="remove">Remove</button>
        </div>
      </div>
    `;
  }).join("");

  els.cartList.querySelectorAll(".cart-item button").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const wrap = e.currentTarget.closest(".cart-item");
      const pid = wrap?.getAttribute("data-id");
      const action = e.currentTarget.getAttribute("data-action");
      if(!pid || !action) return;

      if(action === "inc") addToCart(pid, 1);
      if(action === "dec") addToCart(pid, -1);
      if(action === "remove") removeFromCart(pid);
    });
  });

  updateSummary();
  setCartVisibility();
  updatePills();
}

function updatePills(){
  const count = cartItemCount();
  els.cartItemsPill.textContent = `${count} items`;
}

function updateSummary(){
  const { subtotal, shipping, total } = computeTotals();
  els.subtotalText.textContent = money(subtotal);
  els.shippingText.textContent = money(shipping);
  els.totalText.textContent = money(total);

  if(subtotal === 0){
    els.checkoutNote.textContent = "";
  } else if(subtotal >= 1500){
    els.checkoutNote.textContent = "Free shipping 🎉";
  } else {
    const remain = 1500 - subtotal;
    els.checkoutNote.textContent = `Add ${money(remain)} more for free shipping.`;
  }
}

function addToCart(pid, delta){
  const current = cart[pid] || 0;
  const next = current + delta;

  if(next <= 0){
    delete cart[pid];
  } else {
    cart[pid] = next;
  }

  saveCart(cart);
  renderCart();
  renderProducts(els.searchInput.value);
}

function removeFromCart(pid){
  delete cart[pid];
  saveCart(cart);
  renderCart();
  renderProducts(els.searchInput.value);
}

function clearCart(){
  cart = {};
  saveCart(cart);
  renderCart();
  renderProducts(els.searchInput.value);
}

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

els.searchInput.addEventListener("input", (e) => {
  renderProducts(e.target.value);
});

els.clearCartBtn.addEventListener("click", clearCart);

els.checkoutBtn.addEventListener("click", () => {
  const { total } = computeTotals();
  alert(`Mock checkout ✅\nTotal: ${money(total)}\n(This is a UI prototype.)`);
});

renderProducts("");
renderCart();
setCartVisibility();
updatePills();