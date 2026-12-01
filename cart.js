const shopWhatsApp = '918317631827';
const cartStorageKey = 'shaik-nabi-tilers-cart';
const cartDialog = document.querySelector('#cart');
const cartItems = document.querySelector('#cart-items');
const cartCount = document.querySelector('#cart-count');
const checkoutForm = document.querySelector('#checkout');
const checkoutFeedback = document.querySelector('#checkout-feedback');
const whatsappFallback = document.querySelector('#whatsapp-fallback');
let cart = [];

try {
  const previous = JSON.parse(localStorage.getItem(cartStorageKey) || '[]');
  if (Array.isArray(previous)) {
    cart = previous.filter(item => item && item.category !== 'stitching'
      && Object.hasOwn(collectionData, item.category)
      && Object.hasOwn(collectionData[item.category].styles, item.style)
      && typeof item.notes === 'string' && item.notes.length <= 500
      && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99);
  }
} catch {}

function updateCart({ rerender = true } = {}) {
  try {
    localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  } catch {}
  checkoutFeedback.textContent = '';
  whatsappFallback.hidden = true;
  updateCartCount();
  if (rerender) renderCart();
}

function addCartItem(item) {
  const existing = cart.find(row => row.category === item.category && row.style === item.style && row.notes === item.notes);
  if (existing?.quantity >= 99) return false;
  if (existing) existing.quantity += 1;
  else cart.push({ ...item, quantity: 1 });
  updateCart();
  return true;
}

function updateCartCount() {
  cartCount.textContent = cart.reduce((total, item) => total + item.quantity, 0);
}

function renderCart() {
  document.querySelector('#cart-empty').hidden = cart.length > 0;
  checkoutForm.hidden = cart.length === 0;
  cartItems.replaceChildren(...cart.map((item, index) => {
    const row = document.createElement('li');
    const details = document.createElement('div');
    const name = document.createElement('strong');
    const description = document.createElement('p');
    name.textContent = item.style;
    description.textContent = [productPrice(item.category, item.style), item.notes].filter(Boolean).join(' · ');
    details.append(name, description);

    const actions = document.createElement('div');
    actions.className = 'cart-item-actions';
    const quantity = document.createElement('input');
    const quantityLabel = document.createElement('label');
    quantity.id = 'cart-quantity-' + index;
    quantityLabel.htmlFor = quantity.id;
    quantityLabel.textContent = 'Qty';
    quantity.type = 'number';
    quantity.min = '1';
    quantity.max = '99';
    quantity.value = item.quantity;
    quantity.setAttribute('aria-label', 'Quantity for ' + item.style);
    quantity.addEventListener('change', () => {
      const input = quantity.valueAsNumber;
      if (Number.isInteger(input) && input >= 1 && input <= 99) {
        item.quantity = input;
        updateCart({ rerender: false });
      } else {
        quantity.value = item.quantity;
      }
    });

    const remove = document.createElement('button');
    remove.className = 'text-button';
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + item.style + ' from cart');
    remove.addEventListener('click', () => {
      cart.splice(index, 1);
      updateCart();
      const next = cartItems.querySelectorAll('button');
      (next[index] || next[index - 1] || cartDialog.querySelector('.close')).focus();
    });

    actions.append(quantityLabel, quantity, remove);
    row.append(details, actions);
    return row;
  }));
}

document.querySelector('#open-cart').addEventListener('click', () => {
  checkoutFeedback.textContent = '';
  whatsappFallback.hidden = true;
  cartDialog.showModal();
});

function createOrderMessage(items, fulfilment, notes) {
  return [
    'Hello Shaik Nabi Tilers, I would like to order:',
    ...items.map(item => '• ' + item.style + ' × ' + item.quantity + (item.notes ? '\n  Preference: ' + item.notes : '')),
    'Delivery or pickup: ' + fulfilment,
    notes && 'Order notes: ' + notes,
    'Please confirm availability, prices and any delivery charges.'
  ].filter(Boolean).join('\n');
}

checkoutForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!cart.length) return;
  const message = createOrderMessage(cart, document.querySelector('#fulfilment').value, document.querySelector('#order-note').value.trim());
  const url = 'https://wa.me/' + shopWhatsApp + '?text=' + encodeURIComponent(message);
  whatsappFallback.href = url;
  whatsappFallback.hidden = false;
  checkoutFeedback.textContent = 'Review and send your request in WhatsApp to contact the shop.';
  window.open(url, '_blank', 'noopener,noreferrer');
});

updateCartCount();
renderCart();
