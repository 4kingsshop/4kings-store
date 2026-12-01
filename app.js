
/* =========================================
   4KINGS — APP.JS
   Tienda online / Carrito / Pedidos / Admin
========================================= */


/* =========================================
   1. CONEXIÓN SUPABASE
========================================= */

const supabaseConfig = window.SUPABASE_CONFIG;

const supabaseClient =
  window.supabase &&
  supabaseConfig?.url &&
  supabaseConfig?.anonKey
    ? window.supabase.createClient(
        supabaseConfig.url,
        supabaseConfig.anonKey
      )
    : null;


/* =========================================
   2. FUNCIONES GENERALES
========================================= */

const $ = selector => document.querySelector(selector);

const money = value =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
  }).format(value);

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}


/* =========================================
   3. PRODUCTOS
========================================= */

const products = {
  hoodie: {
    id: "hoodie",
    name: "Hunger for Glory Hoodie",
    color: "GRIS",
    type: "sudadera",
    image: "assets/assets/hunger-for-glory-hoodie.png"
  },

  "cadillac-11": {
    id: "cadillac-11",
    name: "Cadillac 11",
    color: "BLANCA",
    type: "playera",
    image: "F1/Playerablanca-Cadillac11f1.png"
  },

  "cadillac-team": {
    id: "cadillac-team",
    name: "Cadillac Team",
    color: "BLANCA",
    type: "playera",
    image: "F1/Playerablanca-CadillacTeamf1.png"
  },

  "max-3": {
    id: "max-3",
    name: "Max 3",
    color: "BLANCA",
    type: "playera",
    image: "F1/Playerablanca-Max3f1.png"
  },

  "simply-lovely": {
    id: "simply-lovely",
    name: "Simply Lovely",
    color: "BLANCA",
    type: "playera",
    image: "F1/Playerablanca-SimplyLovelyf1.png"
  },

  "checo-cadillac": {
    id: "checo-cadillac",
    name: "Checo Cadillac",
    color: "NEGRA",
    type: "playera",
    image: "F1/Playeranegra-ChecoCadillacf1.png"
  },

  ferrari: {
    id: "ferrari",
    name: "Ferrari",
    color: "NEGRA",
    type: "playera",
    image: "F1/Playeranegra-Ferrarif1.png"
  },

  "leclerc-ferrari": {
    id: "leclerc-ferrari",
    name: "Leclerc Ferrari",
    color: "NEGRA",
    type: "playera",
    image: "F1/Playeranegra-LeclercFerrari-f1.png"
  },

  mclaren: {
    id: "mclaren",
    name: "McLaren",
    color: "NEGRA",
    type: "playera",
    image: "F1/Playeranegra-Mclarenf1.png"
  },

  mercedes: {
    id: "mercedes",
    name: "Mercedes",
    color: "NEGRA",
    type: "playera",
    image: "F1/Playeranegra-Mercedesf1.png"
  },

  "red-bull-racing": {
    id: "red-bull-racing",
    name: "Red Bull Racing",
    color: "NEGRA",
    type: "playera",
    image: "F1/Playeranegra-RedBullRacingf1.png"
  }
};


/* =========================================
   4. PRECIOS Y ENTREGA
========================================= */

function getPrice(product, size, deliveryType) {
  if (product.type === "sudadera") {
    return deliveryType === "local" ? 300 : 320;
  }

  if (size === "XL" || size === "XXL") {
    return 220;
  }

  return deliveryType === "local" ? 190 : 199;
}

