/**
 * AURA Herbal & Wellness - Cart & Wishlist State Manager
 */

class CartManager {
  constructor() {
    this.cartKey = "aura_cart_v1";
    this.wishlistKey = "aura_wishlist_v1";
    this.cart = this.loadCart();
    this.wishlist = this.loadWishlist();
    this.appliedDiscount = 0;
    this.appliedPromoCode = "";
  }

  loadCart() {
    try {
      const data = localStorage.getItem(this.cartKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error("Failed to load cart", e);
      return [];
    }
  }

  saveCart() {
    try {
      localStorage.setItem(this.cartKey, JSON.stringify(this.cart));
    } catch (e) {
      console.error("Failed to save cart", e);
    }
    this.notify();
  }

  loadWishlist() {
    try {
      const data = localStorage.getItem(this.wishlistKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  saveWishlist() {
    try {
      localStorage.setItem(this.wishlistKey, JSON.stringify(this.wishlist));
    } catch (e) {
      console.error("Failed to save wishlist", e);
    }
  }

  addItem(product, quantity = 1, weight = null, price = null) {
    const firstW = product.weights && product.weights[0];
    const defaultWeightName = (typeof firstW === "object" ? firstW.weight : firstW) || product.size || "";
    const defaultWeightPrice = (typeof firstW === "object" ? firstW.price : product.price);

    const itemWeight = weight || defaultWeightName;
    const itemPrice = (price !== null && price !== undefined) ? price : defaultWeightPrice;

    const existingIndex = this.cart.findIndex(item => item.id === product.id && item.weight === itemWeight);
    if (existingIndex > -1) {
      this.cart[existingIndex].quantity += quantity;
      this.cart[existingIndex].price = itemPrice;
    } else {
      this.cart.push({
        id: product.id,
        weight: itemWeight,
        name: product.name,
        subtitle: product.subtitle,
        price: itemPrice,
        originalPrice: product.originalPrice,
        image: product.image,
        category: product.category,
        quantity: quantity
      });
    }
    this.saveCart();
  }

  updateQuantity(productId, quantity, weight = null) {
    if (quantity <= 0) {
      this.removeItem(productId, weight);
      return;
    }
    const item = this.cart.find(i => i.id === productId && (!weight || i.weight === weight));
    if (item) {
      item.quantity = quantity;
      this.saveCart();
    }
  }

  removeItem(productId, weight = null) {
    this.cart = this.cart.filter(item => !(item.id === productId && (!weight || item.weight === weight)));
    this.saveCart();
  }

  clearCart() {
    this.cart = [];
    this.appliedDiscount = 0;
    this.appliedPromoCode = "";
    this.saveCart();
  }

  applyPromo(code) {
    const cleanCode = code.trim().toUpperCase();
    if (typeof PROMO_CODES !== "undefined" && PROMO_CODES[cleanCode]) {
      this.appliedDiscount = PROMO_CODES[cleanCode];
      this.appliedPromoCode = cleanCode;
      this.notify();
      return { success: true, discountPercent: Math.round(this.appliedDiscount * 100) };
    }
    return { success: false, message: "No active discount coupons available at this time." };
  }

  removePromo() {
    this.appliedDiscount = 0;
    this.appliedPromoCode = "";
    this.notify();
  }

  toggleWishlist(productId) {
    const index = this.wishlist.indexOf(productId);
    let added = false;
    if (index > -1) {
      this.wishlist.splice(index, 1);
    } else {
      this.wishlist.push(productId);
      added = true;
    }
    this.saveWishlist();
    return added;
  }

  isWishlisted(productId) {
    return this.wishlist.includes(productId);
  }

  getTotals() {
    const itemCount = this.cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discountAmount = subtotal * this.appliedDiscount;
    const shipping = subtotal > 499 || subtotal === 0 ? 0 : 49.00;
    const total = Math.max(0, subtotal - discountAmount + shipping);

    return {
      itemCount,
      subtotal,
      discountAmount,
      shipping,
      total,
      promoCode: this.appliedPromoCode
    };
  }

  notify() {
    window.dispatchEvent(new CustomEvent("aura-cart-updated", { detail: this.getTotals() }));
  }
}

const auraCart = new CartManager();
window.auraCart = auraCart;
