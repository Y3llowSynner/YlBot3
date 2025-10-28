// server.js

const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);

const { Server } = require("socket.io");
const io = new Server(server);

const { Client, LocalAuth } = require('whatsapp-web.js');
const node_qrcode = require('qrcode');

const sqlite3 = require('sqlite3').verbose();

const port = 3000;

let client = null; 

// CONFIGURAÇÃO DO BANCO DE DADOS SQLITE
const db = new sqlite3.Database('./orders.db', (err) => {
    if (err) {
        return console.error(err.message);
    }
    // Tabela de ordens
    db.run(`CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client TEXT,
        chatId TEXT,
        items TEXT, 
        total REAL,
        status TEXT,
        timestamp TEXT
    )`);
});

let qaRules = [
    {
        keywords: "oi,ola,bom dia,boa tarde",
        response: "Olá! Eu sou o assistente de pedidos. Para ver o cardápio digite *CARDAPIO*."
    }
];

let menuItems = [
    { id: 1, name: "Refrigerante Lata", price: 5.00 },
    { id: 2, name: "Sanduíche X-Tudo", price: 18.50 },
    { id: 3, name: "Batata Frita G", price: 12.00 }
];

let userCarts = {}; 

app.use(express.json());
app.use(express.static(__dirname + '/public'));

// ROTAS HTML
app.get('/', (req, res) => { res.sendFile(__dirname + '/public/index.html'); });
app.get('/config', (req, res) => { res.sendFile(__dirname + '/public/config.html'); });
app.get('/menu', (req, res) => { res.sendFile(__dirname + '/public/menu.html'); });
app.get('/orders', (req, res) => { res.sendFile(__dirname + '/public/orders.html'); });
app.get('/printers', (req, res) => { res.sendFile(__dirname + '/public/printers.html'); });


// ROTAS API: Q&A
app.get('/api/qa/load', (req, res) => { res.json(qaRules); });
app.post('/api/qa/save', (req, res) => { qaRules = req.body; res.status(200).send({ message: 'Regras de Q&A salvas.' }); });


// ROTAS API: CARDÁPIO
app.get('/api/menu/load', (req, res) => { res.json(menuItems); });
app.post('/api/menu/save', (req, res) => {
    menuItems = req.body.map((item, index) => ({ ...item, id: index + 1 }));
    res.status(200).send({ message: 'Cardápio salvo com sucesso.' });
});


// ROTAS API: ORDENS (SQLITE)
app.get('/api/orders/load', (req, res) => {
    const sql = 'SELECT * FROM orders ORDER BY id DESC';
    db.all(sql, [], (err, rows) => {
        if (err) { res.status(500).json({ error: err.message }); return; }
        const formattedRows = rows.map(row => ({ ...row, items: JSON.parse(row.items) }));
        res.json(formattedRows);
    });
});

app.post('/api/orders/complete', (req, res) => {
    const { orderId } = req.body;
    const sql = `UPDATE orders SET status = 'CONCLUÍDO' WHERE id = ?`;
    db.run(sql, [orderId], function(err) {
        if (err) { res.status(500).json({ error: 'Erro ao atualizar pedido: ' + err.message }); return; }
        if (this.changes === 0) { res.status(404).json({ message: 'Pedido não encontrado.' }); return; }
        io.emit('orders-update'); 
        res.status(200).json({ message: `Pedido ${orderId} marcado como CONCLUÍDO.` });
    });
});