function getDelivery(city) {
  const normalized = String(city || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (
    normalized === "moroleon" ||
    normalized === "uriangato"
  ) {
    return {
      type: "local",
      cost: 15,
      label: "Entrega local"
    };
  }

  return {
    type: "outside",
    cost: null,
    label: "Envío por cotizar"
  };
}


/* =========================================
   5. ESTADO DE LA TIENDA
========================================= */

let cart = [];
let selectedProduct = null;
let selectedSize = "M";

let currentDelivery = {
  type: "outside",
  cost: null
};

let demoMode = false;
let currentOrders = [];

const cartDrawer = $("#cartDrawer");
const backdrop = $("#backdrop");
const modalBackdrop = $("#modalBackdrop");
const cartItems = $("#cartItems");
const cartCount = $("#cartCount");
const cartTotal = $("#cartTotal");
const orderSummary = $("#orderSummary");
const orderForm = $("#orderForm");
const formMessage = $("#formMessage");


/* =========================================
   6. SELECTOR DE TALLAS
========================================= */

function openProductSelector(productId) {
  const product = products[productId];

  if (!product) return;

  selectedProduct = product;
  selectedSize = "M";

  const existing = document.querySelector(".size-modal");

  if (existing) existing.remove();

  const availableSizes =
    product.type === "sudadera"
      ? ["CH", "M", "G"]
      : ["CH", "M", "G", "XL", "XXL"];

  const sizeModal = document.createElement("div");

  sizeModal.className = "modal-backdrop active size-modal";

  sizeModal.innerHTML = `
    <section class="order-modal size-selector">

      <div class="modal-head">
        <div>
          <p class="eyebrow">4KINGS / SELECT PRODUCT</p>
          <h2>ELIGE TU <em>TALLA.</em></h2>
        </div>

        <button
          class="close-button size-close"
          aria-label="Cerrar"
          type="button"
        >×</button>
      </div>

      <div class="size-product">
        <img src="${product.image}" alt="${escapeHTML(product.name)}">

        <div>
          <h3>${escapeHTML(product.name)}</h3>
          <p>${product.color}</p>
        </div>
      </div>

      <p class="size-label">SELECCIONA UNA TALLA</p>

      <div class="size-options">
        ${availableSizes.map(size => `
          <button
            type="button"
            class="size-option ${size === "M" ? "selected" : ""}"
            data-size="${size}"
          >
            ${size}
          </button>
        `).join("")}
      </div>

      <div class="size-price" id="sizePrice">
        ${money(getPrice(product, "M", "local"))}
        <small>Precio local</small>
      </div>

      <button
        type="button"
        class="button button-red full size-add"
      >
        AÑADIR A LA BOLSA <span>↗</span>
      </button>

    </section>
  `;

  document.body.appendChild(sizeModal);
  document.body.classList.add("no-scroll");

  function updatePrice() {
    const priceElement = sizeModal.querySelector("#sizePrice");

    priceElement.innerHTML = `
      ${money(getPrice(product, selectedSize, "local"))}
      <small>Precio local · ${selectedSize}</small>
    `;
  }

  sizeModal.querySelectorAll(".size-option").forEach(button => {
    button.addEventListener("click", () => {
      selectedSize = button.dataset.size;

      sizeModal.querySelectorAll(".size-option").forEach(option => {
        option.classList.remove("selected");
      });

      button.classList.add("selected");
      updatePrice();
    });
  });

  function closeSelector() {
    sizeModal.remove();

    if (!modalBackdrop?.classList.contains("active")) {
      document.body.classList.remove("no-scroll");
    }
  }

  sizeModal.querySelector(".size-close")
    .addEventListener("click", closeSelector);

  sizeModal.addEventListener("click", event => {
    if (event.target === sizeModal) {
      closeSelector();
    }
  });

  sizeModal.querySelector(".size-add")
    .addEventListener("click", () => {
      addProduct(product.id, selectedSize);
      closeSelector();
      showCart();
    });
}


/* =========================================
   7. CARRITO
========================================= */

function addProduct(productId, size = "M") {
  const product = products[productId];

  if (!product) return;

  const existing = cart.find(item =>
    item.id === productId && item.size === size
  );

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      color: product.color,
      type: product.type,
      size,
      quantity: 1
    });
  }

  renderCart();
}

function removeProduct(productId, size) {
  cart = cart.filter(item =>
    !(item.id === productId && item.size === size)
  );

  renderCart();
}

function changeQuantity(productId, size, amount) {
  const item = cart.find(item =>
    item.id === productId && item.size === size
  );

  if (!item) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    removeProduct(productId, size);
  } else {
    renderCart();
  }
}

function getCartSubtotal(deliveryType) {
  return cart.reduce((total, item) => {
    return total +
      getPrice(item, item.size, deliveryType) * item.quantity;
  }, 0);
}

