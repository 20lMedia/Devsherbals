/**
 * Dev's Herbals - Checkout Wizard Controller (Indian Rupees ₹)
 */

function initCheckout() {
  const checkoutModal = document.getElementById("checkout-modal");
  const checkoutBtn = document.getElementById("cart-checkout-btn");
  const closeCheckoutBtn = document.getElementById("close-checkout-modal");
  const checkoutForm = document.getElementById("checkout-form");
  const stepIndicators = document.querySelectorAll(".step-indicator");
  const stepPanes = document.querySelectorAll(".checkout-step");

  if (!checkoutModal || !checkoutBtn) return;

  let currentStep = 1;

  function openStep(stepNumber) {
    currentStep = stepNumber;
    stepIndicators.forEach(ind => {
      const stepVal = parseInt(ind.dataset.step);
      ind.classList.toggle("active", stepVal === currentStep);
      ind.classList.toggle("completed", stepVal < currentStep);
    });

    stepPanes.forEach(pane => {
      pane.classList.toggle("active", parseInt(pane.dataset.step) === currentStep);
    });
  }

  function closeCheckoutModal() {
    checkoutModal.classList.remove("active");
    document.body.style.overflow = "";
  }

  function populateOrderSummary() {
    const summaryContainer = document.getElementById("checkout-summary-items");
    if (!summaryContainer) return;

    const totals = auraCart.getTotals();
    const items = auraCart.cart;

    summaryContainer.innerHTML = items.map(item => `
      <div class="checkout-summary-row">
        <div class="item-thumb-title">
          <img src="${item.image}" alt="${item.name}">
          <div>
            <h5 class="summary-item-title">${item.name} ${item.weight ? `<span style="font-size:0.75rem; color:var(--text-muted);">(${item.weight})</span>` : ''}</h5>
            <span class="summary-item-qty">Qty: ${item.quantity}</span>
          </div>
        </div>
        <span class="summary-item-price">₹${(item.price * item.quantity).toFixed(2)}</span>
      </div>
    `).join("");

    const subtotalEl = document.getElementById("checkout-subtotal");
    const discountEl = document.getElementById("checkout-discount");
    const shippingEl = document.getElementById("checkout-shipping");
    const totalEl = document.getElementById("checkout-total");

    if (subtotalEl) subtotalEl.textContent = `₹${totals.subtotal.toFixed(2)}`;
    if (discountEl) discountEl.textContent = totals.discountAmount > 0 ? `-₹${totals.discountAmount.toFixed(2)}` : "₹0.00";
    if (shippingEl) shippingEl.textContent = totals.shipping === 0 ? "FREE" : `₹${totals.shipping.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `₹${totals.total.toFixed(2)}`;
  }

  checkoutBtn.addEventListener("click", () => {
    const totals = auraCart.getTotals();
    if (totals.itemCount === 0) {
      showToast("Your shopping cart is empty!", "warning");
      return;
    }
    // Close cart drawer if open
    document.getElementById("cart-drawer")?.classList.remove("open");
    document.getElementById("drawer-backdrop")?.classList.remove("active");

    populateOrderSummary();
    openStep(1);
    checkoutModal.classList.add("active");
    document.body.style.overflow = "hidden";
  });

  closeCheckoutBtn?.addEventListener("click", () => {
    closeCheckoutModal();
  });

  checkoutModal.addEventListener("click", (e) => {
    if (e.target === checkoutModal) {
      closeCheckoutModal();
    }
  });

  let lastWhatsAppUrl = "";

  // Step 1 -> Step 2
  document.getElementById("to-step-2")?.addEventListener("click", (e) => {
    e.preventDefault();
    const fname = document.getElementById("cust-fname")?.value?.trim();
    const phone = document.getElementById("cust-phone")?.value?.trim();
    const address = document.getElementById("cust-address")?.value?.trim();

    if (!fname || !phone || !address) {
      showToast("Please fill in your name, phone number, and address.", "warning");
      return;
    }
    openStep(2);
  });

  // Step 2 -> Step 1
  document.getElementById("back-to-step-1")?.addEventListener("click", (e) => {
    e.preventDefault();
    openStep(1);
  });

  // Submit Order / Place Order via WhatsApp
  checkoutForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fname = document.getElementById("cust-fname")?.value?.trim() || "Valued Customer";
    const phone = document.getElementById("cust-phone")?.value?.trim() || "";
    const address = document.getElementById("cust-address")?.value?.trim() || "";
    const city = document.getElementById("cust-city")?.value?.trim() || "";
    const zip = document.getElementById("cust-zip")?.value?.trim() || "";
    const payMethod = document.querySelector('input[name="pay-method"]:checked')?.value || "Online Payment (Prepaid UPI / GPay)";

    const totals = auraCart.getTotals();
    const items = auraCart.cart;
    if (items.length === 0) {
      showToast("Your cart is empty!", "warning");
      return;
    }

    const orderId = "DEV-" + Math.floor(100000 + Math.random() * 900000);
    const orderIdEl = document.getElementById("confirmed-order-id");
    if (orderIdEl) orderIdEl.textContent = orderId;

    let msg = `🌿 *NEW ORDER FROM DEV'S HERBALS* 🌿\n`;
    msg += `*Order ID:* ${orderId}\n\n`;
    msg += `*Customer Details:*\n`;
    msg += `• *Name:* ${fname}\n`;
    msg += `• *Phone:* ${phone}\n`;
    msg += `• *Address:* ${address}${city ? ', ' + city : ''}${zip ? ' - ' + zip : ''}\n`;
    msg += `• *Payment:* ${payMethod}\n\n`;

    msg += `*Ordered Items:*\n`;
    items.forEach((item, idx) => {
      const weightStr = item.weight ? ` (${item.weight})` : '';
      msg += `${idx + 1}. *${item.name}${weightStr}* x ${item.quantity} — ₹${(item.price * item.quantity).toFixed(2)}\n`;
    });

    msg += `\n*Order Summary:*\n`;
    msg += `• *Subtotal:* ₹${totals.subtotal.toFixed(2)}\n`;
    msg += `• *Shipping:* ${totals.shipping === 0 ? "FREE" : "₹" + totals.shipping.toFixed(2)}\n`;
    msg += `• *Total Amount:* ₹${totals.total.toFixed(2)}\n\n`;
    msg += `Please confirm my order. Thank you!`;

    const encodedMsg = encodeURIComponent(msg);
    lastWhatsAppUrl = `https://wa.me/916379424232?text=${encodedMsg}`;

    // Open WhatsApp in new tab
    window.open(lastWhatsAppUrl, "_blank");

    auraCart.clearCart();
    openStep(3);
    showToast("Order prepared! Opening WhatsApp...", "success");
  });

  // Re-open WhatsApp if clicked from Confirmation step
  document.getElementById("open-wa-again-btn")?.addEventListener("click", () => {
    if (lastWhatsAppUrl) {
      window.open(lastWhatsAppUrl, "_blank");
    } else {
      window.open("https://wa.me/916379424232", "_blank");
    }
  });

  document.getElementById("finish-checkout")?.addEventListener("click", () => {
    closeCheckoutModal();
  });
}

// Execution trigger OUTSIDE initCheckout function block
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCheckout);
} else {
  initCheckout();
}

window.initCheckout = initCheckout;
