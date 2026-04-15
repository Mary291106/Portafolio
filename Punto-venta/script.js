import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-analytics.js";
import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDwPJEdd0TRtkFLh8RLpQefhJnf_V5mkxw",
    authDomain: "ventas-421b0.firebaseapp.com",
    projectId: "ventas-421b0",
    storageBucket: "ventas-421b0.firebasestorage.app",
    messagingSenderId: "1088428020480",
    appId: "1:1088428020480:web:2f4703d3265f34bb66d9e5",
    measurementId: "G-FQ6H23N4CJ"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);


const fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

const PRODUCTS = [
    { id: 'PEL-001', name: 'Peluche Snoopy clásico 20cm', price: 249, stock: 18, Image: './img/aaa.jpg' },
    { id: 'PEL-002', name: 'Peluche Snoopy aviador 25cm', price: 329, stock: 10, Image: './img/aaa1.jpg' },
    { id: 'PEL-003', name: 'Peluche Snoopy navidad 30cm', price: 399, stock: 8, Image: './img/aaa2.jpg' },
];

let cart = [];
let nextDiscount = false;

// Inicializa ticket y fecha
function initMeta() {
    const id = 'TCK-' + Math.floor(Math.random() * 900000 + 100000);
    document.getElementById('ticketId').textContent = id;
    const dt = new Date();
    const options = { dateStyle: 'medium', timeStyle: 'short' };
    document.getElementById('dateTime').textContent = new Intl.DateTimeFormat('es-MX', options).format(dt);
}

// Renderiza catálogo
function renderCatalog() {
    const grid = document.getElementById('catalog');
    const query = document.getElementById('searchInput').value.toLowerCase().trim();
    grid.innerHTML = '';

    const filtered = PRODUCTS.filter(p => !query || p.name.toLowerCase().includes(query));
    filtered.forEach(p => {
        const el = document.createElement('div');
        el.className = 'card';
        el.innerHTML = `
        <div class="img">
            <img src="${p.Image}" alt="${p.name}" class="product-img">
        </div>
        <div class="card-content">
            <div class="title">${p.name}</div>
            <div class="meta-line">
            <span>${fmt.format(p.price)}</span>
            <span>Stock: ${p.stock}</span>
            </div>
            <div class="actions">
            <button class="btn primary" data-id="${p.id}">Agregar</button>
            </div>
        </div>
        `;
        grid.appendChild(el);
        el.querySelector('button').addEventListener('click', () => addToCart(p.id));
    });
}

// Añadir al carrito y disminuir stock
function addToCart(id) {
    const product = PRODUCTS.find(p => p.id === id);
    if (!product) return;

    if (product.stock <= 0) {
        alert(`El producto "${product.name}" está agotado.`);
        return;
    }

    product.stock -= 1;

    if (product.stock <= 5) {
        alert(`⚠️ El stock de "${product.name}" es ${product.stock}. ¡Haz más pedidos pronto!`);
    }

    const existing = cart.find(i => i.id === id);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
    }

    updateCart();
    renderCatalog();
}

// Eliminar del carrito
function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    updateCart();
}

// Actualizar carrito y totales
function updateCart() {
    document.getElementById('cartCount').textContent = cart.reduce((n, i) => n + i.qty, 0);
    const list = document.getElementById('cartList');
    list.innerHTML = '';
    cart.forEach(item => {
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML = `
        <div>${item.name}</div>
        <div>${fmt.format(item.price)}</div>
        <div>Cant: ${item.qty}</div>
        <button class="btn remove" data-id="${item.id}">Eliminar</button>
        `;
        list.appendChild(row);
        row.querySelector('button').addEventListener('click', () => removeFromCart(item.id));
    });

  let sub = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  // Aplicar descuento si está activo
    if (nextDiscount && sub > 0) {
        const discountAmt = sub * 0.10;
        sub -= discountAmt;
        document.getElementById('subtotal').textContent = fmt.format(sub) + ` (con 10% desc.)`;
    } else {
        document.getElementById('subtotal').textContent = fmt.format(sub);
    }

    const tax = sub * 0.16;
    const total = sub + tax;
    document.getElementById('tax').textContent = fmt.format(tax);
    document.getElementById('total').textContent = fmt.format(total);

    const method = document.getElementById('payMethod').value;
    const cash = parseFloat(document.getElementById('cashReceived').value || '0');
    const change = method === 'efectivo' ? Math.max(0, cash - total) : 0;
    document.getElementById('change').textContent = fmt.format(change);
}

    // Guardar compra en Firestore
    async function guardarCompra(ticketId, items, total) {
    try {
        const docRef = await addDoc(collection(db, "compras"), {
        ticketId,
        items,
        total,
        fecha: new Date()
        });
        console.log("Compra registrada con ID: ", docRef.id);
    } catch (e) {
        console.error("Error al guardar la compra: ", e);
    }
}

document.getElementById('searchInput').addEventListener('input', renderCatalog);
document.getElementById('clearSearch').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    renderCatalog();
});
document.getElementById('clearCart').addEventListener('click', () => { cart = []; updateCart(); });
document.getElementById('cashReceived').addEventListener('input', updateCart);
document.getElementById('payMethod').addEventListener('change', updateCart);
document.getElementById('checkout').addEventListener('click', async () => {
    if (cart.length === 0) { alert('El carrito está vacío'); return; }

    // Calcular total actual
    let sub = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    if (nextDiscount) sub *= 0.90; 
    const total = sub * 1.16;

    // Si la compra supera $3000, activar descuento para la siguiente
    if (total > 3000) {
        alert('🎉 Compra mayor a $3000. Obtienes 10% de descuento en tu próxima compra.');
        nextDiscount = true;
    } else {
        nextDiscount = false;
    }

    // Guardar en Firestore
    const ticketId = document.getElementById('ticketId').textContent;
    await guardarCompra(ticketId, cart, total);

    alert('Venta cobrada. ¡Gracias!');
    cart = [];
    updateCart();
    initMeta();
    renderCatalog();
});

// Inicialización
initMeta();
renderCatalog();
updateCart();