function renderCart() {
  const totalQuantity = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  cartCount.textContent = totalQuantity;

  if (!cart.length) {
    cartItems.innerHTML = `
      <p class="empty-cart">Tu bolsa está vacía.</p>
    `;

    cartTotal.textContent = money(0);
    return;
  }

  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">

      <div class="cart-item-top">
        <div>
          <h4>${escapeHTML(item.name)}</h4>
          <p>${item.color} / TALLA ${item.size}</p>
        </div>

        <span class="cart-item-price">
          ${money(
            getPrice(item, item.size, "local") * item.quantity
          )}
        </span>
      </div>

      <div class="cart-item-actions">

        <button
          type="button"
          data-action="decrease"
          data-id="${item.id}"
          data-size="${item.size}"
        >−</button>

        <span>${item.quantity}</span>

        <button
          type="button"
          data-action="increase"
          data-id="${item.id}"
          data-size="${item.size}"
        >+</button>

        <button
          type="button"
          data-action="remove"
          data-id="${item.id}"
          data-size="${item.size}"
        >ELIMINAR</button>

      </div>

    </div>
  `).join("");

  cartTotal.textContent = money(getCartSubtotal("local"));
}

cartItems.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const { action, id, size } = button.dataset;

  if (action === "increase") {
    changeQuantity(id, size, 1);
  }

  if (action === "decrease") {
    changeQuantity(id, size, -1);
  }

  if (action === "remove") {
    removeProduct(id, size);
  }
});

function showCart() {
  cartDrawer.classList.add("active");
  backdrop.classList.add("active");
  document.body.classList.add("no-scroll");
}

function hideCart() {
  cartDrawer.classList.remove("active");
  backdrop.classList.remove("active");

  if (!modalBackdrop.classList.contains("active")) {
    document.body.classList.remove("no-scroll");
  }
}


/* =========================================
   8. FORMULARIO DE PEDIDO
========================================= */

function updateDeliveryHint() {
  const cityInput = $("#customerCity");
  const hint = $("#deliveryHint");

  if (!cityInput || !hint) return;

  const city = cityInput.value;

  if (!city.trim()) {
    hint.textContent =
      "Indica tu ciudad para calcular la entrega. " +
      "Moroleón y Uriangato: $15 MXN. " +
      "Otras ubicaciones: costo de envío pendiente de cotizar.";

    return;
  }

  currentDelivery = getDelivery(city);

  if (currentDelivery.type === "local") {
    hint.textContent =
      "Entrega local: se agregarán $15 MXN al subtotal de tu pedido.";
  } else {
    hint.textContent =
      "Envío foráneo: el costo de envío queda pendiente de cotizar.";
  }

  updateOrderSummary();
}

function getFinalOrderTotal() {
  const subtotal = getCartSubtotal(currentDelivery.type);

  return currentDelivery.type === "local"
    ? subtotal + 15
    : subtotal;
}

function summaryText() {
  if (!cart.length) return "Tu bolsa está vacía.";

  const subtotal = getCartSubtotal(currentDelivery.type);

  const items = cart.map(item => {
    const price = getPrice(
      item,
      item.size,
      currentDelivery.type
    );

    return `
      <div>
        ${item.quantity} × ${escapeHTML(item.name)}
        (${item.color}, ${item.size}) —
        ${money(price * item.quantity)}
      </div>
    `;
  }).join("");

  const delivery = currentDelivery.type === "local"
    ? `<div>Entrega local: ${money(15)}</div>`
    : `<div>Envío: pendiente de cotizar</div>`;

  const total = currentDelivery.type === "local"
    ? `<strong>Total: ${money(subtotal + 15)}</strong>`
    : `<strong>Subtotal: ${money(subtotal)} + costo de envío</strong>`;

  return `
    ${items}
    <hr>
    <div>Subtotal: ${money(subtotal)}</div>
    ${delivery}
    ${total}
  `;
}

function updateOrderSummary() {
  if (orderSummary) {
    orderSummary.innerHTML = summaryText();
  }
}

function openOrder() {
  if (!cart.length) {
    alert("Primero agrega al menos una prenda a tu bolsa.");
    return;
  }

  hideCart();

  modalBackdrop.classList.add("active");
  document.body.classList.add("no-scroll");

  updateDeliveryHint();
  updateOrderSummary();
}

function closeOrder() {
  modalBackdrop.classList.remove("active");
  document.body.classList.remove("no-scroll");
}


/* =========================================
   9. GUARDAR PEDIDO
========================================= */

async function submitOrder(event) {
  event.preventDefault();

  if (!cart.length) {
    formMessage.textContent = "Tu bolsa está vacía.";
    return;
  }

  const formData = new FormData(orderForm);

  const customer = {
    name: String(formData.get("name") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    city: String(formData.get("city") || "").trim(),
    state: String(formData.get("state") || "").trim(),
    address: String(formData.get("address") || "").trim(),
    notes: String(formData.get("notes") || "").trim()
  };

  currentDelivery = getDelivery(customer.city);

  const subtotal = getCartSubtotal(currentDelivery.type);

  const deliveryCost =
    currentDelivery.type === "local" ? 15 : null;

  const total =
    deliveryCost === null
      ? subtotal
      : subtotal + deliveryCost;

  const orderItems = cart.map(item => ({
    product: item.name,
    color: item.color,
    size: item.size,
    quantity: item.quantity,
    unit_price: getPrice(
      item,
      item.size,
      currentDelivery.type
    )
  }));

  const order = {
    customer_name: customer.name,
    phone: customer.phone,
    email: customer.email || null,
    city: customer.city,
    state: customer.state,
    address: customer.address,

    notes: [
      customer.notes,
      `Tipo de entrega: ${currentDelivery.label}`,
      deliveryCost === null
        ? "Costo de envío pendiente de cotizar."
        : `Costo de entrega: ${money(deliveryCost)}`
    ].filter(Boolean).join(" | "),

    items: orderItems,
    total,
    status: "Pendiente"
  };

  const submitButton = $("#submitOrder");

  submitButton.disabled = true;
  submitButton.textContent = "ENVIANDO PEDIDO...";

  formMessage.textContent = "";

  try {
    if (supabaseClient && !demoMode) {
      const { error } = await supabaseClient
        .from("orders")
        .insert([order]);

      if (error) throw error;

    } else {
      const localOrders = JSON.parse(
        localStorage.getItem("4kings_orders") || "[]"
      );

      localOrders.push({
        ...order,
        id: Date.now(),
        created_at: new Date().toISOString()
      });

      localStorage.setItem(
        "4kings_orders",
        JSON.stringify(localOrders)
      );
    }

    formMessage.textContent =
      "¡Tu pedido fue registrado! El equipo de 4KINGS se pondrá en contacto contigo para confirmar los detalles.";

    cart = [];

    renderCart();
    orderForm.reset();
    updateDeliveryHint();
    updateOrderSummary();

  } catch (error) {
    console.error("Error al guardar pedido:", error);

    formMessage.textContent =
      "No se pudo registrar el pedido. Revisa tu conexión o inténtalo nuevamente.";

  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'ENVIAR PEDIDO <span>↗</span>';
  }
}


/* =========================================
   10. PANEL DE ADMINISTRACIÓN
========================================= */

function openAdmin() {
  $("#adminScreen").hidden = false;
  document.body.classList.add("no-scroll");
}

function closeAdmin() {
  $("#adminScreen").hidden = true;
  document.body.classList.remove("no-scroll");
}

function showAdminDashboard() {
  $("#adminLogin").hidden = true;
  $("#adminDashboard").hidden = false;
}

function showAdminLogin() {
  $("#adminLogin").hidden = false;
  $("#adminDashboard").hidden = true;
}


/* =========================================
   11. CARGAR PEDIDOS
========================================= */

async function loadOrders() {
  const table = $("#ordersTable");
  const count = $("#orderCount");

  table.innerHTML = `
    <tr>
      <td colspan="5">Cargando pedidos...</td>
    </tr>
  `;

  try {
    let orders = [];

    if (demoMode) {
      orders = JSON.parse(
        localStorage.getItem("4kings_orders") || "[]"
      );

    } else if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      orders = data || [];

    } else {
      throw new Error("Supabase no está configurado.");
    }

    currentOrders = orders;

    count.textContent = `${orders.length} PEDIDOS`;

    if (!orders.length) {
      table.innerHTML = `
        <tr>
          <td colspan="5">Aún no hay pedidos.</td>
        </tr>
      `;

      return;
    }

    table.innerHTML = orders.map(order => {
      const date = order.created_at
        ? new Date(order.created_at).toLocaleDateString("es-MX")
        : "Sin fecha";

      const productsText = Array.isArray(order.items)
        ? order.items.map(item =>
            `${item.quantity} × ${escapeHTML(item.product)} (${escapeHTML(item.size)})`
          ).join("<br>")
        : "Sin información";

      return `
        <tr>

          <td>
            #${escapeHTML(order.id)}<br>
            <small>${date}</small>
          </td>

          <td>
            <strong>${escapeHTML(order.customer_name)}</strong><br>
            ${escapeHTML(order.phone)}<br>
            ${escapeHTML(order.city)},
            ${escapeHTML(order.state)}
          </td>

          <td>${productsText}</td>

          <td>${money(Number(order.total || 0))}</td>

          <td>
            <select data-order-status="${escapeHTML(order.id)}">
              ${[
                "Pendiente",
                "Confirmado",
                "En preparación",
                "Enviado",
                "Entregado",
                "Cancelado"
              ].map(status => `
                <option
                  value="${status}"
                  ${order.status === status ? "selected" : ""}
                >
                  ${status}
                </option>
              `).join("")}
            </select>
          </td>

        </tr>
      `;
    }).join("");

  } catch (error) {
    console.error(error);

    table.innerHTML = `
      <tr>
        <td colspan="5">
          No se pudieron cargar los pedidos. Revisa la conexión.
        </td>
      </tr>
    `;
  }
}


/* =========================================
   12. ACTUALIZAR ESTADO DE PEDIDOS
========================================= */

async function updateOrderStatus(orderId, status) {
  try {
    if (demoMode) {
      const orders = JSON.parse(
        localStorage.getItem("4kings_orders") || "[]"
      );

      const updated = orders.map(order =>
        String(order.id) === String(orderId)
          ? { ...order, status }
          : order
      );

      localStorage.setItem(
        "4kings_orders",
        JSON.stringify(updated)
      );

    } else if (supabaseClient) {
      const { error } = await supabaseClient
        .from("orders")
        .update({ status })
        .eq("id", orderId);

      if (error) throw error;

    } else {
      throw new Error("Supabase no está configurado.");
    }

    await loadOrders();

  } catch (error) {
    console.error(error);
    alert("No se pudo actualizar el estado del pedido.");
  }
}


/* =========================================
   13. INICIAR SESIÓN ADMINISTRADOR
========================================= */

async function loginAdmin(event) {
  event.preventDefault();

  const formData = new FormData($("#loginForm"));

  const email = formData.get("email");
  const password = formData.get("password");

  const message = $("#loginMessage");

  if (!supabaseClient) {
    message.textContent =
      "No se encontró la conexión de Supabase.";
    return;
  }

  message.textContent = "Verificando acceso...";

  try {
    const { error } =
      await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    demoMode = false;

    showAdminDashboard();

    $("#connectionLabel").textContent = "SUPABASE CONECTADO";

    await loadOrders();

  } catch (error) {
    console.error(error);

    message.textContent =
      "No se pudo iniciar sesión. Revisa tus datos.";
  }
}

async function logoutAdmin() {
  if (supabaseClient && !demoMode) {
    await supabaseClient.auth.signOut();
  }

  demoMode = false;

  showAdminLogin();
}


/* =========================================
   14. MODO DEMOSTRACIÓN
========================================= */

function openDemoAdmin() {
  demoMode = true;

  showAdminDashboard();

  $("#connectionLabel").textContent =
    "MODO DEMOSTRACIÓN";

  loadOrders();
}


/* =========================================
   15. EVENTOS DE LA TIENDA
========================================= */

// Abrir carrito
$("#openCart").addEventListener("click", showCart);

// Cerrar carrito
$("#closeCart").addEventListener("click", hideCart);

backdrop.addEventListener("click", hideCart);

// Selector de tallas y productos
document.querySelectorAll("[data-product]").forEach(button => {
  button.addEventListener("click", () => {
    openProductSelector(button.dataset.product);
  });
});

// Abrir formulario de pedido
$("#checkoutButton").addEventListener("click", openOrder);

$("#orderNow").addEventListener("click", openOrder);

// Cerrar formulario
$("#closeModal").addEventListener("click", closeOrder);

modalBackdrop.addEventListener("click", event => {
  if (event.target === modalBackdrop) {
    closeOrder();
  }
});

// Actualizar tipo de entrega
$("#customerCity").addEventListener(
  "input",
  updateDeliveryHint
);

// Enviar pedido
orderForm.addEventListener("submit", submitOrder);


/* =========================================
   16. EVENTOS DEL ADMINISTRADOR
========================================= */

// Abrir administrador mediante #admin
if (window.location.hash === "#admin") {
  openAdmin();
}

// Regresar a la tienda
$("#backToStore").addEventListener("click", event => {
  event.preventDefault();

  closeAdmin();

  window.location.hash = "";
});

// Iniciar sesión
$("#loginForm").addEventListener(
  "submit",
  loginAdmin
);

// Modo demostración
$("#demoAdmin").addEventListener(
  "click",
  openDemoAdmin
);

// Actualizar pedidos
$("#refreshOrders").addEventListener(
  "click",
  loadOrders
);

// Cerrar sesión
$("#logoutButton").addEventListener(
  "click",
  logoutAdmin
);

// Cambiar estado de pedidos
$("#ordersTable").addEventListener("change", event => {
  const select = event.target.closest(
    "[data-order-status]"
  );

  if (!select) return;

  updateOrderStatus(
    select.dataset.orderStatus,
    select.value
  );
});


/* =========================================
   17. INICIALIZACIÓN
========================================= */

renderCart();

console.log("4KINGS — Tienda inicializada.");

if (!supabaseClient) {
  console.warn(
    "4KINGS: Supabase no está conectado. Revisa supabase-config.js."
  );
}
