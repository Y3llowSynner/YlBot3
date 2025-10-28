// public/config.js (Sem Comentários)

const qaList = document.getElementById('qa-list');
const addBtn = document.getElementById('add-qa');
const saveBtn = document.getElementById('save-qa');

function addQAItem(keywords = '', response = '', index) {
    const id = index !== undefined ? index : qaList.children.length;
    const itemDiv = document.createElement('div');
    itemDiv.className = 'qa-item';
    itemDiv.id = `qa-item-${id}`;
    itemDiv.innerHTML = `
        <button class="remove-btn" onclick="removeQAItem('${itemDiv.id}')">Remover</button>
        <label for="q-${id}">Palavras-Chave (Separadas por vírgula, ex: oi,ola,bom dia):</label>
        <input type="text" id="q-${id}" value="${keywords}" data-type="keywords">
        <label for="a-${id}">Resposta do Bot:</label>
        <textarea id="a-${id}" data-type="response">${response}</textarea>
    `;
    qaList.appendChild(itemDiv);
}

window.removeQAItem = function(id) {
    document.getElementById(id).remove();
}

addBtn.addEventListener('click', () => addQAItem());

async function loadRules() {
    try {
        const response = await fetch('/api/qa/load');
        const rules = await response.json();
        
        qaList.innerHTML = '';
        rules.forEach((rule, index) => {
            addQAItem(rule.keywords, rule.response, index);
        });
    } catch (error) {
        alert('Erro ao carregar regras do servidor!');
    }
}

async function saveRules() {
    const rulesToSave = [];
    const items = qaList.querySelectorAll('.qa-item');

    items.forEach(item => {
        const keywordsInput = item.querySelector('[data-type="keywords"]');
        const responseTextarea = item.querySelector('[data-type="response"]');
        
        if (keywordsInput && responseTextarea) {
            rulesToSave.push({
                keywords: keywordsInput.value.trim(),
                response: responseTextarea.value.trim()
            });
        }
    });

    try {
        const response = await fetch('/api/qa/save', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(rulesToSave)
        });

        if (response.ok) {
            alert('Configurações salvas com sucesso! Lembre-se de Reiniciar o Bot na página de Status.');
        } else {
            alert('Falha ao salvar configurações no servidor.');
        }
    } catch (error) {
        alert('Erro de conexão ao tentar salvar as regras.');
    }
}

saveBtn.addEventListener('click', saveRules);

loadRules();