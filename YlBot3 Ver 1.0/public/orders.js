// public/orders.js

const ordersList = document.getElementById('orders-list');
const orderMessage = document.getElementById('order-message');
const printReportBtn = document.getElementById('print-report-btn');
const dateFromInput = document.getElementById('date-from');
const dateToInput = document.getElementById('date-to');
const socket = io();

const AUTO_PRINT_STORAGE_KEY = 'ylbot_auto_print_enabled';
let allOrdersCache = []; 

function formatCurrency(value) {
    return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

function printOrder(order) {
    const printWindow = window.open('', '', 'height=600,width=400');
    printWindow.document.write('<html><head><title>Comanda - Pedido ' + order.id + '</title>');
    
    printWindow.document.write('<style>');
    printWindow.document.write('body { font-family: monospace; font-size: 12px; margin: 0; padding: 10px; }');
    printWindow.document.write('h3 { text-align: center; margin: 5px 0; }');
    printWindow.document.write('hr { border: 1px dashed #000; }');
    printWindow.document.write('.item { margin-bottom: 5px; overflow: hidden; }');
    printWindow.document.write('.item-name { float: left; }');
    printWindow.document.write('.item-subtotal { float: right; font-weight: bold; }');
    printWindow.document.write('.total { font-size: 14px; font-weight: bold; margin-top: 10px; text-align: right; }');
    printWindow.document.write('.center { text-align: center; }');
    printWindow.document.write('</style></head><body>');

    printWindow.document.write('<h3 class="center">--- PEDIDO N° ' + order.id + ' ---</h3>');
    printWindow.document.write('<p>Cliente: ' + order.client.replace('@c.us', '') + '</p>');
    printWindow.document.write('<p>Chat: ' + order.chatId.split('@')[0] + '</p>');
    printWindow.document.write('<p>Data: ' + new Date(order.timestamp).toLocaleString('pt-BR') + '</p>');
    printWindow.document.write('<hr>');

    let total = 0;
    order.items.forEach(item => {
        const subtotal = item.price * item.quantity;
        total += subtotal;
        printWindow.document.write('<div class="item">');
        printWindow.document.write('<span>' + item.quantity + 'x ' + item.name + '</span>');
        printWindow.document.write('<span class="item-subtotal">' + formatCurrency(subtotal) + '</span>');
        printWindow.document.write('</div>');
    });

    printWindow.document.write('<hr>');
    printWindow.document.write('<div class="total">TOTAL: ' + formatCurrency(total) + '</div>');
    printWindow.document.write('<div class="center" style="margin-top: 20px;">Obrigado!</div>');
    printWindow.document.write('</body></html>');
    
    printWindow.document.close();
    
    printWindow.focus();
    printWindow.print();
    printWindow.close();
}

function printReport(ordersToPrint) {
    if (ordersToPrint.length === 0) {
        alert('Nenhum pedido encontrado no período selecionado.');
        return;
    }

    const printWindow = window.open('', '', 'height=800,width=600');
    printWindow.document.write('<html><head><title>Relatório de Pedidos</title>');
    
    printWindow.document.write('<style>');
    printWindow.document.write('body { font-family: Arial, sans-serif; font-size: 10px; margin: 0; padding: 20px; }');
    printWindow.document.write('h2 { text-align: center; }');
    printWindow.document.write('.report-order { border: 1px solid #ccc; padding: 10px; margin-bottom: 15px; page-break-inside: avoid; }');
    printWindow.document.write('.report-order h4 { margin: 5px 0; }');
    printWindow.document.write('.report-order ul { list-style: none; padding: 0; margin: 5px 0; }');
    printWindow.document.write('.report-order li { font-size: 0.9em; }');
    printWindow.document.write('.report-total { font-weight: bold; text-align: right; }');
    printWindow.document.write('</style></head><body>');

    printWindow.document.write('<h2>RELATÓRIO DE PEDIDOS POR PERÍODO</h2>');
    printWindow.document.write('<p>De: ' + dateFromInput.value + ' | Até: ' + dateToInput.value + '</p>');
    printWindow.document.write('<p>Total de Pedidos: ' + ordersToPrint.length + '</p>');
    printWindow.document.write('<hr>');

    ordersToPrint.forEach(order => {
        let itemsHtml = '<ul>';
        order.items.forEach(item => {
            const subtotal = item.price * item.quantity;
            itemsHtml += `<li>${item.quantity}x ${item.name} = ${formatCurrency(subtotal)}</li>`;
        });
        itemsHtml += '</ul>';

        printWindow.document.write('<div class="report-order">');
        printWindow.document.write('<h4>ORDEM Nº ' + order.id + ' | Status: ' + order.status + '</h4>');
        printWindow.document.write('<p>Cliente: ' + order.client.replace('@c.us', '') + '</p>');
        printWindow.document.write('<p>Data: ' + new Date(order.timestamp).toLocaleString('pt-BR') + '</p>');
        printWindow.document.write(itemsHtml);
        printWindow.document.write('<p class="report-total">TOTAL: ' + formatCurrency(order.total) + '</p>');
        printWindow.document.write('</div>');
    });

    printWindow.document.write('</body></html>');
    
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
}

async function completeOrder(orderId) {
    if (!confirm(`Tem certeza que deseja marcar o Pedido Nº ${orderId} como CONCLUÍDO?`)) {
        return;
    }
    try {
        const response = await fetch('/api/orders/complete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ orderId })
        });
        const result = await response.json();
        
        if (response.ok) {
            // O socket 'orders-update' será emitido pelo servidor
        } else {
            alert('Falha ao concluir pedido: ' + result.error || result.message);
        }
    } catch (error) {
        console.error('Erro ao concluir pedido:', error);
        alert('Erro de comunicação com o servidor ao concluir pedido.');
    }
}


