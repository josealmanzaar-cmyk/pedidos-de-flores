const NUMERO_WHATSAPP = "523122982723";
const ABRIR_WHATSAPP = true;

const catalogo = document.getElementById("catalogo");
const div = document.querySelector(".barra_carrito");
const piezas = document.getElementById("piezas");
const total = document.getElementById("total");
const lista = document.getElementById("lista");
const precio_f = document.getElementById("final");
const btn_enviar = document.querySelector(".btn-enviar");
const entrega = document.getElementById("entrega");
const bloqueDireccion = document.getElementById("bloqueDireccion");
const inputFecha = document.getElementById("fecha");

let suma_total = 0;
piezas.textContent = "0";

function el(tag, props) {
    const e = document.createElement(tag);
    Object.assign(e, props || {});
    return e;
}

async function cargarCatalogo() {
    const { data, error } = await db.from("flores").select("*").order("id");
    catalogo.textContent = "";

    if (error) {
        catalogo.append(el("p", { className: "aviso_catalogo", textContent: "No se pudo cargar el catálogo. Recarga la página." }));
        return;
    }
    if (data.length === 0) {
        catalogo.append(el("p", { className: "aviso_catalogo", textContent: "Pronto agregaremos flores." }));
        return;
    }
    data.forEach(function (flor) { catalogo.append(crearTarjeta(flor)); });
}

function crearTarjeta(f) {
    const tarjeta = el("article");
    const izquierda = el("div", { className: "producto-izq" });

    if (f.imagen && /^[\w.\- ]+$/.test(f.imagen)) {
        izquierda.append(el("img", { src: f.imagen, alt: f.nombre }));
    }

    const nombre = el("h3", { className: "nm_flor", textContent: f.nombre });
    const precio = el("p", { className: "precio", textContent: "$" + Number(f.precio) + " " + (f.unidad || "c/u") });
    precio.dataset.precio = Number(f.precio);
    const descripcion = el("p", { className: "descripcion", textContent: f.descripcion || "" });

    const controles = el("div", { className: "controles" });
    controles.append(
        el("button", { className: "quitar", textContent: "-" }),
        el("span", { className: "cantidad", textContent: "0" }),
        el("button", { className: "agregar", textContent: "+" })
    );
    const alCarrito = el("button", { className: "pal_carrito ver_car", textContent: "Agregar al carrito" });

    izquierda.append(nombre, precio, controles, alCarrito);
    tarjeta.append(izquierda, descripcion);

    if (f.disponible === false) {
        tarjeta.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
        tarjeta.style.opacity = "0.5";
        izquierda.append(el("p", { textContent: "❌ No disponible por ahora" }));
    }
    return tarjeta;
}

catalogo.addEventListener("click", function (e) {
    const boton = e.target.closest("button");
    if (!boton || boton.disabled) return;
    const tarjeta = boton.closest("article");
    if (!tarjeta) return;

    const cantidad = tarjeta.querySelector(".cantidad");
    const numero = Number(cantidad.textContent);

    if (boton.classList.contains("agregar")) {
        cantidad.textContent = numero + 1;
    } else if (boton.classList.contains("quitar")) {
        if (numero > 0) { cantidad.textContent = numero - 1; }
    } else if (boton.classList.contains("ver_car")) {
        if (numero === 0) { alert("No se ha agregado ningún producto"); return; }
        agregarAlCarrito(
            tarjeta.querySelector(".nm_flor").textContent,
            Number(tarjeta.querySelector(".precio").dataset.precio),
            numero
        );
        cantidad.textContent = "0";
    }
});

function agregarAlCarrito(nombre, dinero, numero) {
    suma_total += dinero * numero;
    piezas.textContent = Number(piezas.textContent) + numero;
    div.classList.replace("barra_carrito", "visible");
    document.body.classList.add("con_carrito");

    const li = el("li", { className: "listo" });
    li.dataset.nombre = nombre;
    li.dataset.precio = dinero * numero;
    li.dataset.piezas = numero;
    li.append(nombre + " x " + numero + " ");
    li.append(el("button", { className: "eliminar quit", textContent: "🗑️" }));
    lista.append(li);
    actualizarTotales();
}

