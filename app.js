// UniChat Unified Chat Engine — demo data only (no real messenger connection).
const demoChats = [
  {
    id: "telegram:demo:chat:1001", provider: "Telegram", type: "private",
    title: "Алексей", subtitle: "Личный чат", unreadCount: 2,
    lastActivityAt: "2026-12-23T14:42:00Z",
    messages: [
      { id: "m1", sender: "Алексей", text: "Привет! Как продвигается UniChat?", time: "14:40" },
      { id: "m2", sender: "Вы", text: "Проектируем единую систему чатов.", time: "14:42" }
    ]
  },
  {
    id: "telegram:demo:chat:1002", provider: "Telegram", type: "supergroup",
    title: "Команда UniChat", subtitle: "Группа · 24 участника", unreadCount: 5,
    lastActivityAt: "2026-12-23T14:35:00Z",
    messages: [
      { id: "m3", sender: "Мария", text: "Предлагаю обсудить список функций.", time: "14:31" },
      { id: "m4", sender: "Иван", text: "Группы и боты тоже должны быть в первой архитектуре.", time: "14:35" }
    ]
  },
  {
    id: "telegram:demo:chat:1003", provider: "Telegram", type: "channel",
    title: "Новости технологий", subtitle: "Канал · 12,4 тыс. подписчиков", unreadCount: 0,
    lastActivityAt: "2026-12-23T13:50:00Z",
    messages: [
      { id: "m5", sender: "Новости технологий", text: "Обзор новых возможностей мессенджеров.", time: "13:50" }
    ]
  },
  {
    id: "telegram:demo:chat:1004", provider: "Telegram", type: "bot",
    title: "UniHelperBot", subtitle: "Бот · команды и кнопки", unreadCount: 1,
    lastActivityAt: "2026-12-23T13:20:00Z",
    messages: [
      { id: "m6", sender: "UniHelperBot", text: "Привет! Я демонстрационный бот. В реальной интеграции здесь появятся команды и кнопки.", time: "13:20" }
    ]
  },
  {
    id: "whatsapp:demo:chat:2001", provider: "WhatsApp", type: "private",
    title: "Дизайн-партнёр", subtitle: "Личный чат", unreadCount: 0,
    lastActivityAt: "2026-12-23T12:15:00Z",
    messages: [
      { id: "m7", sender: "Дизайн-партнёр", text: "Макет выглядит отлично!", time: "12:15" }
    ]
  },
  {
    id: "max:demo:chat:3001", provider: "MAX", type: "group",
    title: "Идеи и предложения", subtitle: "Группа · 8 участников", unreadCount: 0,
    lastActivityAt: "2026-12-23T11:05:00Z",
    messages: [
      { id: "m8", sender: "Ольга", text: "Добавьте, пожалуйста, общий поиск.", time: "11:05" }
    ]
  }
];

const typeLabels = {
  private: "Личный чат",
  group: "Группа",
  basic_group: "Группа",
  supergroup: "Супергруппа",
  channel: "Канал",
  bot: "Бот",
  secret: "Секретный чат",
  unknown: "Чат"
};

let activeFilter = "Все";
let selectedChatId = null;

const search = document.getElementById("search");
const chatContainer = document.getElementById("chats");
const filterButtons = document.querySelectorAll(".filter-chip");
const tabs = document.querySelectorAll(".main-tab");
const views = document.querySelectorAll(".view");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function renderChats() {
  const query = search.value.trim().toLocaleLowerCase("ru");
  const filteredChats = demoChats
    .filter(chat => activeFilter === "Все" || chat.provider === activeFilter)
    .filter(chat => [chat.title, chat.subtitle, chat.provider, typeLabels[chat.type],
      ...chat.messages.map(message => message.text)].join(" ").toLocaleLowerCase("ru").includes(query))
    .sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));

  if (!filteredChats.length) {
    chatContainer.innerHTML = '<div class="empty-state compact-empty"><div class="empty-emoji">⌕</div><h3>Ничего не найдено</h3><p>Попробуйте изменить запрос или выбрать другой фильтр.</p></div>';
    return;
  }

  const list = filteredChats.map(chat => {
    const active = chat.id === selectedChatId;
    const latest = chat.messages[chat.messages.length - 1];
    const icon = chat.type === "bot" ? "⚙" : chat.type === "channel" ? "▰" :
      (chat.type === "group" || chat.type === "supergroup") ? "◎" : chat.title.slice(0, 1).toUpperCase();
    return `
      <button class="chat-row ${active ? "selected" : ""}" type="button" data-chat-id="${escapeHtml(chat.id)}">
        <span class="chat-avatar ${escapeHtml(chat.provider.toLowerCase())}">${escapeHtml(icon)}</span>
        <span class="chat-row-main">
          <span class="chat-row-top"><strong>${escapeHtml(chat.title)}</strong><small>${escapeHtml(latest.time)}</small></span>
          <span class="chat-row-bottom"><span>${escapeHtml(latest.text)}</span>${chat.unreadCount ? `<b class="unread-count">${chat.unreadCount}</b>` : ""}</span>
          <span class="chat-row-meta"><span>${escapeHtml(chat.provider)}</span><span>·</span><span>${escapeHtml(typeLabels[chat.type] || typeLabels.unknown)}</span></span>
        </span>
      </button>`;
  }).join("");

  const selected = filteredChats.find(chat => chat.id === selectedChatId);
  const detail = selected ? renderChatDetail(selected) : '<div class="chat-detail-placeholder">Выбери чат, чтобы открыть демонстрационную переписку.</div>';
  chatContainer.innerHTML = `<div class="demo-banner"><span>DEMO</span> Тестовые данные — аккаунты мессенджеров не подключены</div><div class="chat-engine-layout"><div class="chat-list">${list}</div><section class="chat-detail">${detail}</section></div>`;
}

function renderChatDetail(chat) {
  const messages = chat.messages.map(message => `
    <div class="demo-message ${message.sender === "Вы" ? "mine" : ""}">
      <small>${escapeHtml(message.sender)}</small>
      <p>${escapeHtml(message.text)}</p>
      <time>${escapeHtml(message.time)}</time>
    </div>`).join("");
  return `
    <header class="chat-detail-header">
      <div><h3>${escapeHtml(chat.title)}</h3><p>${escapeHtml(chat.provider)} · ${escapeHtml(typeLabels[chat.type])}</p></div>
      <span class="demo-label">ДЕМО</span>
    </header>
    <div class="demo-messages">${messages}</div>
    <div class="demo-composer"><span>Отправка появится после подключения</span><button type="button" disabled aria-label="Отправить">↑</button></div>`;
}

function showView(name) {
  tabs.forEach(tab => {
    const selected = tab.dataset.view === name;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-current", selected ? "page" : "false");
  });
  views.forEach(view => {
    const selected = view.id === `view-${name}`;
    view.classList.toggle("active", selected);
    view.hidden = !selected;
  });
}

tabs.forEach(tab => tab.addEventListener("click", () => showView(tab.dataset.view)));
filterButtons.forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  selectedChatId = null;
  filterButtons.forEach(item => item.classList.toggle("active", item === button));
  renderChats();
}));
search.addEventListener("input", () => {
  selectedChatId = null;
  renderChats();
});
chatContainer.addEventListener("click", event => {
  const row = event.target.closest("[data-chat-id]");
  if (!row) return;
  selectedChatId = row.dataset.chatId;
  renderChats();
});
document.addEventListener("click", event => {
  const goButton = event.target.closest("[data-go]");
  if (goButton) showView(goButton.dataset.go);
});
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    search.focus();
    showView("chats");
  }
});

renderChats();
