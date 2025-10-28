// public/app.js

const socket = io();

const btnIniciar = document.getElementById('iniciar-conexao');
const btnReiniciar = document.getElementById('reiniciar-conexao');
const statusSpan = document.getElementById('bot-status');
const mensagemStatus = document.getElementById('mensagem-status');
const qrcodeImg = document.getElementById('qrcode-image');

btnIniciar.addEventListener('click', () => {
    statusSpan.textContent = 'CONECTANDO...';
    statusSpan.className = 'conectando';
    mensagemStatus.textContent = 'Solicitando QR Code...';
    btnIniciar.disabled = true;
    btnReiniciar.style.display = 'none';
    qrcodeImg.style.display = 'none';
    
    socket.emit('start-whatsapp');
});

btnReiniciar.addEventListener('click', () => {
    statusSpan.textContent = 'REINICIANDO...';
    statusSpan.className = 'conectando';
    mensagemStatus.textContent = 'Enviando comando de reinício para o servidor...';
    btnIniciar.disabled = true;
    btnReiniciar.style.display = 'none';
    qrcodeImg.style.display = 'none';

    socket.emit('restart-whatsapp');
});

socket.on('qrcode', (qrCode) => {
    qrcodeImg.src = 'data:image/png;base64,' + qrCode;
    qrcodeImg.style.display = 'block';
    
    statusSpan.textContent = 'AGUARDANDO SCAN';
    statusSpan.className = 'aguardando-scan';
    mensagemStatus.textContent = 'Escaneie o QR Code acima com seu WhatsApp (Aparelhos Conectados).';
    btnReiniciar.style.display = 'inline-block';
});

socket.on('ready', (message) => {
    statusSpan.textContent = 'CONECTADO';
    statusSpan.className = 'conectado';
    mensagemStatus.textContent = message;
    qrcodeImg.style.display = 'none';
    btnIniciar.style.display = 'none';
    btnReiniciar.style.display = 'inline-block';
});

socket.on('desconectado', (reason) => {
    statusSpan.textContent = 'DESCONECTADO';
    statusSpan.className = '';
    mensagemStatus.textContent = `A sessão foi desconectada. Motivo: ${reason}`;
    btnIniciar.disabled = false;
    btnIniciar.style.display = 'block';
    btnReiniciar.style.display = 'none';
    qrcodeImg.style.display = 'none';
});