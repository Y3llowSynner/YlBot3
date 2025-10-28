// public/menu.js

const menuList = document.getElementById('menu-list');
const addItemBtn = document.getElementById('add-item');
const saveMenuBtn = document.getElementById('save-menu');

function addMenuItem(name = '', price = '', index) {
    const id = index !== undefined ? index : menuList.children.length;
    const itemDiv = document.createElement('div');
    itemDiv.className = 'menu-item';
    itemDiv.id = `menu-item-${id}`;
    itemDiv.innerHTML = `
        <button class="remove-btn" onclick="removeMenuItem('${itemDiv.id}')">Remover</button>
        <div class="input-group">
            <div>
                <label for="name-${id}">Nome do Item:</label>
                <input type="text" id="name-${id}" value="${name}" data-type="name">
            </div>
            <div>
                <label for="price-${id}">Preço (ex: 12.50):</label>
                <input type="number" step="0.01" id="price-${id}" value="${price}" data-type="price">
            </div>
        </div>
    `;
    menuList.appendChild(itemDiv);
}

window.removeMenuItem = function(id) {
    document.getElementById(id).remove();
}

addItemBtn.addEventListener('click', () => addMenuItem());

async function loadMenu() {
    try {
        const response = await fetch('/api/menu/load');
        const items = await response.json();
        
        menuList.innerHTML = '';
        items.forEach((item, index) => {
            addMenuItem(item.name, item.price.toFixed(2), index);
        });
    } catch (error) {
        alert('Erro ao carregar cardápio do servidor!');
    }
}

async function saveMenu() {
    const itemsToSave = [];
    const items = menuList.querySelectorAll('.menu-item');

    items.forEach(item => {
        const nameInput = item.querySelector('[data-type="name"]');
        const priceInput = item.querySelector('[data-type="price"]');
        
        if (nameInput && priceInput && nameInput.value.trim() && priceInput.value.trim()) {
            itemsToSave.push({
                name: nameInput.value.trim(),
                price: parseFloat(priceInput.value.trim())
            });
        }
    });

    try {
        const response = await fetch('/api/menu/save', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(itemsToSave)
        });

        if (response.ok) {
            alert('Cardápio salvo com sucesso! Lembre-se de Reiniciar o Bot na página de Status.');
            loadMenu();
        } else {
            alert('Falha ao salvar cardápio no servidor.');
        }
    } catch (error) {
        alert('Erro de conexão ao tentar salvar o cardápio.');
    }
}

saveMenuBtn.addEventListener('click', saveMenu);

loadMenu();