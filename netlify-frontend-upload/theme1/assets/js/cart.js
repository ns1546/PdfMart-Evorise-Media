/**
 * Evorise Solutions — Theme 1 Reactive Cart Engine
 * Developed by Evorise Solutions. All copyright for Evorise Solutions.
 */

let cart = JSON.parse(localStorage.getItem('evorise_theme1_cart') || '[]');

function saveCart() {
  localStorage.setItem('evorise_theme1_cart', JSON.stringify(cart));
}

function toggleCart() {
  const drawer = document.getElementById('cart-drawer');
  const panel = document.getElementById('cart-panel');
  if (!drawer || !panel) return;
  if (drawer.classList.contains('opacity-0')) {
    drawer.classList.remove('opacity-0', 'pointer-events-none');
    panel.classList.remove('translate-x-full');
  } else {
    drawer.classList.add('opacity-0', 'pointer-events-none');
    panel.classList.add('translate-x-full');
  }
}

function addToCart(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  const existing = cart.find(x => x.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...p, qty: 1 });
  }
  saveCart();
  renderCart();
  toggleCart();
}

function updateQty(id, delta) {
  const item = cart.find(x => x.id === id);
  if (item) {
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(x => x.id !== id);
    }
  }
  saveCart();
  renderCart();
}

function renderCart() {
  const badge = document.getElementById('cart-badge');
  const countEl = document.getElementById('cart-item-count');
  const list = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  const totalEl = document.getElementById('cart-total');

  if (!badge || !list) return;

  const totalItems = cart.reduce((acc, i) => acc + i.qty, 0);
  badge.textContent = totalItems;
  if (countEl) countEl.textContent = totalItems;

  if (cart.length === 0) {
    list.innerHTML = `<div class="py-16 text-center text-gray-400 text-xs">Your shopping cart is empty.</div>`;
    if (subtotalEl) subtotalEl.textContent = currentCurrency === 'USD' ? '$0' : '৳0';
    if (totalEl) totalEl.textContent = currentCurrency === 'USD' ? '$0' : '৳0';
    return;
  }

  const totalVal = cart.reduce((acc, i) => {
    const price = currentCurrency === 'USD' ? i.priceUSD : i.priceBDT;
    return acc + price * i.qty;
  }, 0);

  const formattedTotal = currentCurrency === 'USD' ? '$' + totalVal.toLocaleString() : '৳' + totalVal.toLocaleString();
  if (subtotalEl) subtotalEl.textContent = formattedTotal;
  if (totalEl) totalEl.textContent = formattedTotal;

  list.innerHTML = cart.map(i => {
    const itemPrice = currentCurrency === 'USD' ? '$' + (i.priceUSD * i.qty).toLocaleString() : '৳' + (i.priceBDT * i.qty).toLocaleString();
    return `
      <div class="py-3 flex items-center justify-between gap-3">
        <img src="${i.img}" class="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0" alt="${i.name}">
        <div class="flex-1 min-w-0">
          <h4 class="font-bold text-xs text-gray-900 truncate">${i.name}</h4>
          <p class="text-[11px] font-semibold text-brand-600 mt-0.5">${itemPrice}</p>
        </div>
        <div class="flex items-center gap-2 border border-gray-200 rounded-lg p-1">
          <button onclick="updateQty(${i.id}, -1)" class="w-5 h-5 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded text-xs">-</button>
          <span class="text-xs font-bold w-4 text-center">${i.qty}</span>
          <button onclick="updateQty(${i.id}, 1)" class="w-5 h-5 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded text-xs">+</button>
        </div>
      </div>
    `;
  }).join('');
}

function openCheckoutModal() {
  if (cart.length === 0) {
    alert('Your cart is empty! Add products first.');
    return;
  }
  toggleCart();
  document.getElementById('checkout-modal').classList.remove('hidden');
}

function closeCheckoutModal() {
  document.getElementById('checkout-modal').classList.add('hidden');
}

function handlePlaceOrder(e) {
  e.preventDefault();
  const code = 'EVO-' + Math.floor(100000 + Math.random() * 900000);
  document.getElementById('success-code').textContent = code;
  cart = [];
  saveCart();
  renderCart();
  closeCheckoutModal();
  document.getElementById('order-success').classList.remove('hidden');
}

function closeSuccessModal() {
  document.getElementById('order-success').classList.add('hidden');
}

