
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

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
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
  },

  /* DROP 03 — ECOS */

  "ecos-1": {
    id: "ecos-1",
    name: "ECOS 01",
    color: "ECOS",
    type: "playera",
    image: "ECOS/Playera 1 ECOS.png"
  },

  "ecos-2": {
    id: "ecos-2",
    name: "ECOS 02",
    color: "ECOS",
    type: "playera",
    image: "ECOS/Playera 2 ECOS.png"
  },

  "ecos-3": {
    id: "ecos-3",
    name: "ECOS 03",
    color: "ECOS",
    type: "playera",
    image: "ECOS/Playera 3 ECOS.png"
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

function getDelivery(zone) {
  if (zone === "moroleon" || zone === "uriangato") {
    return {
      type: "local",
      cost: 15,
      label: zone === "moroleon"
        ? "Entrega local - Moroleón"
        : "Entrega local - Uriangato"
    };
  }

  if (zone === "outside") {
    return {
      type: "outside",
      cost: null,
      label: "Envío foráneo"
    };
  }

  return {
    type: "pending",
    cost: null,
    label: "Zona sin seleccionar"
  };
}


/* =========================================
   5. ESTADO DE LA TIENDA
========================================= */

let cart = [];
let selectedProduct = null;
let selectedSize = "M";

let currentDelivery = getDelivery("");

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
   6. SELECTOR DE ZONA
========================================= */

function createDeliverySelector() {
  if (!orderForm || $("#deliveryZone")) return;

  const zoneContainer = document.createElement("div");

  zoneContainer.className = "delivery-zone-field";

  zoneContainer.innerHTML = `
    <label for="deliveryZone">
      ZONA DE ENTREGA
    </label>

    <select
      id="deliveryZone"
      name="deliveryZone"
      required
    >
      <option value="">Selecciona tu zona</option>
      <option value="moroleon">Moroleón</option>
      <option value="uriangato">Uriangato</option>
      <option value="outside">Otra ciudad (foráneo)</option>
    </select>

    <p class="delivery-zone-description">
      Selecciona tu zona para calcular correctamente
      el precio de tu pedido.
    </p>
  `;

  orderForm.insertBefore(
    zoneContainer,
    orderForm.firstElementChild
  );
}

createDeliverySelector();


/* =========================================
   7. SELECTOR DE TALLAS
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
   8. CARRITO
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
  if (deliveryType !== "local" && deliveryType !== "outside") {
    return 0;
  }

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
   9. FORMULARIO DE PEDIDO
========================================= */

function updateDeliveryHint() {
  const zoneInput = $("#deliveryZone");
  const hint = $("#deliveryHint");

  if (!zoneInput || !hint) return;

  currentDelivery = getDelivery(zoneInput.value);

  if (currentDelivery.type === "pending") {
    hint.textContent =
      "Primero selecciona Moroleón, Uriangato u Otra ciudad para calcular tu pedido.";

    updateOrderSummary();
    return;
  }

  if (currentDelivery.type === "local") {
    hint.textContent =
      "Entrega local: se agregarán $15 MXN al pedido. " +
      "Escribe tu ciudad y dirección en los siguientes campos.";
  } else {
    hint.textContent =
      "Envío foráneo: el costo de envío se cotizará posteriormente.";
  }

  updateOrderSummary();
}

function summaryText() {
  if (!cart.length) return "Tu bolsa está vacía.";

  if (currentDelivery.type === "pending") {
    const items = cart.map(item => `
      <div>
        ${item.quantity} × ${escapeHTML(item.name)}
        (${item.color}, ${item.size})
      </div>
    `).join("");

    return `
      ${items}
      <hr>
      <strong>Selecciona tu zona de entrega para calcular el precio.</strong>
    `;
  }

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

  currentDelivery = getDelivery("");

  const zoneInput = $("#deliveryZone");

  if (zoneInput) {
    zoneInput.value = "";
  }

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
   10. GUARDAR PEDIDO EN SUPABASE
========================================= */

async function submitOrder(event) {
  event.preventDefault();

  if (!cart.length) {
    formMessage.textContent = "Tu bolsa está vacía.";
    return;
  }

  const formData = new FormData(orderForm);

  const zone = String(
    formData.get("deliveryZone") || ""
  ).trim();

  if (!zone) {
    formMessage.textContent =
      "Selecciona tu zona de entrega antes de continuar.";
    return;
  }

  const customer = {
    name: String(formData.get("name") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    city: String(formData.get("city") || "").trim(),
    state: String(formData.get("state") || "").trim(),
    address: String(formData.get("address") || "").trim(),
    notes: String(formData.get("notes") || "").trim()
  };

  const city = normalizeText(customer.city);

  if (!customer.name || !customer.phone) {
    formMessage.textContent =
      "Completa tu nombre y teléfono.";
    return;
  }

  if (!customer.city) {
    formMessage.textContent =
      "Escribe la ciudad donde recibirás tu pedido.";
    return;
  }

  const isLocalCity =
    city === "moroleon" || city === "uriangato";

  if (
    (zone === "moroleon" && city !== "moroleon") ||
    (zone === "uriangato" && city !== "uriangato") ||
    (zone === "outside" && isLocalCity)
  ) {
    formMessage.textContent =
      "La ciudad que escribiste no coincide con la zona seleccionada. Revisa ambos datos.";
    return;
  }

  currentDelivery = getDelivery(zone);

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

  const productNames = cart
    .map(item => item.name)
    .join(", ");

  const sizes = cart
    .map(item => item.size)
    .join(", ");

  const totalQuantity = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const finalNotes = [
    customer.notes,
    `Zona seleccionada: ${currentDelivery.label}`,
    deliveryCost === null
      ? "Costo de envío pendiente de cotizar."
      : `Costo de entrega: ${money(deliveryCost)}`
  ].filter(Boolean).join(" | ");

  const order = {
    nombre: customer.name,
    telefono: customer.phone,
    producto: productNames,
    talla: sizes,
    cantidad: totalQuantity,
    precio: total,
    direccion: customer.address,
    estado: "Pendiente",

    customer_name: customer.name,
    phone: customer.phone,
    email: customer.email || null,
    city: customer.city,
    state: customer.state,
    address: customer.address,
    notes: finalNotes,
    items: orderItems,
    total: total,
    status: "Pendiente"
  };

  const submitButton = $("#submitOrder");

  submitButton.disabled = true;
  submitButton.textContent = "ENVIANDO PEDIDO...";

  formMessage.textContent = "";

  try {
    if (supabaseClient && !demoMode) {

      const { error } = await supabaseClient
        .from("pedidos")
        .insert([order]);

      if (error) {
        console.error("Error detallado de Supabase:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });

        throw error;
      }

    } else {

      const localOrders = JSON.parse(
        localStorage.getItem("4kings_orders") || "[]"
      );

      localOrders.push({
        ...order,
        id: Date.now(),
        fecha: new Date().toISOString()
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

    currentDelivery = getDelivery("");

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
   11. PANEL DE ADMINISTRACIÓN
========================================= */

function openAdmin() {
  const adminScreen = $("#adminScreen");

  if (!adminScreen) return;

  adminScreen.hidden = false;
  adminScreen.style.display = "block";

  document.body.classList.add("no-scroll");

  showAdminLogin();
}

function closeAdmin() {
  const adminScreen = $("#adminScreen");

  if (!adminScreen) return;

  adminScreen.hidden = true;
  adminScreen.style.display = "none";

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
   12. CARGAR PEDIDOS DE AMBAS TABLAS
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
      ).map(order => ({
        ...order,
        sourceTable: "local",
        orderDate: order.fecha || order.created_at
      }));

    } else if (supabaseClient) {

      // Consultar ambas tablas al mismo tiempo
     const [
  pedidosResult,
  ordersResult
] = await Promise.all([
  supabaseClient
    .from("pedidos")
    .select("*"),

  supabaseClient
    .from("orders")
    .select("*")
]);

console.log("RESULTADO TABLA PEDIDOS:", pedidosResult);
console.log("RESULTADO TABLA ORDERS:", ordersResult);

      if (pedidosResult.error) {
        throw new Error(
          "Error al consultar pedidos: " +
          pedidosResult.error.message
        );
      }

      if (ordersResult.error) {
        throw new Error(
          "Error al consultar orders: " +
          ordersResult.error.message
        );
      }

      // Pedidos nuevos
      const nuevos = (pedidosResult.data || []).map(order => ({
        ...order,
        sourceTable: "pedidos",
        orderDate: order.fecha
      }));

      // Pedidos anteriores
      const anteriores = (ordersResult.data || []).map(order => ({
        ...order,
        sourceTable: "orders",
        orderDate: order.created_at
      }));

      // Unir ambas listas
      orders = [...nuevos, ...anteriores];

    } else {
      throw new Error("Supabase no está configurado.");
    }

    // Ordenar del más reciente al más antiguo
    orders.sort((a, b) => {
      const dateA = new Date(
        a.orderDate || a.fecha || a.created_at || 0
      ).getTime();

      const dateB = new Date(
        b.orderDate || b.fecha || b.created_at || 0
      ).getTime();

      return dateB - dateA;
    });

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

      const orderDate =
        order.orderDate ||
        order.fecha ||
        order.created_at;

      const date = orderDate
        ? new Date(orderDate).toLocaleDateString("es-MX")
        : "Sin fecha";

      const customerName =
        order.customer_name ||
        order.nombre ||
        "Sin nombre";

      const customerPhone =
        order.phone ||
        order.telefono ||
        "";

      const customerCity =
        order.city || "";

      const customerState =
        order.state || "";

      const orderStatus =
        order.status ||
        order.estado ||
        "Pendiente";

      const orderItems = Array.isArray(order.items)
        ? order.items
        : [];

      const productsText = orderItems.length
        ? orderItems.map(item =>
            `${item.quantity} × ${escapeHTML(item.product)} (${escapeHTML(item.size)})`
          ).join("<br>")
        : `${escapeHTML(order.cantidad || "")} × ${escapeHTML(order.producto || "Sin información")}`;

      return `
        <tr>

          <td>
            #${escapeHTML(order.id)}<br>
            <small>${date}</small>
          </td>

          <td>
            <strong>${escapeHTML(customerName)}</strong><br>
            ${escapeHTML(customerPhone)}<br>
            ${escapeHTML(customerCity)},
            ${escapeHTML(customerState)}
          </td>

          <td>${productsText}</td>

          <td>
            ${money(Number(order.total || order.precio || 0))}
          </td>

          <td>
            <select
              data-order-status="${escapeHTML(order.id)}"
              data-order-table="${escapeHTML(order.sourceTable)}"
            >
              ${[
                "Pendiente",
                "Nuevo",
                "Confirmado",
                "En preparación",
                "Enviado",
                "Entregado",
                "Cancelado"
              ].map(status => `
                <option
                  value="${status}"
                  ${orderStatus === status ? "selected" : ""}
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
    console.error("Error al cargar pedidos:", error);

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
   13. ACTUALIZAR ESTADO DE PEDIDOS
========================================= */

async function updateOrderStatus(orderId, status, tableName) {
  try {
    if (demoMode) {

      const orders = JSON.parse(
        localStorage.getItem("4kings_orders") || "[]"
      );

      const updated = orders.map(order =>
        String(order.id) === String(orderId)
          ? {
              ...order,
              status,
              estado: status
            }
          : order
      );

      localStorage.setItem(
        "4kings_orders",
        JSON.stringify(updated)
      );

    } else if (supabaseClient) {

      const targetTable =
        tableName === "orders" ? "orders" : "pedidos";

      const updateData =
        targetTable === "orders"
          ? { status: status }
          : {
              status: status,
              estado: status
            };

      const { error } = await supabaseClient
        .from(targetTable)
        .update(updateData)
        .eq("id", orderId);

      if (error) throw error;

    } else {
      throw new Error("Supabase no está configurado.");
    }

    await loadOrders();

  } catch (error) {
    console.error("Error al actualizar estado:", error);
    alert("No se pudo actualizar el estado del pedido.");
  }
}


/* =========================================
   14. INICIAR SESIÓN ADMINISTRADOR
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

    $("#connectionLabel").textContent =
      "SUPABASE CONECTADO";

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
   15. MODO DEMOSTRACIÓN
========================================= */

function openDemoAdmin() {
  demoMode = true;

  showAdminDashboard();

  $("#connectionLabel").textContent =
    "MODO DEMOSTRACIÓN";

  loadOrders();
}


/* =========================================
   16. EVENTOS DE LA TIENDA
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
$("#deliveryZone").addEventListener(
  "change",
  updateDeliveryHint
);

// Enviar pedido
orderForm.addEventListener("submit", submitOrder);


/* =========================================
   17. EVENTOS DEL ADMINISTRADOR
========================================= */

// Detectar el acceso mediante #admin
function checkAdminHash() {
  if (window.location.hash === "#admin") {
    openAdmin();
  } else {
    closeAdmin();
  }
}

// Revisar al cargar la página
checkAdminHash();

// Detectar cambios en la dirección
window.addEventListener("hashchange", checkAdminHash);

// Regresar a la tienda
$("#backToStore").addEventListener("click", event => {
  event.preventDefault();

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
    select.value,
    select.dataset.orderTable
  );
});


/* =========================================
   18. INICIALIZACIÓN
========================================= */

renderCart();

console.log("4KINGS — Tienda inicializada.");

if (!supabaseClient) {
  console.warn(
    "4KINGS: Supabase no está conectado. Revisa supabase-config.js."
  );
}
