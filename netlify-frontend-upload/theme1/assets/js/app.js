/**
 * Evorise Solutions — Theme 1 Application Controller
 * Developed by Evorise Solutions. All copyright for Evorise Solutions.
 */

let currentCurrency = 'BDT';
let currentCategory = 'All';
let searchQuery = '';

function formatPrice(p) {
  if (currentCurrency === 'USD') {
    return '$' + p.priceUSD.toLocaleString();
  }
  return '৳' + p.priceBDT.toLocaleString();
}

function renderProducts() {
  const grid = document.getElementById('products-grid');
  const countEl = document.getElementById('product-count');
  if (!grid) return;

  const filtered = PRODUCTS.filter(p => {
    const matchCat = currentCategory === 'All' || p.category === currentCategory;
    const matchSearch = !searchQuery || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  if (countEl) {
    countEl.textContent = `${filtered.length} Products`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-16 text-center text-gray-400">No matching products found.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <div class="product-card group bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between">
      <div class="relative rounded-xl overflow-hidden bg-gray-50 aspect-square mb-4">
        <img src="${p.img}" alt="${p.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <span class="absolute top-2.5 left-2.5 bg-brand-dark/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm">
          ${p.badge}
        </span>
      </div>
      <div class="space-y-1.5 flex-1">
        <span class="text-[11px] font-bold uppercase tracking-wider text-brand-600">${p.category}</span>
        <h3 class="font-bold text-sm text-gray-900 group-hover:text-brand-600 transition-colors line-clamp-2">${p.name}</h3>
        <div class="flex items-center gap-1 text-amber-500 text-xs">
          ★ ${p.rating} <span class="text-gray-400 text-[10px]">(Verified)</span>
        </div>
      </div>
      <div class="pt-4 mt-3 border-t border-gray-100 flex items-center justify-between">
        <span class="font-extrabold text-base text-gray-950 font-display">${formatPrice(p)}</span>
        <button onclick="addToCart(${p.id})" class="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-brand-600 hover:text-white text-gray-800 text-xs font-bold transition-all">
          + Add
        </button>
      </div>
    </div>
  `).join('');
}

function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.cat-pill').forEach(btn => {
    if (btn.getAttribute('data-cat') === cat) {
      btn.className = "cat-pill px-3.5 py-1.5 rounded-full bg-brand-dark text-white shadow-sm";
    } else {
      btn.className = "cat-pill px-3.5 py-1.5 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200";
    }
  });
  renderProducts();
}

function handleSearch(q) {
  searchQuery = q.trim();
  renderProducts();
}

function changeCurrency(c) {
  currentCurrency = c;
  renderProducts();
  renderCart();
}

// Global App Initialization
document.addEventListener('DOMContentLoaded', () => {
  renderProducts();
  renderCart();
});

