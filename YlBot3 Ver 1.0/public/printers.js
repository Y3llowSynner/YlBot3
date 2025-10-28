// public/printers.js

const autoPrintCheckbox = document.getElementById('auto-print-checkbox');
const savePrintConfigBtn = document.getElementById('save-print-config');

const STORAGE_KEY = 'ylbot_auto_print_enabled';

function loadConfig() {
    const isEnabled = localStorage.getItem(STORAGE_KEY) === 'true';
    autoPrintCheckbox.checked = isEnabled;
}

function saveConfig() {
    localStorage.setItem(STORAGE_KEY, autoPrintCheckbox.checked);
    alert('Configuração de impressão salva!');
}

savePrintConfigBtn.addEventListener('click', saveConfig);

loadConfig();