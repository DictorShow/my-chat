const http = require('http');
const fs = require('fs');
const path = require('path');

// хранилище сообщений
let messages = [];
const MESSAGES_FILE = './messages.json';

// хранилище пользователей
let users = [];
const USERS_FILE = './users.json';

// Загрузка сообщений
if (fs.existsSync(MESSAGES_FILE)) {
    try {
        const data = fs.readFileSync(MESSAGES_FILE, 'utf8');
        messages = JSON.parse(data);
        console.log(`📀 Загружено ${messages.length} сообщений`);
    } catch(e) {
        console.log('⚠️ Не удалось загрузить файл сообщений, создаю новый');
        messages = [];
    }
}

// Загрузка пользователей
if (fs.existsSync(USERS_FILE)) {
    try {
        const data = fs.readFileSync(USERS_FILE, 'utf8');
        users = JSON.parse(data);
        console.log(`👥 Загружено ${users.length} пользователей`);
    } catch(e) {
        console.log('⚠️ Не удалось загрузить файл пользователей, создаю новый');
        users = [];
    }
}

// сохранение сообщений
function saveMessages() {
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
}

// сохранение пользователей
function saveUsers() {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Генерация сессии
function generateSession() {
    return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

// Получение сессии из cookies
function getSessionFromCookies(req) {
    const cookies = req.headers.cookie;
    if (cookies) {
        const match = cookies.match(/session=([^;]+)/);
        if (match) return match[1];
    }
    return null;
}

// Страница входа/регистрации
const LOGIN_PAGE = `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Вход в чат</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background: #e5ddd5;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
        }

        .auth-container {
            background: white;
            border-radius: 12px;
            padding: 32px;
            width: 100%;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }

        .auth-header {
            text-align: center;
            margin-bottom: 28px;
        }

        .auth-header h1 {
            color: #075e54;
            font-size: 24px;
            margin-bottom: 8px;
        }

        .auth-header p {
            color: #667781;
            font-size: 14px;
        }

        .tab-buttons {
            display: flex;
            gap: 10px;
            margin-bottom: 24px;
            border-bottom: 2px solid #e0e0e0;
        }

        .tab-btn {
            flex: 1;
            padding: 10px;
            background: none;
            border: none;
            font-size: 16px;
            cursor: pointer;
            color: #667781;
            transition: all 0.2s;
        }

        .tab-btn.active {
            color: #075e54;
            border-bottom: 2px solid #075e54;
            margin-bottom: -2px;
        }

        .auth-form {
            display: flex;
            flex-direction: column;
            gap: 16px;
        }

        .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .form-group label {
            font-size: 13px;
            color: #667781;
            font-weight: 500;
        }

        .form-group input {
            padding: 12px;
            border: 1px solid #ddd;
            border-radius: 8px;
            font-size: 14px;
            outline: none;
            transition: border-color 0.2s;
        }

        .form-group input:focus {
            border-color: #075e54;
        }

        .auth-btn {
            background: #075e54;
            color: white;
            border: none;
            padding: 12px;
            border-radius: 24px;
            font-size: 16px;
            font-weight: 500;
            cursor: pointer;
            margin-top: 8px;
        }

        .auth-btn:hover {
            background: #054a42;
        }

        .error-msg {
            background: #fde7e9;
            color: #e74c3c;
            padding: 10px;
            border-radius: 8px;
            font-size: 13px;
            text-align: center;
        }

        .hidden {
            display: none;
        }
    </style>
</head>
<body>
    <div class="auth-container">
        <div class="auth-header">
            <h1>💬 Простой чат</h1>
            <p>Войдите или создайте аккаунт</p>
        </div>

        <div class="tab-buttons">
            <button class="tab-btn active" onclick="switchTab('login')">Вход</button>
            <button class="tab-btn" onclick="switchTab('register')">Регистрация</button>
        </div>

        <div id="loginForm" class="auth-form">
            <div class="form-group">
                <label>Имя пользователя</label>
                <input type="text" id="loginUsername" placeholder="Введите имя">
            </div>
            <div class="form-group">
                <label>Пароль</label>
                <input type="password" id="loginPassword" placeholder="Введите пароль">
            </div>
            <button class="auth-btn" onclick="login()">Войти</button>
            <div id="loginError" class="error-msg hidden"></div>
        </div>

        <div id="registerForm" class="auth-form hidden">
            <div class="form-group">
                <label>Имя пользователя</label>
                <input type="text" id="regUsername" placeholder="От 3 до 20 символов">
            </div>
            <div class="form-group">
                <label>Пароль</label>
                <input type="password" id="regPassword" placeholder="От 4 символов">
            </div>
            <div class="form-group">
                <label>Подтверждение пароля</label>
                <input type="password" id="regConfirm" placeholder="Повторите пароль">
            </div>
            <button class="auth-btn" onclick="register()">Зарегистрироваться</button>
            <div id="regError" class="error-msg hidden"></div>
        </div>
    </div>

    <script>
        function switchTab(tab) {
            const loginForm = document.getElementById('loginForm');
            const registerForm = document.getElementById('registerForm');
            const tabs = document.querySelectorAll('.tab-btn');

            if (tab === 'login') {
                loginForm.classList.remove('hidden');
                registerForm.classList.add('hidden');
                tabs[0].classList.add('active');
                tabs[1].classList.remove('active');
            } else {
                loginForm.classList.add('hidden');
                registerForm.classList.add('hidden');
                tabs[0].classList.remove('active');
                tabs[1].classList.add('active');
                registerForm.classList.remove('hidden');
            }
        }

        async function login() {
            const username = document.getElementById('loginUsername').value.trim();
            const password = document.getElementById('loginPassword').value;
            const errorDiv = document.getElementById('loginError');

            if (!username || !password) {
                errorDiv.textContent = 'Заполните все поля';
                errorDiv.classList.remove('hidden');
                return;
            }

            try {
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });

                const data = await response.json();

                if (response.ok) {
                    document.cookie = \`session=\${data.session}; path=/\`;
                    window.location.href = '/chat';
                } else {
                    errorDiv.textContent = data.error || 'Ошибка входа';
                    errorDiv.classList.remove('hidden');
                }
            } catch(e) {
                errorDiv.textContent = 'Ошибка соединения';
                errorDiv.classList.remove('hidden');
            }
        }

        async function register() {
            const username = document.getElementById('regUsername').value.trim();
            const password = document.getElementById('regPassword').value;
            const confirm = document.getElementById('regConfirm').value;
            const errorDiv = document.getElementById('regError');

            if (!username || !password || !confirm) {
                errorDiv.textContent = 'Заполните все поля';
                errorDiv.classList.remove('hidden');
                return;
            }

            if (username.length < 3 || username.length > 20) {
                errorDiv.textContent = 'Имя должно быть от 3 до 20 символов';
                errorDiv.classList.remove('hidden');
                return;
            }

            if (password.length < 4) {
                errorDiv.textContent = 'Пароль должен быть не менее 4 символов';
                errorDiv.classList.remove('hidden');
                return;
            }

            if (password !== confirm) {
                errorDiv.textContent = 'Пароли не совпадают';
                errorDiv.classList.remove('hidden');
                return;
            }

            try {
                const response = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });

                const data = await response.json();

                if (response.ok) {
                    document.cookie = \`session=\${data.session}; path=/\`;
                    window.location.href = '/chat';
                } else {
                    errorDiv.textContent = data.error || 'Ошибка регистрации';
                    errorDiv.classList.remove('hidden');
                }
            } catch(e) {
                errorDiv.textContent = 'Ошибка соединения';
                errorDiv.classList.remove('hidden');
            }
        }

        function getCookie(name) {
            const value = \`; \${document.cookie}\`;
            const parts = value.split(\`; \${name}=\`);
            if (parts.length === 2) return parts.pop().split(';').shift();
        }

        const session = getCookie('session');
        if (session) {
            fetch('/api/check-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session })
            }).then(res => res.json()).then(data => {
                if (data.valid) window.location.href = '/chat';
            });
        }
    </script>
</body>
</html>`;

// Страница чата (только для авторизованных)
function getChatPage(username) {
    return `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Чат - ${username}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background: #e5ddd5;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            height: 100vh;
            display: flex;
            flex-direction: column;
        }

        .chat-header {
            background: #075e54;
            color: white;
            padding: 12px 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            box-shadow: 0 1px 2px rgba(0,0,0,0.1);
            flex-shrink: 0;
        }

        .chat-header h1 {
            font-size: 18px;
            font-weight: 500;
        }

        .user-info {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .username-badge {
            background: rgba(255,255,255,0.2);
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 13px;
        }

        .logout-btn, .refresh-btn {
            background: rgba(255,255,255,0.15);
            border: none;
            color: white;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 13px;
            cursor: pointer;
            transition: background 0.2s;
        }

        .logout-btn:hover, .refresh-btn:hover {
            background: rgba(255,255,255,0.25);
        }

        /* Центрирование сообщений */
        .chat-main {
            flex: 1;
            overflow-y: auto;
            padding: 20px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            align-items: center;
        }

        /* Контейнер для сообщений с максимальной шириной */
        .messages-container {
            width: 100%;
            max-width: 800px;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .message {
            display: flex;
            flex-direction: column;
            max-width: 70%;
            animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(5px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .message-own {
            align-self: flex-end;
        }

        .message-other {
            align-self: flex-start;
        }

        .message-bubble {
            padding: 10px 14px;
            border-radius: 18px;
            word-wrap: break-word;
            font-size: 14px;
            line-height: 1.4;
            position: relative;
        }

        .message-own .message-bubble {
            background: #dcf8c5;
            color: #111;
            border-bottom-right-radius: 4px;
        }

        .message-other .message-bubble {
            background: white;
            color: #111;
            border-bottom-left-radius: 4px;
            box-shadow: 0 1px 0.5px rgba(0,0,0,0.1);
        }

        .message-info {
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 4px 8px 0;
            font-size: 11px;
            color: #667781;
        }

        .message-author {
            font-weight: 500;
        }

        .message-time {
            font-size: 10px;
        }

        .delete-btn {
            background: none;
            border: none;
            color: #667781;
            cursor: pointer;
            font-size: 12px;
            padding: 0 4px;
            opacity: 0;
            transition: opacity 0.2s;
        }

        .message:hover .delete-btn {
            opacity: 1;
        }

        .delete-btn:hover {
            color: #e74c3c;
        }

        .replies {
            margin-top: 6px;
            padding-left: 12px;
            border-left: 2px solid #dcf8c5;
        }

        .reply-toggle {
            font-size: 11px;
            color: #075e54;
            cursor: pointer;
            margin-top: 4px;
            display: inline-block;
        }

        .reply {
            background: #f5f5f5;
            border-radius: 12px;
            padding: 8px 12px;
            margin-top: 6px;
            font-size: 12px;
        }

        .reply-author {
            font-weight: 600;
            font-size: 11px;
            color: #075e54;
            margin-bottom: 4px;
        }

        .reply-text {
            color: #333;
        }

        .reply-delete {
            background: none;
            border: none;
            color: #999;
            font-size: 10px;
            cursor: pointer;
            margin-left: 8px;
        }

        .reply-delete:hover {
            color: #e74c3c;
        }

        .add-reply {
            display: flex;
            gap: 6px;
            margin-top: 8px;
            align-items: center;
            flex-wrap: wrap;
        }

        .reply-input {
            flex: 1;
            padding: 6px 10px;
            border: 1px solid #ddd;
            border-radius: 16px;
            font-size: 12px;
            outline: none;
        }

        .reply-submit {
            background: #075e54;
            color: white;
            border: none;
            padding: 6px 12px;
            border-radius: 16px;
            font-size: 11px;
            cursor: pointer;
        }

        .chat-input-area {
            background: #f0f0f0;
            padding: 12px 16px;
            display: flex;
            gap: 10px;
            align-items: center;
            border-top: 1px solid #ddd;
            flex-shrink: 0;
            justify-content: center;
        }

        .input-container {
            width: 100%;
            max-width: 800px;
            display: flex;
            gap: 10px;
            align-items: center;
        }

        .message-input {
            flex: 1;
            padding: 10px 14px;
            border: none;
            border-radius: 24px;
            font-size: 14px;
            font-family: inherit;
            outline: none;
            background: white;
            resize: none;
            max-height: 100px;
        }

        .send-btn {
            background: #075e54;
            border: none;
            color: white;
            padding: 10px 20px;
            border-radius: 24px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
        }

        .empty-chat {
            text-align: center;
            color: #667781;
            padding: 40px;
            font-size: 14px;
        }

        .toast {
            position: fixed;
            bottom: 80px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 8px 16px;
            border-radius: 24px;
            font-size: 13px;
            z-index: 100;
            animation: fadeOut 2s forwards;
            pointer-events: none;
        }

        @keyframes fadeOut {
            0% { opacity: 1; }
            70% { opacity: 1; }
            100% { opacity: 0; visibility: hidden; }
        }

        @media (max-width: 600px) {
            .message {
                max-width: 85%;
            }
            .messages-container {
                max-width: 100%;
            }
        }
    </style>
</head>
<body>
    <div class="chat-header">
        <h1>💬 Простой чат</h1>
        <div class="user-info">
            <span class="username-badge">👤 ${username}</span>
            <button id="refreshBtn" class="refresh-btn">⟳ Обновить</button>
            <button id="logoutBtn" class="logout-btn">🚪 Выйти</button>
        </div>
    </div>

    <div class="chat-main" id="chatMain">
        <div class="messages-container" id="messagesContainer">
            <div class="empty-chat">Загрузка...</div>
        </div>
    </div>

    <div class="chat-input-area">
        <div class="input-container">
            <textarea
                id="messageInput"
                class="message-input"
                placeholder="Введите сообщение..."
                rows="1"
                maxlength="500"
            ></textarea>
            <button id="sendBtn" class="send-btn">Отправить</button>
        </div>
    </div>

    <script>
        const API = '/api/messages';
        const currentUser = '${username}';

        let messages = [];
        let openReplies = new Set();

        function getCookie(name) {
            const value = \`; \${document.cookie}\`;
            const parts = value.split(\`; \${name}=\`);
            if (parts.length === 2) return parts.pop().split(';').shift();
            return null;
        }

        async function loadMessages() {
            try {
                const response = await fetch(API);
                if (!response.ok) throw new Error();
                const data = await response.json();
                messages = data.messages || [];
                renderMessages();
                return true;
            } catch (error) {
                const container = document.getElementById('messagesContainer');
                if (container) {
                    container.innerHTML = '<div class="empty-chat">⚠️ Ошибка загрузки</div>';
                }
                return false;
            }
        }

        function renderMessages() {
            const container = document.getElementById('messagesContainer');

            if (messages.length === 0) {
                container.innerHTML = '<div class="empty-chat">💬 Нет сообщений. Напишите что-нибудь!</div>';
                return;
            }

            const wasAtBottom = isScrolledToBottom();

            container.innerHTML = messages.map(msg => {
                const replies = msg.comments || [];
                const isOpen = openReplies.has(msg.id);
                const isOwn = msg.author === currentUser;

                return \`
                    <div class="message \${isOwn ? 'message-own' : 'message-other'}" data-id="\${msg.id}">
                        <div class="message-bubble">
                            \${escapeHtml(msg.text)}
                        </div>
                        <div class="message-info">
                            <span class="message-author">\${escapeHtml(msg.author)}</span>
                            <span class="message-time">\${formatDate(msg.createdAt)}</span>
                            \${isOwn ? \`<button class="delete-btn" onclick="deleteMessage(\${msg.id})">🗑️</button>\` : ''}
                        </div>
                        <div class="replies">
                            <span class="reply-toggle" onclick="toggleReplies(\${msg.id})">
                                💬 Ответы (\${replies.length}) \${isOpen ? '▲' : '▼'}
                            </span>
                            \${isOpen ? \`
                                <div>
                                    \${replies.map(r => \`
                                        <div class="reply">
                                            <div class="reply-author">
                                                \${escapeHtml(r.author)}
                                                \${r.author === currentUser ? \`<button class="reply-delete" onclick="deleteReply(\${msg.id}, \${r.id})">🗑️</button>\` : ''}
                                            </div>
                                            <div class="reply-text">\${escapeHtml(r.text)}</div>
                                            <div class="message-time" style="margin-top: 4px;">\${formatDate(r.createdAt)}</div>
                                        </div>
                                    \`).join('')}
                                    <div class="add-reply">
                                        <input type="text" class="reply-input" id="replyText_\${msg.id}" placeholder="Написать ответ...">
                                        <button class="reply-submit" onclick="addReply(\${msg.id})">Ответить</button>
                                    </div>
                                </div>
                            \` : ''}
                        </div>
                    </div>
                \`;
            }).join('');

            if (wasAtBottom) {
                scrollToBottom();
            }
        }

        function isScrolledToBottom() {
            const chatMain = document.getElementById('chatMain');
            return chatMain.scrollHeight - chatMain.scrollTop <= chatMain.clientHeight + 50;
        }

        function scrollToBottom() {
            const chatMain = document.getElementById('chatMain');
            chatMain.scrollTop = chatMain.scrollHeight;
        }

        async function addReply(messageId) {
            const text = document.getElementById(\`replyText_\${messageId}\`).value;

            if (!text.trim()) {
                showToast('Введите текст ответа');
                return;
            }

            try {
                const session = getCookie('session');
                const response = await fetch(\`\${API}/\${messageId}/comments\`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text, session })
                });

                if (response.ok) {
                    showToast('Ответ добавлен');
                    await loadMessages();
                    openReplies.add(messageId);
                    const input = document.getElementById(\`replyText_\${messageId}\`);
                    if (input) input.value = '';
                } else {
                    const data = await response.json();
                    showToast(data.error || 'Ошибка');
                }
            } catch(e) {
                showToast('Ошибка');
            }
        }

        async function deleteReply(messageId, replyId) {
            if (!confirm('Удалить ответ?')) return;
            try {
                const session = getCookie('session');
                const response = await fetch(\`\${API}/\${messageId}/comments/\${replyId}\`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ session })
                });
                if (response.ok) {
                    showToast('Ответ удалён');
                    await loadMessages();
                    openReplies.add(messageId);
                } else {
                    const data = await response.json();
                    showToast(data.error || 'Нельзя удалить чужой ответ');
                }
            } catch(e) {
                showToast('Ошибка');
            }
        }

        async function sendMessage() {
            const input = document.getElementById('messageInput');
            const text = input.value;

            if (!text.trim()) {
                showToast('Введите сообщение');
                return;
            }

            const btn = document.getElementById('sendBtn');
            btn.disabled = true;
            btn.textContent = 'Отправка...';

            try {
                const session = getCookie('session');
                const response = await fetch(API, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text, session })
                });

                if (response.ok) {
                    showToast('Сообщение отправлено');
                    input.value = '';
                    input.style.height = 'auto';
                    await loadMessages();
                    scrollToBottom();
                } else {
                    const data = await response.json();
                    showToast(data.error || 'Ошибка');
                }
            } catch(e) {
                showToast('Ошибка отправки');
            } finally {
                btn.disabled = false;
                btn.textContent = 'Отправить';
                input.focus();
            }
        }

        async function deleteMessage(id) {
            if (!confirm('Удалить сообщение?')) return;
            try {
                const session = getCookie('session');
                const response = await fetch(\`\${API}/\${id}\`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ session })
                });
                if (response.ok) {
                    showToast('Сообщение удалено');
                    await loadMessages();
                } else {
                    const data = await response.json();
                    showToast(data.error || 'Нельзя удалить чужое сообщение');
                }
            } catch(e) {
                showToast('Ошибка');
            }
        }

        function toggleReplies(id) {
            if (openReplies.has(id)) openReplies.delete(id);
            else openReplies.add(id);
            renderMessages();
        }

        function formatDate(dateStr) {
            const date = new Date(dateStr);
            const now = new Date();
            const diff = now - date;

            if (diff < 60000) return 'только что';
            if (diff < 3600000) return Math.floor(diff / 60000) + ' мин';
            if (diff < 86400000) return Math.floor(diff / 3600000) + ' ч';
            return date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        }

        function escapeHtml(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        function showToast(msg) {
            const toast = document.createElement('div');
            toast.className = 'toast';
            toast.textContent = msg;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2000);
        }

        function logout() {
            document.cookie = 'session=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            window.location.href = '/';
        }

        const textarea = document.getElementById('messageInput');
        if (textarea) {
            textarea.addEventListener('input', function() {
                this.style.height = 'auto';
                this.style.height = Math.min(this.scrollHeight, 100) + 'px';
            });
            textarea.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                }
            });
        }

        loadMessages();
        document.getElementById('refreshBtn').onclick = () => loadMessages();
        document.getElementById('sendBtn').onclick = sendMessage;
        document.getElementById('logoutBtn').onclick = logout;
        textarea?.focus();
    </script>
</body>
</html>`;
}

// СОЗДАЕМ СЕРВЕР
function startServer(port) {
    const server = http.createServer((req, res) => {
        console.log(`${req.method} ${req.url}`);

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
            res.writeHead(200);
            res.end();
            return;
        }

        // Регистрация
        if (req.method === 'POST' && req.url === '/api/register') {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try {
                    const { username, password } = JSON.parse(body);

                    if (!username || !password) {
                        res.writeHead(400);
                        res.end(JSON.stringify({ error: 'Заполните все поля' }));
                        return;
                    }

                    if (username.length < 3 || username.length > 20) {
                        res.writeHead(400);
                        res.end(JSON.stringify({ error: 'Имя от 3 до 20 символов' }));
                        return;
                    }

                    if (password.length < 4) {
                        res.writeHead(400);
                        res.end(JSON.stringify({ error: 'Пароль не менее 4 символов' }));
                        return;
                    }

                    if (users.find(u => u.username === username)) {
                        res.writeHead(400);
                        res.end(JSON.stringify({ error: 'Пользователь уже существует' }));
                        return;
                    }

                    const session = generateSession();
                    users.push({
                        username,
                        password,
                        session
                    });
                    saveUsers();

                    res.writeHead(200);
                    res.end(JSON.stringify({ success: true, session }));
                } catch(e) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: 'Ошибка' }));
                }
            });
            return;
        }

        // Вход
        if (req.method === 'POST' && req.url === '/api/login') {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try {
                    const { username, password } = JSON.parse(body);
                    const user = users.find(u => u.username === username && u.password === password);

                    if (!user) {
                        res.writeHead(401);
                        res.end(JSON.stringify({ error: 'Неверное имя или пароль' }));
                        return;
                    }

                    const session = generateSession();
                    user.session = session;
                    saveUsers();

                    res.writeHead(200);
                    res.end(JSON.stringify({ success: true, session }));
                } catch(e) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: 'Ошибка' }));
                }
            });
            return;
        }

        // Проверка сессии
        if (req.method === 'POST' && req.url === '/api/check-session') {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try {
                    const { session } = JSON.parse(body);
                    const user = users.find(u => u.session === session);
                    res.writeHead(200);
                    res.end(JSON.stringify({ valid: !!user }));
                } catch(e) {
                    res.writeHead(200);
                    res.end(JSON.stringify({ valid: false }));
                }
            });
            return;
        }

        // Получение сообщений
        if (req.method === 'GET' && req.url === '/api/messages') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                messages: messages.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            }));
            return;
        }

        // Отправка сообщения
        if (req.method === 'POST' && req.url === '/api/messages') {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try {
                    const { text, session } = JSON.parse(body);
                    const user = users.find(u => u.session === session);

                    if (!user) {
                        res.writeHead(401);
                        res.end(JSON.stringify({ error: 'Не авторизован' }));
                        return;
                    }

                    if (!text || !text.trim()) {
                        res.writeHead(400);
                        res.end(JSON.stringify({ error: 'Текст обязателен' }));
                        return;
                    }

                    const newMessage = {
                        id: Date.now(),
                        author: user.username,
                        text: text.trim(),
                        createdAt: new Date().toISOString(),
                        comments: []
                    };
                    messages.unshift(newMessage);
                    if (messages.length > 500) messages = messages.slice(0, 500);
                    saveMessages();
                    res.writeHead(200);
                    res.end(JSON.stringify({ success: true }));
                } catch(e) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: 'Ошибка' }));
                }
            });
            return;
        }

        // Добавление комментария
        if (req.method === 'POST' && req.url.match(/\/api\/messages\/\d+\/comments/)) {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try {
                    const { text, session } = JSON.parse(body);
                    const user = users.find(u => u.session === session);

                    if (!user) {
                        res.writeHead(401);
                        res.end(JSON.stringify({ error: 'Не авторизован' }));
                        return;
                    }

                    const messageId = parseInt(req.url.split('/')[3]);
                    const message = messages.find(m => m.id === messageId);
                    if (!message) {
                        res.writeHead(404);
                        res.end(JSON.stringify({ error: 'Не найдено' }));
                        return;
                    }

                    if (!text || !text.trim()) {
                        res.writeHead(400);
                        res.end(JSON.stringify({ error: 'Текст комментария обязателен' }));
                        return;
                    }

                    if (!message.comments) message.comments = [];
                    const newComment = {
                        id: Date.now(),
                        author: user.username,
                        text: text.trim(),
                        createdAt: new Date().toISOString()
                    };
                    message.comments.unshift(newComment);
                    if (message.comments.length > 50) message.comments = message.comments.slice(0, 50);
                    saveMessages();
                    res.writeHead(200);
                    res.end(JSON.stringify({ success: true }));
                } catch(e) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: 'Ошибка' }));
                }
            });
            return;
        }

        // Удаление комментария
        if (req.method === 'DELETE' && req.url.match(/\/api\/messages\/\d+\/comments\/\d+/)) {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try {
                    const { session } = JSON.parse(body);
                    const user = users.find(u => u.session === session);

                    if (!user) {
                        res.writeHead(401);
                        res.end(JSON.stringify({ error: 'Не авторизован' }));
                        return;
                    }

                    const parts = req.url.split('/');
                    const messageId = parseInt(parts[3]);
                    const commentId = parseInt(parts[5]);
                    const message = messages.find(m => m.id === messageId);

                    if (message && message.comments) {
                        const comment = message.comments.find(c => c.id === commentId);
                        if (!comment) {
                            res.writeHead(404);
                            res.end(JSON.stringify({ error: 'Комментарий не найден' }));
                            return;
                        }

                        if (comment.author !== user.username) {
                            res.writeHead(403);
                            res.end(JSON.stringify({ error: 'Нельзя удалить чужой комментарий' }));
                            return;
                        }

                        const index = message.comments.findIndex(c => c.id === commentId);
                        if (index !== -1) {
                            message.comments.splice(index, 1);
                            saveMessages();
                            res.writeHead(200);
                            res.end(JSON.stringify({ success: true }));
                            return;
                        }
                    }
                    res.writeHead(404);
                    res.end(JSON.stringify({ error: 'Не найдено' }));
                } catch(e) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: 'Ошибка' }));
                }
            });
            return;
        }

        // Удаление сообщения
        if (req.method === 'DELETE' && req.url.match(/\/api\/messages\/(\d+)/)) {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => {
                try {
                    const { session } = JSON.parse(body);
                    const user = users.find(u => u.session === session);

                    if (!user) {
                        res.writeHead(401);
                        res.end(JSON.stringify({ error: 'Не авторизован' }));
                        return;
                    }

                    const id = parseInt(req.url.split('/')[3]);
                    const message = messages.find(m => m.id === id);

                    if (!message) {
                        res.writeHead(404);
                        res.end(JSON.stringify({ error: 'Сообщение не найдено' }));
                        return;
                    }

                    if (message.author !== user.username) {
                        res.writeHead(403);
                        res.end(JSON.stringify({ error: 'Нельзя удалить чужое сообщение' }));
                        return;
                    }

                    const index = messages.findIndex(m => m.id === id);
                    if (index !== -1) {
                        messages.splice(index, 1);
                        saveMessages();
                        res.writeHead(200);
                        res.end(JSON.stringify({ success: true }));
                    } else {
                        res.writeHead(404);
                        res.end(JSON.stringify({ error: 'Не найдено' }));
                    }
                } catch(e) {
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: 'Ошибка' }));
                }
            });
            return;
        }

        // Статистика
        if (req.method === 'GET' && req.url === '/api/stats') {
            res.writeHead(200);
            res.end(JSON.stringify({ total: messages.length }));
            return;
        }

        // Страница чата
        if (req.url === '/chat') {
            const session = getSessionFromCookies(req);
            const user = users.find(u => u.session === session);

            if (!user) {
                res.writeHead(302, { 'Location': '/' });
                res.end();
                return;
            }

            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(getChatPage(user.username));
            return;
        }

        // Главная страница
        if (req.url === '/' || req.url === '/index.html') {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(LOGIN_PAGE);
            return;
        }

        res.writeHead(404);
        res.end('404 Not Found');
    });

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.log(`⚠️ Порт ${port} занят, пробую порт ${port + 1}...`);
            startServer(port + 1);
        } else {
            console.error('Ошибка:', err);
        }
    });

    server.listen(port, () => {
        console.log(`
    ╔════════════════════════════════════════════╗
    ║     💬 ЧАТ С АККАУНТАМИ - ЗАПУЩЕН!       ║
    ╠════════════════════════════════════════════╣
    ║  📍 http://localhost:${port}                ║
    ║  👥 Регистрация и вход                    ║
    ║  🔒 Удалять можно только свои сообщения   ║
    ║  💬 Ответы на сообщения                   ║
    ║  📍 Сообщения по центру                   ║
    ║  👤 Пользователей: ${users.length}         ║
    ║  📝 Сообщений: ${messages.length}          ║
    ╚════════════════════════════════════════════╝
        `);
    });
}
const PORT = process.env.PORT || 3000;
startServer(PORT);