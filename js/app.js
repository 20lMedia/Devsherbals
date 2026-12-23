/**
 * Dev's Herbals - Core Application Controller (Indian Rupees ₹)
 */

// Global State
let currentCategory = "All";
let selectedWeight = {};
let currentSearch = "";
let currentPriceLimit = 300;
let currentSort = "featured";

function getProductWeightVariants(product) {
  if (!product.weights || !Array.isArray(product.weights) || product.weights.length === 0) {
    return [{ weight: product.size || "Standard", price: product.price }];
  }
  return product.weights.map(w => {
    if (typeof w === "object" && w.weight) {
      return { weight: w.weight, price: parseFloat(w.price) || product.price };
    }
    let p = product.price;
    if (w.includes("250g") || w.includes("200g") || w.includes("100g") || w.includes("125g")) {
      p = Math.round(product.price * 0.6);
    } else if (w.includes("1kg") || w.includes("2kg") || w.includes("800g")) {
      p = Math.round(product.price * 1.85);
    }
    return { weight: w, price: p };
  });
}

function updateCopyrightYear() {
  const currentYear = new Date().getFullYear();
  document.querySelectorAll(".copyright-year").forEach(el => {
    el.textContent = currentYear;
  });
}

let lastCartBadgeCount = null;
let lastWishlistBadgeCount = null;
let scrollRevealObserver = null;