// LÓGICA DO SOCKET.IO E WHATSAPP-WEB.JS
io.on('connection', (socket) => {
    
    // CORREÇÃO DE SINCRONIZAÇÃO DE STATUS: Envia o estado imediatamente
    if (client) {
        socket.emit('ready', 'YlBot Conectado e Operacional!');
    } else {
        socket.emit('desconectado', 'Pressione "Conectar WhatsApp" para iniciar.');
    }
    
    const initializeClient = () => {
        if (client) {
            client.destroy();
        }

        client = new Client({
            authStrategy: new LocalAuth({ clientId: "ylbot-sessao-v3" }),
            puppeteer: {
                args: [
                    '--no-sandbox', 
                    '--disable-setuid-sandbox'
                ],
            }
        });

        client.on('qr', (qr) => {
            node_qrcode.toDataURL(qr, (err, url) => {
                if (err) { return; }
                const base64Data = url.replace('data:image/png;base64,', "");
                io.emit('qrcode', base64Data); 
            });
        });
        
        client.on('ready', () => {
            io.emit('ready', 'YlBot Conectado e Operacional!'); 
            io.emit('orders-update'); 
        });
        
        client.on('auth_failure', msg => {
            io.emit('desconectado', `Falha na autenticação: ${msg}`);
        });

        client.on('disconnected', (reason) => {
            io.emit('desconectado', `Desconectado. Motivo: ${reason}`);
            client = null;
        });
        
        
        client.on('message', async (message) => {
            // BLOCO TRY...CATCH PARA PREVENIR CRASHES
            try { 
                const userMessage = message.body.toLowerCase().trim();
                const chatId = message.from;
                let responded = false;

                
                if (userMessage === 'cardapio') {
                    let menuText = "🛒 *NOSSO CARDÁPIO:*\n\n";
                    menuItems.forEach(item => {
                        menuText += `*${item.id}.* ${item.name} (R$ ${item.price.toFixed(2).replace('.', ',')})\n`;
                    });
                    menuText += "\nPara adicionar um item, digite o *número do item* (ex: 2) ou *2x3* para 3 Sanduíches.\nPara *FINALIZAR* o pedido, digite: *FECHAR PEDIDO*.";
                    message.reply(menuText);
                    responded = true;
                } 
                else if (userMessage === 'ver carrinho') {
                    const cart = userCarts[chatId] || [];
                    if (cart.length === 0) {
                        message.reply("Seu carrinho está vazio.");
                    } else {
                        let total = 0;
                        let cartText = "🛍️ *SEU CARRINHO:*\n";
                        cart.forEach(item => {
                            const subtotal = item.price * item.quantity;
                            total += subtotal;
                            cartText += `${item.quantity}x ${item.name} (R$ ${item.price.toFixed(2).replace('.', ',')}) = R$ ${subtotal.toFixed(2).replace('.', ',')}\n`;
                        });
                        cartText += `\n*TOTAL: R$ ${total.toFixed(2).replace('.', ',')}*`;
                        cartText += "\n\nPara adicionar mais itens, digite o número do item. Para fechar, digite *FECHAR PEDIDO*.";
                        message.reply(cartText);
                    }
                    responded = true;
                }
                else if (userMessage === 'fechar pedido') {
                    const cart = userCarts[chatId];
                    if (!cart || cart.length === 0) {
                        message.reply("Seu carrinho está vazio. Não é possível fechar o pedido.");
                    } else {
                        const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
                        const contact = await message.getContact(); 
                        const clientName = contact.pushname || contact.id._serialized;
                        
                        const newOrder = {
                            client: clientName, 
                            chatId: chatId,
                            items: JSON.stringify(cart), 
                            total: total,
                            status: 'PENDENTE',
                            timestamp: new Date().toISOString()
                        };

                        const sql = `INSERT INTO orders (client, chatId, items, total, status, timestamp) VALUES (?, ?, ?, ?, ?, ?)`;
                        db.run(sql, [newOrder.client, newOrder.chatId, newOrder.items, newOrder.total, newOrder.status, newOrder.timestamp], function(err) {
                            if (err) {
                                console.log("Erro ao salvar pedido no DB:", err.message);
                                message.reply("Houve um erro interno ao processar seu pedido. Tente novamente mais tarde.");
                                return;
                            }
                            delete userCarts[chatId]; 
                            let confirmation = `✅ *PEDIDO RECEBIDO!* (Nº ${this.lastID})\n`;
                            confirmation += `Total: R$ ${total.toFixed(2).replace('.', ',')}\n`;
                            confirmation += "Agradecemos seu pedido. Aguarde a confirmação de nossa equipe!";
                            message.reply(confirmation);
                            io.emit('orders-update'); 
                        });
                    }
                    responded = true;
                }
                
                else if (!responded) {
                    const match = userMessage.match(/^(\d+)(?:x(\d+))?$/); 
                    
                    if (match) {
                        const itemId = parseInt(match[1]);
                        const quantity = parseInt(match[2] || 1);
                        const item = menuItems.find(i => i.id === itemId);

                        if (item) {
                            if (!userCarts[chatId]) { userCarts[chatId] = []; }

                            const cartItemIndex = userCarts[chatId].findIndex(i => i.id === itemId);

                            if (cartItemIndex > -1) { userCarts[chatId][cartItemIndex].quantity += quantity; } 
                            else { userCarts[chatId].push({ ...item, quantity: quantity }); }

                            message.reply(`"${quantity}x ${item.name}" adicionado(s) ao carrinho! Digite *VER CARRINHO* ou *FECHAR PEDIDO*.`);
                            responded = true;
                        } else {
                            message.reply(`Item com o número ${itemId} não encontrado no cardápio. Digite *CARDAPIO* para ver as opções.`);
                            responded = true;
                        }
                    }
                }

                
                if (!responded) {
                    const userMsgLower = message.body.toLowerCase().trim();
                    for (const rule of qaRules) {
                        const keywordsArray = rule.keywords.toLowerCase().split(',').map(k => k.trim()).filter(k => k.length > 0);
                        
                        for (const keyword of keywordsArray) {
                            if (userMsgLower.includes(keyword)) {
                                message.reply(rule.response);
                                responded = true;
                                break;
                            }
                        }
                        if (responded) break;
                    }
                }
            } catch (error) {
                console.error("ERRO FATAL AO PROCESSAR MENSAGEM (O bot permaneceu ligado):", error);
                if (message.reply) {
                    message.reply("Desculpe, houve um erro interno ao processar sua solicitação. Tente novamente ou entre em contato com o suporte.");
                }
            }
        });

        client.initialize();
    };

    socket.on('start-whatsapp', initializeClient);
    socket.on('restart-whatsapp', initializeClient);

    socket.on('disconnect-whatsapp', () => {
        if (client) {
            client.destroy();
            client = null;
            io.emit('desconectado', 'Bot desligado manualmente.');
        }
    });

    socket.on('disconnect', () => {
    });
});

server.listen(port, () => {
});
app.get('/api/status', (req, res) => {

    const isConnected = client !== null;
    res.json({ 
        connected: isConnected,
        message: isConnected ? 'YlBot Conectado e Operacional!' : 'Bot Desconectado. Pressione "Conectar WhatsApp" para iniciar.'
    });
});