lista.addEventListener("click", function (e) {
    if (!e.target.classList.contains("quit")) return;
    const li = e.target.closest("li");
    suma_total -= Number(li.dataset.precio);
    piezas.textContent = Number(piezas.textContent) - Number(li.dataset.piezas);
    li.remove();
    actualizarTotales();
    if (Number(piezas.textContent) === 0) { ocultarBarra(); }
});

function ocultarBarra() {
    div.classList.replace("visible", "barra_carrito");
    document.body.classList.remove("con_carrito");
}

function actualizarTotales() {
    total.textContent = suma_total.toFixed(2);
    precio_f.textContent = "Total: $" + suma_total.toFixed(2);
}

function reiniciarCarrito() {
    lista.innerHTML = "";
    suma_total = 0;
    piezas.textContent = "0";
    actualizarTotales();
    ocultarBarra();
}

entrega.addEventListener("change", function () {
    bloqueDireccion.style.display = entrega.value === "Envío a domicilio" ? "block" : "none";
});

inputFecha.min = new Date().toLocaleDateString("en-CA");

btn_enviar.addEventListener("click", async function () {
    const items = lista.querySelectorAll("li");
    const nombre = document.getElementById("nombreCliente").value.trim();
    const telefono = document.getElementById("telefono").value.replace(/\D/g, "");
    const tipoEntrega = entrega.value;
    const direccion = document.getElementById("direccion").value.trim();
    const fecha = inputFecha.value;
    const notas = document.getElementById("notas").value.trim();
    const pago = document.getElementById("pago").value;

    if (items.length === 0) { alert("Agrega al menos una flor al carrito."); return; }
    if (nombre === "") { alert("Escribe tu nombre."); return; }
    if (telefono.length < 10 || telefono.length > 15) { alert("Escribe un teléfono válido de 10 dígitos."); return; }
    if (tipoEntrega === "Envío a domicilio" && direccion === "") { alert("Escribe la dirección de entrega."); return; }
    if (pago === "") { alert("Elige la forma de pago."); return; }

    const productos = [];
    items.forEach(function (li) {
        productos.push({
            nombre: li.dataset.nombre,
            cantidad: Number(li.dataset.piezas),
            subtotal: Number(li.dataset.precio)
        });
    });

    btn_enviar.disabled = true;
    btn_enviar.textContent = "Enviando...";

    const { error } = await db.from("pedidos").insert({
        cliente: nombre,
        telefono: telefono,
        entrega: tipoEntrega,
        direccion: tipoEntrega === "Envío a domicilio" ? direccion : null,
        fecha_entrega: fecha || null,
        notas: notas || null,
        pago: pago,
        productos: productos,
        total: suma_total
    });

    btn_enviar.disabled = false;
    btn_enviar.textContent = "ENVIAR PEDIDO";

    if (error) {
        alert("No se pudo enviar el pedido. Intenta de nuevo.\n(" + error.message + ")");
        return;
    }

    let mensaje = "Hola, hice un pedido en la página:\n";
    productos.forEach(function (p) {
        mensaje += "- " + p.nombre + " x" + p.cantidad + " ($" + p.subtotal + ")\n";
    });
    mensaje += "Total: $" + suma_total.toFixed(2) + "\n";
    mensaje += "Nombre: " + nombre + "\n";
    mensaje += "Entrega: " + tipoEntrega + (tipoEntrega === "Envío a domicilio" ? " - " + direccion : "") + "\n";
    if (fecha) { mensaje += "Fecha: " + fecha + "\n"; }
    mensaje += "Pago: " + pago;
    if (notas) { mensaje += "\nNotas: " + notas; }

    reiniciarCarrito();
    ["nombreCliente", "telefono", "direccion", "fecha", "notas", "pago"].forEach(function (id) {
        document.getElementById(id).value = "";
    });

    alert("¡Pedido enviado! Gracias por tu compra 🌸");

    if (ABRIR_WHATSAPP) {
        window.location.href = "https://wa.me/" + NUMERO_WHATSAPP + "?text=" + encodeURIComponent(mensaje);
    }
});

cargarCatalogo();