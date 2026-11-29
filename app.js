const CONFIG = window.SUPABASE_CONFIG || {};
const configured = !!(CONFIG.url && CONFIG.anonKey && window.supabase);
const db = configured ? window.supabase.createClient(CONFIG.url, CONFIG.anonKey) : null;
const $ = (id) => document.getElementById(id);
const money = n => new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0}).format(n);
const products = {
  hoodie:{id:"hoodie",name:"Hunger for Glory Hoodie",color:"Beige",price:280,sizes:["CH","M","G"],image:"assets/hunger-for-glory-hoodie.png"}
};
let cart = [];
let demoMode = false;
let currentOrders = [];

function showCart(){ $("cartDrawer").classList.add("open"); $("backdrop").classList.add("show"); }
function hideCart(){ $("cartDrawer").classList.remove("open"); $("backdrop").classList.remove("show"); }
function addProduct(id){
  const p=products[id]; if(!p)return;
  const found=cart.find(x=>x.id===id);
  if(found) found.qty++; else cart.push({...p,size:"M",qty:1});
  renderCart(); showCart();
}
function renderCart(){
  const count=cart.reduce((s,x)=>s+x.qty,0);
  $("cartCount").textContent=count;
  $("cartTotal").textContent=money(cart.reduce((s,x)=>s+x.price*x.qty,0))+" MXN";
  if(!cart.length){$("cartItems").innerHTML='<p class="empty-cart">Tu bolsa está vacía.</p>';return;}
  $("cartItems").innerHTML=cart.map((x,i)=>`<div class="cart-row"><div><strong>${x.name}</strong><small>${x.color} · ${money(x.price)} MXN</small><select aria-label="Talla" data-size="${i}">${x.sizes.map(s=>`<option ${s===x.size?"selected":""}>${s}</option>`).join("")}</select><input aria-label="Cantidad" data-qty="${i}" type="number" min="1" max="20" value="${x.qty}" style="width:65px"></div><div><strong>${money(x.price*x.qty)}</strong><br><button class="remove-item" data-remove="${i}">ELIMINAR</button></div></div>`).join("");
}
function summaryText(){return cart.map(x=>`${x.name} / ${x.color} / Talla ${x.size} / Cant. ${x.qty} / ${money(x.price*x.qty)} MXN`).join("\n");}
function openOrder(){
  if(!cart.length){alert("Agrega al menos una prenda a tu bolsa.");return;}
  $("orderSummary").innerHTML=cart.map(x=>`${x.name} · ${x.size} · ${x.qty} × ${money(x.price)} MXN`).join("<br>")+"<hr style='border-color:#484139'><strong>TOTAL: "+money(cart.reduce((s,x)=>s+x.price*x.qty,0))+" MXN</strong>";
  $("formMessage").textContent="";
  $("modalBackdrop").classList.add("show"); hideCart();
}
async function submitOrder(e){
  e.preventDefault();
  if(!cart.length)return;
  const form=new FormData(e.target);
  const order={
    customer_name:form.get("name").trim(),
    phone:form.get("phone").trim(),
    email:(form.get("email")||"").trim(),
    city:form.get("city").trim(),
    state:form.get("state").trim(),
    address:form.get("address").trim(),
    notes:(form.get("notes")||"").trim(),
    items:cart.map(x=>({product:x.name,color:x.color,size:x.size,quantity:x.qty,unit_price:x.price})),
    total:cart.reduce((s,x)=>s+x.price*x.qty,0),
    status:"Nuevo"
  };
  const btn=$("submitOrder"); btn.disabled=true; btn.textContent="ENVIANDO...";
  try{
    if(configured){
      const {error}=await db.from("orders").insert(order);
      if(error)throw error;
    }else{
      const local=JSON.parse(localStorage.getItem("4kings_demo_orders")||"[]");
      local.unshift({...order,id:"DEMO-"+Date.now(),created_at:new Date().toISOString()});
      localStorage.setItem("4kings_demo_orders",JSON.stringify(local));
    }
    $("formMessage").textContent="¡Pedido recibido! 4KINGS revisará tu solicitud y se pondrá en contacto contigo para confirmar los detalles.";
    e.target.reset(); cart=[]; renderCart();
    setTimeout(()=>{$("modalBackdrop").classList.remove("show");},2600);
  }catch(err){
    $("formMessage").textContent="No se pudo enviar el pedido. Intenta nuevamente o contacta a 4KINGS. ("+(err.message||"Error")+")";
  }finally{btn.disabled=false;btn.innerHTML='ENVIAR PEDIDO <span>↗</span>';}
}
function route(){
  const isAdmin=location.hash==="#admin";
  document.querySelector("main").hidden=isAdmin;
  document.querySelector(".site-header").hidden=isAdmin;
  document.querySelector(".topline").hidden=isAdmin;
  document.querySelector("footer").hidden=isAdmin;
  $("adminScreen").hidden=!isAdmin;
  if(isAdmin)checkSession();
}
async function checkSession(){
  if(!configured){$("adminLogin").hidden=false;$("adminDashboard").hidden=true;return;}
  const {data}=await db.auth.getSession();
  if(data.session){$("adminLogin").hidden=true;$("adminDashboard").hidden=false;loadOrders();}
  else{$("adminLogin").hidden=false;$("adminDashboard").hidden=true;}
}
async function loadOrders(){
  try{
    let rows=[];
    if(demoMode){rows=JSON.parse(localStorage.getItem("4kings_demo_orders")||"[]");}
    else{
      const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false});
      if(error)throw error; rows=data||[];
    }
    currentOrders=rows; $("orderCount").textContent=`${rows.length} PEDIDO${rows.length===1?"":"S"}`;
    $("connectionLabel").textContent=demoMode?"MODO DEMOSTRACIÓN":"BASE DE DATOS CONECTADA";
    $("ordersTable").innerHTML=rows.length?rows.map((o,i)=>`<tr><td><strong>${escapeHtml(o.id||"—")}</strong><br>${new Date(o.created_at||Date.now()).toLocaleString("es-MX")}</td><td><strong>${escapeHtml(o.customer_name)}</strong><br>${escapeHtml(o.phone)}<br>${escapeHtml(o.city)}, ${escapeHtml(o.state)}<br>${escapeHtml(o.address)}</td><td>${(o.items||[]).map(x=>`${escapeHtml(x.product)} · ${escapeHtml(x.size)} × ${x.quantity}`).join("<br>")}${o.notes?`<br><small>${escapeHtml(o.notes)}</small>`:""}</td><td>${money(o.total||0)} MXN</td><td><select class="status-select" data-status="${i}">${["Nuevo","Confirmado","En preparación","Enviado","Entregado","Cancelado"].map(s=>`<option ${s===(o.status||"Nuevo")?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join(""):'<tr><td colspan="5">Aún no hay pedidos.</td></tr>';
  }catch(err){$("connectionLabel").textContent="ERROR DE CONEXIÓN";$("ordersTable").innerHTML=`<tr><td colspan="5">${escapeHtml(err.message||"No se pudieron cargar los pedidos.")}</td></tr>`;}
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.querySelectorAll("[data-product]").forEach(b=>b.addEventListener("click",()=>addProduct(b.dataset.product)));
$("openCart").onclick=showCart;$("closeCart").onclick=hideCart;$("backdrop").onclick=hideCart;
$("cartItems").addEventListener("change",e=>{if(e.target.dataset.size!==undefined)cart[+e.target.dataset.size].size=e.target.value;if(e.target.dataset.qty!==undefined)cart[+e.target.dataset.qty].qty=Math.max(1,Math.min(20,+e.target.value||1));renderCart();});
$("cartItems").addEventListener("click",e=>{if(e.target.dataset.remove!==undefined){cart.splice(+e.target.dataset.remove,1);renderCart();}});
$("checkoutButton").onclick=openOrder;$("orderNow").onclick=()=>{if(!cart.length)addProduct("hoodie");openOrder();};
$("closeModal").onclick=()=>$("modalBackdrop").classList.remove("show");
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))$("modalBackdrop").classList.remove("show");});
$("orderForm").addEventListener("submit",submitOrder);
$("backToStore").onclick=e=>{e.preventDefault();location.hash="";};
$("refreshOrders").onclick=loadOrders;
$("demoAdmin").onclick=()=>{demoMode=true;$("adminLogin").hidden=true;$("adminDashboard").hidden=false;loadOrders();};
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();$("loginMessage").textContent="";
  if(!configured){$("loginMessage").textContent="Configura Supabase para activar el acceso privado real. La demo local solo sirve para pruebas.";return;}
  const f=new FormData(e.target);
  const {error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});
  if(error){$("loginMessage").textContent=error.message;return;}
  demoMode=false;checkSession();
});
$("logoutButton").onclick=async()=>{if(configured&&!demoMode)await db.auth.signOut();demoMode=false;checkSession();};
$("ordersTable").addEventListener("change",async e=>{
  if(e.target.dataset.status===undefined)return;
  const i=+e.target.dataset.status, order=currentOrders[i], status=e.target.value;
  if(demoMode){const rows=JSON.parse(localStorage.getItem("4kings_demo_orders")||"[]");rows[i].status=status;localStorage.setItem("4kings_demo_orders",JSON.stringify(rows));}
  else{const {error}=await db.from("orders").update({status}).eq("id",order.id);if(error)alert("No se pudo actualizar el estado: "+error.message);}
  loadOrders();
});
window.addEventListener("hashchange",route);route();renderCart();