function triggerPop(el, className = "pop") {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function initHeaderScroll() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const onScroll = () => {
    header.classList.toggle("scrolled", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function initScrollAnimations() {
  const targets = document.querySelectorAll(
    ".product-card, .feature-item, .page-banner, .section-header, .toolbar-wrapper, .footer-col, #about .hero-visual, #about .hero-content"
  );

  if (!("IntersectionObserver" in window)) {
    targets.forEach(target => target.classList.add("is-visible"));
    return;
  }

  if (!scrollRevealObserver) {
    scrollRevealObserver = new IntersectionObserver((entries) => {
      let staggerIdx = 0;
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const delay = Math.min(staggerIdx * 55, 330);
          entry.target.style.setProperty("--reveal-delay", `${delay}ms`);
          entry.target.classList.add("is-visible");
          scrollRevealObserver.unobserve(entry.target);
          staggerIdx++;
        }
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -20px 0px" });
  }

  targets.forEach(target => {
    if (!target.classList.contains("is-visible")) {
      target.classList.add("reveal-on-scroll");
      scrollRevealObserver.observe(target);
    }
  });
}

function mainInit() {
  initHeaderScroll();
  initCategories();
  renderProducts();
  setupEventListeners();
  updateCartUI();
  updateWishlistBadge();
  updateCopyrightYear();
  setTimeout(initScrollAnimations, 50);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mainInit);
} else {
  mainInit();
}

/* -------------------------------------------------------------
 * 1. RENDERING PRODUCTS & GRID
 * ------------------------------------------------------------- */
function getFilteredProducts(isFeaturedOnly = false) {
  if (isFeaturedOnly) {
    return PRODUCTS.filter(p => p.featured === true);
  }
  return PRODUCTS.filter(p => {
    const matchesCategory = currentCategory === "All" || p.category.toLowerCase() === currentCategory.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(currentSearch.toLowerCase()) ||
      p.subtitle.toLowerCase().includes(currentSearch.toLowerCase()) ||
      p.description.toLowerCase().includes(currentSearch.toLowerCase());
    const matchesPrice = p.price <= currentPriceLimit;
    return matchesCategory && matchesSearch && matchesPrice;
  }).sort((a, b) => {
    if (currentSort === "price-low") return a.price - b.price;
    if (currentSort === "price-high") return b.price - a.price;
    if (currentSort === "rating") return b.rating - a.rating;
    return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
  });
}

function renderProducts() {
  const grid = document.getElementById("product-grid") || document.getElementById("featured-product-grid");
  const countEl = document.getElementById("results-count");
  if (!grid) return;

  const isFeaturedOnly = grid.dataset.mode === "featured" || grid.id === "featured-product-grid";
  const products = getFilteredProducts(isFeaturedOnly);

  if (countEl) {
    countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? 's' : ''}`;
  }

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🌿</div>
        <h3>No herbal products found</h3>
        <p>Try adjusting your search criteria or resetting filters.</p>
        <button class="btn btn-outline" id="reset-filters-btn">Reset Filters</button>
      </div>
    `;
    document.getElementById("reset-filters-btn")?.addEventListener("click", resetFilters);
    return;
  }

  grid.innerHTML = products.map(product => {
    const isWish = auraCart.isWishlisted(product.id);
    const badgeClass = product.badgeColor === "red" ? "badge-red" : "badge-yellow";
    const variants = getProductWeightVariants(product);
    
    const selWeightName = selectedWeight[product.id];
    let selectedVariant = variants.find(v => v.weight === selWeightName) || variants[0];
    selectedWeight[product.id] = selectedVariant.weight;

    return `
      <article class="product-card" data-id="${product.id}">
        <div class="card-image-wrapper">
          ${product.badge ? `<span class="product-badge ${badgeClass}">${product.badge}</span>` : ''}
          <button class="wishlist-btn ${isWish ? 'active' : ''}" data-id="${product.id}" aria-label="Toggle Wishlist">
            <svg class="heart-icon" viewBox="0 0 24 24" fill="${isWish ? '#D90429' : 'none'}" stroke="${isWish ? '#D90429' : '#111'}" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l8.78-8.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
          <img src="${product.image}" alt="${product.name}" class="card-img" loading="lazy">
          <div class="card-overlay-actions">
            <button class="btn btn-quickview" data-id="${product.id}">Quick View</button>
          </div>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="card-category">${product.category}</span>
            <div class="card-rating">
              <span class="star-accent">★</span>
              <span class="rating-num">${product.rating}</span>
              <span class="reviews-count">(${product.reviewsCount})</span>
            </div>
          </div>
          <h3 class="card-title">${product.name}</h3>
          <p class="card-subtitle">${product.subtitle}</p>
          <div class="weight-variant-selector">
            ${variants.map(v => `<button class="variant-pill weight-pill ${v.weight === selectedVariant.weight ? 'active' : ''}" data-id="${product.id}" data-weight="${v.weight}" data-price="${v.price}">${v.weight}</button>`).join('')}
          </div>
          <div class="card-footer">
            <div class="card-prices">
              <span class="current-price" id="card-price-${product.id}">₹${selectedVariant.price.toFixed(2)}</span>
              ${product.originalPrice ? `<span class="original-price">₹${product.originalPrice.toFixed(2)}</span>` : ''}
            </div>
            <button class="btn btn-add-cart" data-id="${product.id}">
              <span>+ Add</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");
  setTimeout(initScrollAnimations, 50);
}

/* -------------------------------------------------------------
 * 2. CATEGORY PILLS & FILTERS
 * ------------------------------------------------------------- */
function initCategories() {
  const container = document.getElementById("category-pills");
  if (!container) return;

  // Check URL params for category
  const urlParams = new URLSearchParams(window.location.search);
  const catParam = urlParams.get("category");
  if (catParam && CATEGORIES.includes(catParam)) {
    currentCategory = catParam;
  }

  container.innerHTML = CATEGORIES.map(cat => `
    <button class="category-pill ${cat === currentCategory ? 'active' : ''}" data-category="${cat}">
      ${cat}
    </button>
  `).join("");

  container.querySelectorAll(".category-pill").forEach(pill => {
    pill.addEventListener("click", (e) => {
      container.querySelectorAll(".category-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      currentCategory = pill.dataset.category;
      renderProducts();
    });
  });
}

function resetFilters() {
  currentCategory = "All";
  currentSearch = "";
  currentPriceLimit = 300;
  currentSort = "featured";

  const searchInput = document.getElementById("search-input");
  if (searchInput) searchInput.value = "";

  const priceRange = document.getElementById("price-range");
  if (priceRange) {
    priceRange.value = 300;
    document.getElementById("price-val").textContent = "₹300";
  }

  const sortSelect = document.getElementById("sort-select");
  if (sortSelect) sortSelect.value = "featured";

  initCategories();
  renderProducts();
}

/* -------------------------------------------------------------
 * 3. CART DRAWER TOGGLES & EVENT LISTENERS
 * ------------------------------------------------------------- */
function openCartDrawer() {
  const cartDrawer = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  cartDrawer?.classList.add("open");
  backdrop?.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCartDrawer() {
  const cartDrawer = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  cartDrawer?.classList.remove("open");
  backdrop?.classList.remove("active");
}

let isEventListenersSetup = false;

function setupEventListeners() {
  if (isEventListenersSetup) return;
  isEventListenersSetup = true;

  // Mobile Hamburger Navigation Toggle
  const mobileMenuBtn = document.getElementById("mobile-menu-toggle");
  const navLinks = document.querySelector(".nav-links");
  mobileMenuBtn?.addEventListener("click", () => {
    mobileMenuBtn.classList.toggle("active");
    navLinks?.classList.toggle("active");
  });

  navLinks?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mobileMenuBtn?.classList.remove("active");
      navLinks?.classList.remove("active");
    });
  });

  // Live Search
  const searchInput = document.getElementById("search-input");
  searchInput?.addEventListener("input", (e) => {
    currentSearch = e.target.value;
    const grid = document.getElementById("featured-product-grid");
    if (grid) {
      window.location.href = `products.html`;
      return;
    }
    renderProducts();
  });

  // Price Slider
  const priceRange = document.getElementById("price-range");
  const priceVal = document.getElementById("price-val");
  priceRange?.addEventListener("input", (e) => {
    currentPriceLimit = parseFloat(e.target.value);
    if (priceVal) priceVal.textContent = `₹${currentPriceLimit}`;
    renderProducts();
  });

  // Sort Dropdown
  const sortSelect = document.getElementById("sort-select");
  sortSelect?.addEventListener("change", (e) => {
    currentSort = e.target.value;
    renderProducts();
  });

  // Universal Global Click Delegator (Guarantees every click on cards or triggers works)
  document.addEventListener("click", (e) => {
    const target = e.target;

    // Weight Pill Selection (Product Cards)
    const weightBtn = target.closest(".weight-pill[data-id]");
    if (weightBtn) {
      e.preventDefault();
      const id = weightBtn.dataset.id;
      const weight = weightBtn.dataset.weight;
      const price = parseFloat(weightBtn.dataset.price);
      if (id) {
        selectedWeight[id] = weight;
        const container = weightBtn.closest(".weight-variant-selector");
        if (container) {
          container.querySelectorAll(".weight-pill").forEach(pill => {
            pill.classList.toggle("active", pill.dataset.weight === weight);
          });
        }
        const cardPriceEl = document.getElementById(`card-price-${id}`);
        if (cardPriceEl && !isNaN(price)) {
          cardPriceEl.textContent = `₹${price.toFixed(2)}`;
          triggerPop(cardPriceEl, "price-updated");
        }
      }
      return;
    }

    // Add to Cart
    const addBtn = target.closest(".btn-add-cart");
    if (addBtn) {
      e.preventDefault();
      const id = addBtn.dataset.id;
      const product = PRODUCTS.find(p => p.id === id);
      if (product) {
        const variants = getProductWeightVariants(product);
        const selWeightName = selectedWeight[id] || variants[0].weight;
        const variant = variants.find(v => v.weight === selWeightName) || variants[0];
        auraCart.addItem(product, 1, variant.weight, variant.price);
        showToast(`Added "${product.name} (${variant.weight})" — ₹${variant.price.toFixed(2)} to cart!`, "success");
        openCartDrawer();
      }
      return;
    }

    // Quick View
    const qvBtn = target.closest(".btn-quickview");
    if (qvBtn) {
      e.preventDefault();
      const id = qvBtn.dataset.id;
      openQuickView(id);
      return;
    }

    // Wishlist Toggle
    const wishBtn = target.closest(".wishlist-btn");
    if (wishBtn) {
      e.preventDefault();
      const id = wishBtn.dataset.id;
      const isAdded = auraCart.toggleWishlist(id);
      renderProducts();
      updateWishlistBadge();
      const product = PRODUCTS.find(p => p.id === id);
      showToast(isAdded ? `Added "${product.name}" to wishlist.` : `Removed from wishlist.`, "info");
      return;
    }

    // Open Cart Drawer
    if (target.closest("#open-cart-btn")) {
      e.preventDefault();
      openCartDrawer();
      return;
    }

    // Close Cart Drawer
    if (target.closest("#close-cart-btn") || target.closest("#drawer-backdrop")) {
      closeCartDrawer();
      return;
    }

    // Open Wishlist Modal
    if (target.closest("#open-wishlist-btn")) {
      e.preventDefault();
      openWishlistModal();
      return;
    }
  });

  // Promo Code Handler inside Cart Drawer
  const promoForm = document.getElementById("cart-promo-form");
  promoForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("promo-input");
    if (!input || !input.value.trim()) return;

    const res = auraCart.applyPromo(input.value);
    if (res.success) {
      showToast(`Promo code applied! Saved ${res.discountPercent}%`, "success");
      input.value = "";
    } else {
      showToast(res.message, "warning");
    }
  });

  // Listen to Cart State Updates
  window.addEventListener("aura-cart-updated", updateCartUI);
}

/* -------------------------------------------------------------
 * 4. QUICK VIEW MODAL
 * ------------------------------------------------------------- */
function openQuickView(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const modal = document.getElementById("quickview-modal");
  const content = document.getElementById("quickview-content");
  if (!modal || !content) return;

  const variants = getProductWeightVariants(product);
  let selWeightName = selectedWeight[product.id] || variants[0].weight;
  let selectedVariant = variants.find(v => v.weight === selWeightName) || variants[0];
  let qty = 1;

  content.innerHTML = `
    <div class="qv-grid">
      <div class="qv-image-col">
        ${product.badge ? `<span class="product-badge ${product.badgeColor === 'red' ? 'badge-red' : 'badge-yellow'}">${product.badge}</span>` : ''}
        <img src="${product.image}" alt="${product.name}" class="qv-img">
      </div>
      <div class="qv-info-col">
        <span class="qv-category">${product.category}</span>
        <h2 class="qv-title">${product.name}</h2>
        <p class="qv-subtitle">${product.subtitle}</p>

        <div class="qv-rating-row">
          <div class="stars">★★★★★</div>
          <span class="rating-score">${product.rating}</span>
          <span class="review-link">(${product.reviewsCount} verified customer reviews)</span>
        </div>

        <div class="qv-price-row">
          <span class="qv-price" id="qv-main-price">₹${selectedVariant.price.toFixed(2)}</span>
          ${product.originalPrice ? `<span class="qv-orig-price">₹${product.originalPrice.toFixed(2)}</span>` : ''}
          <span class="stock-tag ${product.inStock ? 'in-stock' : 'out-stock'}">
            ${product.inStock ? `In Stock (${product.stockCount} left)` : 'Out of Stock'}
          </span>
        </div>

        <div class="qv-weight-selector" style="margin-bottom: 1.25rem;">
          <label style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; color: var(--text-muted); display: block; margin-bottom: 0.5rem;">Select Weight:</label>
          <div class="weight-variant-selector">
            ${variants.map(v => `<button class="variant-pill weight-pill qv-weight-pill ${v.weight === selectedVariant.weight ? 'active' : ''}" data-weight="${v.weight}" data-price="${v.price}">${v.weight}</button>`).join('')}
          </div>
        </div>

        <p class="qv-description">${product.description}</p>

        <div class="qv-accordion">
          <div class="acc-item">
            <strong>Key Ingredients:</strong> ${product.ingredients}
          </div>
          <div class="acc-item">
            <strong>Recommended Usage:</strong> ${product.dosage}
          </div>
        </div>

        <div class="qv-actions">
          <div class="quantity-picker">
            <button class="qty-btn" id="qv-minus">-</button>
            <span class="qty-num" id="qv-qty">1</span>
            <button class="qty-btn" id="qv-plus">+</button>
          </div>
          <button class="btn btn-primary btn-add-qv" id="qv-add-cart-btn">
            Add to Cart — ₹<span id="qv-total-price">${(selectedVariant.price * qty).toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  modal.classList.add("active");
  document.body.style.overflow = "hidden";

  const closeModal = () => {
    modal.classList.remove("active");
    document.body.style.overflow = "";
  };

  const closeBtn = document.getElementById("close-qv-modal");
  if (closeBtn) closeBtn.onclick = closeModal;
  modal.onclick = (e) => { if (e.target === modal) closeModal(); };

  const qvQty = document.getElementById("qv-qty");
  const qvPriceEl = document.getElementById("qv-total-price");
  const qvMainPriceEl = document.getElementById("qv-main-price");

  const updateQVPriceDisplay = () => {
    if (qvMainPriceEl) {
      qvMainPriceEl.textContent = `₹${selectedVariant.price.toFixed(2)}`;
      triggerPop(qvMainPriceEl, "price-updated");
    }
    if (qvPriceEl) qvPriceEl.textContent = (selectedVariant.price * qty).toFixed(2);
  };

  content.querySelectorAll(".qv-weight-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      const weightName = pill.dataset.weight;
      selectedVariant = variants.find(v => v.weight === weightName) || variants[0];
      selectedWeight[product.id] = selectedVariant.weight;
      content.querySelectorAll(".qv-weight-pill").forEach(p => p.classList.toggle("active", p.dataset.weight === selectedVariant.weight));
      updateQVPriceDisplay();
      renderProducts();
    });
  });

  document.getElementById("qv-minus")?.addEventListener("click", () => {
    if (qty > 1) {
      qty--;
      if (qvQty) qvQty.textContent = qty;
      updateQVPriceDisplay();
    }
  });

  document.getElementById("qv-plus")?.addEventListener("click", () => {
    qty++;
    if (qvQty) qvQty.textContent = qty;
    updateQVPriceDisplay();
  });

  document.getElementById("qv-add-cart-btn")?.addEventListener("click", () => {
    auraCart.addItem(product, qty, selectedVariant.weight, selectedVariant.price);
    showToast(`Added ${qty} × "${product.name} (${selectedVariant.weight})" to cart!`, "success");
    closeModal();
    openCartDrawer();
  });
}

/* -------------------------------------------------------------
 * 5. UPDATE CART DRAWER UI & BADGES
 * ------------------------------------------------------------- */
function updateCartUI() {
  const totals = auraCart.getTotals();

  // Header Cart Badge
  const cartBadge = document.getElementById("cart-badge-count");
  if (cartBadge) {
    cartBadge.textContent = totals.itemCount;
    cartBadge.style.display = totals.itemCount > 0 ? "inline-flex" : "none";
    if (lastCartBadgeCount !== null && totals.itemCount !== lastCartBadgeCount && totals.itemCount > 0) {
      triggerPop(cartBadge, "pop");
    }
    lastCartBadgeCount = totals.itemCount;
  }

  // Drawer Items Container
  const drawerItems = document.getElementById("drawer-cart-items");
  if (!drawerItems) return;

  if (auraCart.cart.length === 0) {
    drawerItems.innerHTML = `
      <div class="empty-cart-view">
        <div class="empty-cart-icon">🛒</div>
        <h4>Your Shopping Cart is Empty</h4>
        <p>Discover our range of handcrafted health mixes, idli podis, and traditional staples.</p>
      </div>
    `;
  } else {
    drawerItems.innerHTML = auraCart.cart.map(item => `
      <div class="cart-drawer-item" data-id="${item.id}">
        <img src="${item.image}" alt="${item.name}" class="cart-item-thumb">
        <div class="cart-item-info">
          <h4 class="cart-item-title">${item.name}</h4>
          ${item.weight ? `<span class="cart-item-weight" style="display:inline-block; background:var(--bg-subtle); padding:2px 8px; border-radius:12px; font-size:0.75rem; font-weight:600; color:var(--text-secondary); margin-bottom:4px;">${item.weight}</span>` : ''}
          <span class="cart-item-unit-price">₹${item.price.toFixed(2)}</span>
          <div class="cart-item-controls">
            <div class="mini-qty-picker">
              <button class="mini-qty-btn" onclick="auraCart.updateQuantity('${item.id}', ${item.quantity - 1}, '${item.weight || ''}')">-</button>
              <span class="mini-qty-val">${item.quantity}</span>
              <button class="mini-qty-btn" onclick="auraCart.updateQuantity('${item.id}', ${item.quantity + 1}, '${item.weight || ''}')">+</button>
            </div>
            <button class="cart-item-remove" onclick="auraCart.removeItem('${item.id}', '${item.weight || ''}')">Remove</button>
          </div>
        </div>
        <div class="cart-item-subtotal">
          ₹${(item.price * item.quantity).toFixed(2)}
        </div>
      </div>
    `).join("");
  }

  // Drawer Footer Pricing
  const subtotalEl = document.getElementById("drawer-subtotal");
  const discountEl = document.getElementById("drawer-discount");
  const shippingEl = document.getElementById("drawer-shipping");
  const totalEl = document.getElementById("drawer-total");
  const promoNotice = document.getElementById("applied-promo-tag");

  if (subtotalEl) subtotalEl.textContent = `₹${totals.subtotal.toFixed(2)}`;
  if (discountEl) discountEl.textContent = totals.discountAmount > 0 ? `-₹${totals.discountAmount.toFixed(2)}` : "₹0.00";
  if (shippingEl) shippingEl.textContent = totals.shipping === 0 ? "FREE" : `₹${totals.shipping.toFixed(2)}`;
  if (totalEl) totalEl.textContent = `₹${totals.total.toFixed(2)}`;

  if (promoNotice) {
    if (totals.promoCode) {
      promoNotice.style.display = "flex";
      promoNotice.innerHTML = `
        <span>Code <strong>${totals.promoCode}</strong> active</span>
        <button onclick="auraCart.removePromo()" class="btn-remove-promo">&times;</button>
      `;
    } else {
      promoNotice.style.display = "none";
    }
  }
}

function updateWishlistBadge() {
  const badge = document.getElementById("wishlist-badge-count");
  if (!badge) return;
  const count = auraCart.wishlist.length;
  badge.textContent = count;
  badge.style.display = count > 0 ? "inline-flex" : "none";
  if (lastWishlistBadgeCount !== null && count !== lastWishlistBadgeCount && count > 0) {
    triggerPop(badge, "pop");
  }
  lastWishlistBadgeCount = count;
}

function openWishlistModal() {
  const wishlistProducts = PRODUCTS.filter(p => auraCart.isWishlisted(p.id));
  const modal = document.getElementById("wishlist-modal");
  const container = document.getElementById("wishlist-items-container");
  if (!modal || !container) return;

  if (wishlistProducts.length === 0) {
    container.innerHTML = `
      <div class="empty-cart-view">
        <div class="empty-cart-icon">❤️</div>
        <h4>Your Wishlist is Empty</h4>
        <p>Click the heart icon on any product to save it to your personal favorites.</p>
      </div>
    `;
  } else {
    container.innerHTML = wishlistProducts.map(product => `
      <div class="wishlist-row">
        <img src="${product.image}" alt="${product.name}">
        <div class="wishlist-details">
          <h4>${product.name}</h4>
          <span class="wishlist-price">₹${product.price.toFixed(2)}</span>
        </div>
        <button class="btn btn-primary btn-sm" onclick="auraCart.addItem(PRODUCTS.find(p => p.id === '${product.id}'), 1); showToast('Added to cart!', 'success'); openCartDrawer();">Add to Cart</button>
        <button class="wishlist-remove" onclick="auraCart.toggleWishlist('${product.id}'); updateWishlistBadge(); openWishlistModal(); renderProducts();">&times;</button>
      </div>
    `).join("");
  }

  modal.classList.add("active");
  document.body.style.overflow = "hidden";

  const closeWishlistBtn = document.getElementById("close-wishlist-modal");
  if (closeWishlistBtn) {
    closeWishlistBtn.onclick = () => {
      modal.classList.remove("active");
      document.body.style.overflow = "";
    };
  }

  modal.onclick = (e) => {
    if (e.target === modal) {
      modal.classList.remove("active");
      document.body.style.overflow = "";
    }
  };
}

/* -------------------------------------------------------------
 * 6. TOAST NOTIFICATION SYSTEM
 * ------------------------------------------------------------- */
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const iconMap = {
    success: "✓",
    warning: "⚠️",
    info: "ℹ️"
  };

  toast.innerHTML = `
    <span class="toast-icon">${iconMap[type] || "✨"}</span>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("show");
  }, 10);

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3200);
}

// Global exports on window
window.openCartDrawer = openCartDrawer;
window.closeCartDrawer = closeCartDrawer;
window.openQuickView = openQuickView;
window.openWishlistModal = openWishlistModal;
window.showToast = showToast;
window.renderProducts = renderProducts;
window.resetFilters = resetFilters;
