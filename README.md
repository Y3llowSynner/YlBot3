🚀 YlBot | Sistema Completo de Automação e Gestão de Pedidos para WhatsApp
Este projeto é uma solução full-stack desenvolvida em Node.js com o objetivo de automatizar completamente o processo de atendimento e recebimento de pedidos para pequenos e médios negócios através do WhatsApp. Ele combina um chatbot robusto com um Painel de Administração (Dashboard) em tempo real, garantindo eficiência, estabilidade e rastreabilidade total das operações.
🎯 Funcionalidades e Escopo do Projeto
O YlBot é dividido em duas áreas principais: o Bot (Back-end), responsável pelo atendimento e processamento da lógica, e o Dashboard (Front-end), responsável pela gestão e visualização.
1. 🤖 Back-end: O Chatbot e o Servidor (server.js)
Desenvolvido em Node.js com as bibliotecas whatsapp-web.js, Express e Socket.IO.
Módulo	Função	Detalhamento
Automação de Pedidos	Recebe e processa comandos de clientes.	O bot reconhece comandos como CARDAPIO, VER CARRINHO e FECHAR PEDIDO.
Lógica de Carrinho	Gerencia itens temporários por cliente.	Usa um objeto userCarts para armazenar o carrinho de cada usuário (identificado pelo chatId) de forma temporária até a finalização do pedido.
Adição Rápida	Simplifica a inclusão de produtos.	Permite a adição de itens por ID (1) ou com quantidade (1x3), agilizando a experiência do usuário.
Q&A Inteligente	Respostas automáticas a perguntas frequentes.	Processa mensagens usando uma lista de palavras-chave (qaRules), como "oi", "entrega", etc., respondendo automaticamente com mensagens pré-configuradas.
Tratamento de Erros	Garante a continuidade do serviço.	O uso do bloco try...catch no client.on('message') impede que erros em mensagens malformadas causem o desligamento (crash) do bot, mantendo a operação ininterrupta.
Persistência de Sessão	Utiliza LocalAuth do whatsapp-web.js para manter a sessão ativa, evitando a leitura repetida do QR Code após o primeiro login.	
2. 🗄️ Persistência de Dados (SQLite)
O projeto utiliza o SQLite como banco de dados leve e eficiente para persistir as informações críticas, garantindo que o estado do sistema seja mantido entre reinicializações.
Dado Persistido	Função	Detalhamento
Ordens (orders)	Armazena todos os pedidos finalizados.	Guarda informações como nome do cliente, itens comprados (em formato JSON), valor total, status (PENDENTE/CONCLUÍDO) e timestamp da criação.
Cardápio (menuItems)	Catálogo de produtos e preços.	Mantém o cardápio atualizado e editável via Dashboard, permitindo ao bot responder às consultas de CARDAPIO.
Regras Q&A (qaRules)	Configurações de respostas automáticas.	Armazena as regras de perguntas e respostas para fácil edição e manutenção.
3. 🖥️ Front-end: Dashboard de Gestão
Interface Web desenvolvida em HTML, CSS e JavaScript puro, utilizando o Socket.IO para comunicação em tempo real e APIs REST para sincronização de dados.
Módulo do Dashboard	Função	Detalhamento
Status de Conexão	Monitora e sincroniza o estado do bot.	O front-end utiliza o Socket.IO para eventos em tempo real (QR Code, Ready) e uma verificação API a cada 3 segundos (/api/status) para garantir que o status exibido esteja sempre correto, mesmo após recarregar a página.
Gestão de Ordens	Visualização e processamento dos pedidos.	Exibe todos os pedidos recebidos do SQLite. Permite marcar pedidos como CONCLUÍDO (atualizando o DB) e dispara o evento orders-update via Socket.IO para atualizar todas as abas abertas.
Comandas e Relatórios	Funcionalidades de impressão.	Permite Imprimir Comandas individuais (formatadas para impressoras térmicas via navegador) e Gerar Relatórios de pedidos por um período selecionado.
Configuração	Gerenciamento de conteúdo.	Painéis dedicados para adicionar/editar/remover itens do Cardápio e Regras de Perguntas e Respostas (Q&A), salvando as alterações diretamente no servidor e no DB.
Controle de Impressão	Painel para gerenciamento de impressoras.	Permite habilitar ou desabilitar a impressão automática de novas comandas, armazenando a preferência no Local Storage do navegador.
________________________________________
🛠️ Stack Tecnológica
Componente	Tecnologia	Uso Principal
Servidor Principal	Node.js com Express	Lógica de Back-end, Rotas REST e Servidor HTTP.
Chatbot Core	whatsapp-web.js	Interface não oficial com o WhatsApp Web, responsável pelo envio/recebimento de mensagens.
Comunicação Real-Time	Socket.IO	Usado para enviar o QR Code, o status de READY e o sinal de orders-update do servidor para o Dashboard instantaneamente.
Banco de Dados	SQLite (sqlite3)	Armazenamento persistente de pedidos, cardápio e regras de Q&A.
Dashboard	HTML5, CSS3, JavaScript	Interface de usuário (Front-end) responsiva e funcional.
________________________________________
✅ Conclusão
O YlBot é um exemplo robusto de como integrar a automação do WhatsApp em um fluxo de trabalho de negócios, fornecendo uma base sólida para qualquer aplicação que exija comunicação estável e gestão de dados em tempo real.