function renderOrder(order) {
    const card = document.createElement('div');
    card.className = 'order-card';
    if (order.status === 'CONCLUÍDO') {
        card.style.opacity = '0.7';
        card.style.backgroundColor = '#f1f8e9'; 
    }
    
    const items = Array.isArray(order.items) ? order.items : [];

    let itemsHtml = '<ul>';
    items.forEach(item => {
        const subtotal = item.price * item.quantity;
        itemsHtml += `<li>${item.quantity}x ${item.name} (${formatCurrency(item.price)}) = ${formatCurrency(subtotal)}</li>`;
    });
    itemsHtml += '</ul>';

    const completeBtnHtml = order.status !== 'CONCLUÍDO' 
        ? `<button class="iniciar-conexao complete-btn" data-id="${order.id}" style="background-color: #4caf50; margin-left: 10px; max-width: 120px;">CONCLUIR</button>`
        : '';

    card.innerHTML = `
        <div class="order-header">
            <h3>ORDEM Nº ${order.id}</h3>
            <span class="order-status">${order.status}</span>
        </div>
        <p><strong>Cliente:</strong> ${order.client.replace('@c.us', '')}</p>
        <p><strong>Chat ID:</strong> ${order.chatId.split('@')[0]}</p>
        <p><strong>Data/Hora:</strong> ${new Date(order.timestamp).toLocaleString('pt-BR')}</p>
        <div class="order-details">
            <h4>Itens:</h4>
            ${itemsHtml}
        </div>
        <div class="order-total">
            TOTAL: ${formatCurrency(order.total)}
        </div>
        <div style="display: flex; justify-content: flex-end; margin-top: 10px;">
            <button class="iniciar-conexao print-btn" style="background-color: #f39c12; max-width: 180px;">IMPRIMIR COMANDA</button>
            ${completeBtnHtml}
        </div>
    `;
    
    const printBtn = card.querySelector('.print-btn');
    printBtn.addEventListener('click', () => printOrder(order));
    
    const completeBtn = card.querySelector('.complete-btn');
    if(completeBtn) {
        completeBtn.addEventListener('click', () => completeOrder(order.id));
    }

    ordersList.prepend(card);
}

async function loadOrders() {
    const oldOrderCount = allOrdersCache.length;
    
    try {
        const response = await fetch('/api/orders/load');
        const orders = await response.json();
        
        allOrdersCache = orders; 

        ordersList.innerHTML = '';
        if (orders.length === 0) {
            orderMessage.textContent = 'Nenhuma ordem de pedido recebida ainda.';
        } else {
            orderMessage.textContent = `${orders.length} ordens encontradas.`;
            orders.forEach(order => renderOrder(order));
        }

        const newOrderCount = orders.length;
        const isAutoPrintEnabled = localStorage.getItem(AUTO_PRINT_STORAGE_KEY) === 'true';

        if (isAutoPrintEnabled && newOrderCount > oldOrderCount && newOrderCount > 0) {
            printOrder(orders[0]); 
        }

    } catch (error) {
        orderMessage.textContent = 'Erro ao carregar ordens.';
        console.error('API Error:', error);
    }
}

printReportBtn.addEventListener('click', () => {
    const dateFrom = dateFromInput.value;
    const dateTo = dateToInput.value;

    if (!dateFrom || !dateTo) {
        alert('Por favor, selecione as duas datas para o período.');
        return;
    }

    const startOfDay = new Date(dateFrom);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(dateTo);
    endOfDay.setHours(23, 59, 59, 999);

    const filteredOrders = allOrdersCache.filter(order => {
        const orderDate = new Date(order.timestamp);
        return orderDate >= startOfDay && orderDate <= endOfDay;
    });

    printReport(filteredOrders);
});


socket.on('orders-update', loadOrders);

loadOrders();