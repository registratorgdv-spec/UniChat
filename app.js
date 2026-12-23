// UniChat Unified Chat Engine — demo data only (no real messenger connection).
const demoChats = [
  { id:"telegram:demo:chat:1001", provider:"Telegram", type:"private", title:"Алексей", subtitle:"Личный чат", unreadCount:2, lastActivityAt:"2026-12-23T14:42:00Z", messages:[{id:"m1",sender:"Алексей",text:"Привет! Как продвигается UniChat?",time:"14:40"},{id:"m2",sender:"Вы",text:"Проектируем единую систему чатов.",time:"14:42"}]},
  { id:"telegram:demo:chat:1002", provider:"Telegram", type:"supergroup", title:"Команда UniChat", subtitle:"Группа · 24 участника", unreadCount:5, lastActivityAt:"2026-12-23T14:35:00Z", participants:[{name:"Мария",role:"Владелец"},{name:"Иван",role:"Администратор"},{name:"Ольга",role:"Участник"},{name:"Вы",role:"Участник"}], messages:[{id:"m3",sender:"Мария",text:"Предлагаю обсудить список функций.",time:"14:31"},{id:"m4",sender:"Иван",text:"Группы и боты тоже должны быть в первой архитектуре.",time:"14:35"}]},
  { id:"telegram:demo:chat:1003", provider:"Telegram", type:"channel", title:"Новости технологий", subtitle:"Канал · 12,4 тыс. подписчиков", unreadCount:0, lastActivityAt:"2026-12-23T13:50:00Z", messages:[{id:"m5",sender:"Новости технологий",text:"Обзор новых возможностей мессенджеров.",time:"13:50"}]},
  { id:"telegram:demo:chat:1004", provider:"Telegram", type:"bot", title:"UniHelperBot", subtitle:"Бот · команды и кнопки", unreadCount:1, lastActivityAt:"2026-12-23T13:20:00Z", messages:[{id:"m6",sender:"UniHelperBot",text:"Привет! Я демонстрационный бот. В реальной интеграции здесь появятся команды и кнопки.",time:"13:20"}]},
  { id:"whatsapp:demo:chat:2001", provider:"WhatsApp", type:"private", title:"Дизайн-партнёр", subtitle:"Личный чат", unreadCount:0, lastActivityAt:"2026-12-23T12:15:00Z", messages:[{id:"m7",sender:"Дизайн-партнёр",text:"Макет выглядит отлично!",time:"12:15"}]},
  { id:"max:demo:chat:3001", provider:"MAX", type:"group", title:"Идеи и предложения", subtitle:"Группа · 8 участников", unreadCount:0, lastActivityAt:"2026-12-23T11:05:00Z", participants:[{name:"Ольга",role:"Администратор"},{name:"Вы",role:"Участник"}], messages:[{id:"m8",sender:"Ольга",text:"Добавьте, пожалуйста, общий поиск.",time:"11:05"}]}
];

// Группы и настройки сохраняются локально на этом устройстве.
let savedGroups = [];
let savedGroupSettings = {};
try {
  savedGroups = JSON.parse(localStorage.getItem("unichat-created-groups") || "[]");
  savedGroupSettings = JSON.parse(localStorage.getItem("unichat-group-settings") || "{}");
} catch (_) {
  savedGroups = [];
  savedGroupSettings = {};
}
if (Array.isArray(savedGroups)) demoChats.push(...savedGroups);

// Восстанавливаем настройки и роли участников для демо-групп и созданных групп.
demoChats.forEach(chat => {
  const saved = savedGroupSettings && savedGroupSettings[chat.id];
  if (!saved) return;
  ["title", "description", "avatarEmoji", "pinnedMessage", "inviteCode", "subtitle"].forEach(key => {
    if (saved[key] !== undefined) chat[key] = saved[key];
  });
  if (saved.permissions) chat.permissions = Object.assign({}, saved.permissions);
  if (Array.isArray(saved.participants)) chat.participants = saved.participants;
});

function persistGroups() {
  try {
    savedGroups = demoChats.filter(item => item.id.startsWith("local:group:"));
    const settings = {};
    demoChats.forEach(chat => {
      if (![ "group", "supergroup", "basic_group" ].includes(chat.type)) return;
      settings[chat.id] = {
        title: chat.title,
        description: chat.description || "",
        avatarEmoji: chat.avatarEmoji || "",
        pinnedMessage: chat.pinnedMessage || "",
        inviteCode: chat.inviteCode || "",
        subtitle: chat.subtitle || "",
        permissions: chat.permissions || { sendMessages:true, addMembers:true, pinMessages:false },
        participants: chat.participants || []
      };
    });
    localStorage.setItem("unichat-created-groups", JSON.stringify(savedGroups));
    localStorage.setItem("unichat-group-settings", JSON.stringify(settings));
  } catch (error) {
    console.warn("Не удалось сохранить данные UniChat:", error);
  }
}

const typeLabels = { private:"Личный чат", group:"Группа", basic_group:"Группа", supergroup:"Супергруппа", channel:"Канал", bot:"Бот", secret:"Секретный чат", unknown:"Чат" };
let activeFilter = "Все";
let activeTypeFilter = "Все";
let selectedChatId = null;
let collapsedGroupSettings = new Set();

const search = document.getElementById("search");
const chatContainer = document.getElementById("chats");
const chatsHeading = document.querySelector("#view-chats .section-heading");
const createGroupButton = document.createElement("button");
createGroupButton.type = "button";
createGroupButton.className = "create-group-button";
createGroupButton.textContent = "+ Создать группу";
createGroupButton.addEventListener("click", () => {
  groupCreatePanel.hidden = !groupCreatePanel.hidden;
  if (!groupCreatePanel.hidden) groupCreatePanel.querySelector('[name="groupName"]').focus();
});
chatsHeading.appendChild(createGroupButton);

const groupCreatePanel = document.createElement("section");
groupCreatePanel.className = "group-create-panel";
groupCreatePanel.hidden = true;
groupCreatePanel.innerHTML = `
  <div class="group-create-heading"><strong>Новая группа</strong><button type="button" class="group-create-close" aria-label="Закрыть">×</button></div>
  <form id="create-group-form">
    <label>Название группы<input name="groupName" maxlength="60" placeholder="Например, Команда проекта" required></label>
    <label>Описание<input name="groupDescription" maxlength="180" placeholder="О чём эта группа?"></label>
    <label>Мессенджер<select name="provider"><option>Telegram</option><option>WhatsApp</option><option>MAX</option></select></label>
    <label>Участники через запятую<input name="members" maxlength="300" placeholder="Мария, Иван, Ольга"></label>
    <p>Вы автоматически станете владельцем группы. Остальные участники получат роль «Участник».</p>
    <button class="create-group-submit" type="submit">Создать группу</button>
  </form>`;
chatContainer.parentNode.insertBefore(groupCreatePanel, chatContainer);
const filterButtons = document.querySelectorAll(".filter-chip");
const typeFilterButtons = document.querySelectorAll(".type-chip");
const tabs = document.querySelectorAll(".main-tab");
const views = document.querySelectorAll(".view");

// Отдельный экран переписки поверх основного интерфейса.
const chatScreen = document.createElement("section");
chatScreen.id = "chat-screen";
chatScreen.className = "chat-screen";
chatScreen.hidden = true;
chatScreen.setAttribute("aria-label", "Переписка");
document.body.appendChild(chatScreen);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[char]));
}

function chatIcon(chat) {
  return chat.avatarEmoji || (chat.type === "bot" ? "⚙" : chat.type === "channel" ? "▰" :
    (chat.type === "group" || chat.type === "supergroup") ? "◎" : chat.title.slice(0,1).toUpperCase());
}

function renderChats() {
  const countPill = document.querySelector("#view-chats .count-pill");
  if (countPill) countPill.textContent = demoChats.length + " демо-чатов";
  const query = search.value.trim().toLocaleLowerCase("ru");
  const filteredChats = demoChats
    .filter(chat => activeFilter === "Все" || chat.provider === activeFilter)
    .filter(chat => activeTypeFilter === "Все" || (activeTypeFilter === "group" ? ["group", "supergroup", "basic_group"].includes(chat.type) : chat.type === activeTypeFilter))
    .filter(chat => [chat.title, chat.subtitle, chat.provider, typeLabels[chat.type], ...chat.messages.map(message => message.text)].join(" ").toLocaleLowerCase("ru").includes(query))
    .sort((a,b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));

  if (!filteredChats.length) {
    chatContainer.innerHTML = '<div class="empty-state compact-empty"><div class="empty-emoji">⌕</div><h3>Ничего не найдено</h3><p>Попробуйте изменить запрос или выбрать другой фильтр.</p></div>';
    return;
  }

  const list = filteredChats.map(chat => {
    const latest = chat.messages[chat.messages.length - 1];
    return `
      <button class="chat-row" type="button" data-chat-id="${escapeHtml(chat.id)}">
        <span class="chat-avatar ${escapeHtml(chat.provider.toLowerCase())}">${escapeHtml(chatIcon(chat))}</span>
        <span class="chat-row-main">
          <span class="chat-row-top"><strong>${escapeHtml(chat.title)}</strong><small>${escapeHtml(latest.time)}</small></span>
          <span class="chat-row-bottom"><span>${escapeHtml(latest.text)}</span>${chat.unreadCount ? `<b class="unread-count">${chat.unreadCount}</b>` : ""}</span>
          <span class="chat-row-meta"><span>${escapeHtml(chat.provider)}</span><span>·</span><span>${escapeHtml(typeLabels[chat.type] || typeLabels.unknown)}</span></span>
        </span>
        <span class="chat-row-chevron" aria-hidden="true">›</span>
      </button>`;
  }).join("");

  chatContainer.innerHTML = `<div class="demo-banner"><span>DEMO</span> Тестовые данные — аккаунты мессенджеров не подключены</div><div class="chat-list">${list}</div>`;
}

function openChat(chatId) {
  const chat = demoChats.find(item => item.id === chatId);
  if (!chat) return;
  selectedChatId = chatId;
  const messages = chat.messages.map(message => `
    <div class="demo-message ${message.sender === "Вы" ? "mine" : ""}">
      <small>${escapeHtml(message.sender)}</small>
      <p>${escapeHtml(message.text)}</p>
      <time>${escapeHtml(message.time)}</time>
    </div>`).join("");

  if (["group","supergroup","basic_group"].includes(chat.type)) {
    chat.permissions = Object.assign({sendMessages:true, addMembers:true, pinMessages:false}, chat.permissions || {});
    if (!chat.inviteCode) chat.inviteCode = "UC-" + Math.random().toString(36).slice(2,8).toUpperCase();
  }
  const isGroupChat = ["group","supergroup","basic_group"].includes(chat.type);
  const groupPanel = isGroupChat ? (collapsedGroupSettings.has(chat.id)
    ? `<button class="group-settings-reopen" type="button" data-open-group-settings>⚙ Открыть настройки группы</button>`
    : `
      <section class="chat-info-panel">
        <div class="group-settings-heading"><strong>Настройки группы</strong><span>Демо</span></div>
        <form class="group-settings-form" id="group-settings-form">
          <label>Название<input name="groupTitle" maxlength="60" value="${escapeHtml(chat.title)}" required></label>
          <label>Описание<input name="groupDescription" maxlength="180" value="${escapeHtml(chat.description || "")}" placeholder="Описание группы"></label>
          <label>Аватар (эмодзи)<input name="groupAvatar" maxlength="4" value="${escapeHtml(chat.avatarEmoji || "◎")}" placeholder="Например, 🚀"></label>
          <label>Закреплённое сообщение<input name="pinnedMessage" maxlength="240" value="${escapeHtml(chat.pinnedMessage || "")}" placeholder="Текст важного сообщения"></label>
          <div class="group-permissions">
            <strong>Права участников</strong>
            <label><input type="checkbox" name="allowSend" ${chat.permissions.sendMessages ? "checked" : ""}> Отправлять сообщения</label>
            <label><input type="checkbox" name="allowAdd" ${chat.permissions.addMembers ? "checked" : ""}> Добавлять участников</label>
            <label><input type="checkbox" name="allowPin" ${chat.permissions.pinMessages ? "checked" : ""}> Закреплять сообщения</label>
          </div>
          <button class="create-group-submit" type="submit">Сохранить настройки</button>
        </form>
        <div class="group-invite">
          <div><strong>Приглашение</strong><small>Демо-код: ${escapeHtml(chat.inviteCode)}</small></div>
          <button type="button" data-copy-invite="${escapeHtml(chat.inviteCode)}">Копировать код</button>
        </div>
        <p class="group-description">${escapeHtml(chat.description || "")}</p>
        ${chat.pinnedMessage ? `<div class="pinned-message"><b>📌 Закреплено</b><span>${escapeHtml(chat.pinnedMessage)}</span></div>` : ""}
        <div class="chat-info-heading"><strong>Участники</strong><span>${(chat.participants || []).length} в демо-списке</span></div>
        <div class="participant-list">${(chat.participants || []).map((person,index) => `
          <div class="participant-chip">
            <b>${escapeHtml(person.name.slice(0,1))}</b>
            <span>${escapeHtml(person.name)}</span>
            <select class="member-role" data-member-role="${index}" aria-label="Роль: ${escapeHtml(person.name)}">
              ${["Владелец","Администратор","Участник"].map(role => `<option value="${role}" ${person.role===role?"selected":""}>${role}</option>`).join("")}
            </select>
            <button class="member-remove" type="button" data-remove-member="${index}" aria-label="Удалить ${escapeHtml(person.name)}">×</button>
          </div>`).join("")}</div>
        <form class="add-member-form" id="add-member-form">
          <input name="memberName" type="text" maxlength="40" placeholder="Имя нового участника" aria-label="Имя нового участника" ${chat.permissions.addMembers ? "" : "disabled"} required>
          <button type="submit" ${chat.permissions.addMembers ? "" : "disabled"}>Добавить</button>
        </form>
        <p class="permissions-note">Демо-управление: права применяются внутри прототипа. Они не меняют права в Telegram, WhatsApp или MAX.</p>
      </section>`) : "";
  const botPanel = chat.type === "bot" ? `
      <section class="bot-command-panel">
        <strong>Команды бота</strong>
        <div class="bot-command-buttons">
          <button type="button" data-bot-command="/start">/start</button>
          <button type="button" data-bot-command="/help">/help</button>
          <button type="button" data-bot-command="/about">/about</button>
        </div>
      </section>` : "";

  chatScreen.innerHTML = `
    <header class="chat-screen-header">
      <button class="chat-back-button" type="button" data-chat-back aria-label="Назад к чатам"><span>‹</span> Назад</button>
      <span class="chat-screen-avatar ${escapeHtml(chat.provider.toLowerCase())}">${escapeHtml(chatIcon(chat))}</span>
      <div class="chat-screen-title"><strong>${escapeHtml(chat.title)}</strong><small>${escapeHtml(chat.provider)} · ${escapeHtml(typeLabels[chat.type])}</small></div>
      <span class="demo-label">ДЕМО</span>
    </header>
    <div class="chat-screen-content">
      <div class="chat-screen-subtitle">${escapeHtml(chat.subtitle)}</div>
      ${groupPanel}${botPanel}
      <div class="demo-messages">${messages}</div>
    </div>
    <form class="chat-screen-composer" id="demo-message-form">
      <input id="demo-message-input" type="text" maxlength="2000" autocomplete="off" placeholder="Написать сообщение…" aria-label="Текст сообщения">
      <button type="submit" aria-label="Отправить">↑</button>
    </form>`;
  chatScreen.hidden = false;
  document.body.classList.add("chat-screen-open");
  chatScreen.scrollTop = 0;
  const messageInput = chatScreen.querySelector("#demo-message-input");
  // На iOS не вызываем программный focus: клавиатура открывается по касанию поля пользователем.
}

function closeChat() {
  chatScreen.hidden = true;
  document.body.classList.remove("chat-screen-open");
  selectedChatId = null;
}

function showView(name) {
  if (!chatScreen.hidden) closeChat();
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
  filterButtons.forEach(item => item.classList.toggle("active", item === button));
  renderChats();
}));
typeFilterButtons.forEach(button => button.addEventListener("click", () => {
  activeTypeFilter = button.dataset.typeFilter;
  typeFilterButtons.forEach(item => item.classList.toggle("active", item === button));
  renderChats();
}));
search.addEventListener("input", renderChats);
chatContainer.addEventListener("click", event => {
  const row = event.target.closest("[data-chat-id]");
  if (row) openChat(row.dataset.chatId);
});
chatScreen.addEventListener("click", event => {
  if (event.target.closest("[data-chat-back]")) { closeChat(); return; }
  if (event.target.closest("[data-open-group-settings]")) {
    const chat = demoChats.find(item => item.id === selectedChatId);
    if (chat) { collapsedGroupSettings.delete(chat.id); openChat(chat.id); }
    return;
  }
  const copyInvite = event.target.closest("[data-copy-invite]");
  if (copyInvite) {
    const code = copyInvite.dataset.copyInvite;
    const inviteText = "Код приглашения в демо-группу UniChat: " + code;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(inviteText).then(() => { copyInvite.textContent = "Скопировано"; }).catch(() => { window.prompt("Скопируйте код приглашения", code); });
    } else {
      window.prompt("Скопируйте код приглашения", code);
    }
    return;
  }
  const removeButton = event.target.closest("[data-remove-member]");
  if (removeButton) {
    const chat = demoChats.find(item => item.id === selectedChatId);
    const index = Number(removeButton.dataset.removeMember);
    if (!chat?.participants || !chat.participants[index]) return;
    if (chat.participants[index].role === "Владелец") return;
    chat.participants.splice(index,1);
    chat.subtitle = "Группа · " + chat.participants.length + " участник(ов)";
    persistGroups();
    openChat(chat.id);
    return;
  }
  const commandButton = event.target.closest("[data-bot-command]");
  if (!commandButton) return;
  const chat = demoChats.find(item => item.id === selectedChatId && item.type === "bot");
  if (!chat) return;
  const command = commandButton.dataset.botCommand;
  const replies = {
    "/start":"Привет! Я UniHelperBot. Рад помочь с демонстрацией UniChat.",
    "/help":"Доступные команды: /start — начать работу; /help — список команд; /about — информация о боте.",
    "/about":"UniHelperBot — тестовый бот внутри прототипа UniChat. Реальное взаимодействие появится после подключения Telegram."
  };
  const now = new Date();
  const time = now.toLocaleTimeString("ru-RU", { hour:"2-digit", minute:"2-digit" });
  chat.messages.push({id:"local-"+Date.now(),sender:"Вы",text:command,time});
  chat.messages.push({id:"bot-"+Date.now(),sender:chat.title,text:replies[command],time});
  chat.lastActivityAt = now.toISOString();
  openChat(chat.id);
  renderChats();
});
chatScreen.addEventListener("change", event => {
  const roleSelect = event.target.closest("[data-member-role]");
  if (!roleSelect) return;
  const chat = demoChats.find(item => item.id === selectedChatId);
  const person = chat?.participants?.[Number(roleSelect.dataset.memberRole)];
  if (!person || person.role === "Владелец") return;
  person.role = roleSelect.value;
  persistGroups();
  openChat(chat.id);
});
groupCreatePanel.addEventListener("click", event => {
  if (event.target.closest(".group-create-close")) groupCreatePanel.hidden = true;
});
groupCreatePanel.addEventListener("submit", event => {
  if (event.target.id !== "create-group-form") return;
  event.preventDefault();
  const form = event.target;
  const name = form.elements.groupName.value.trim();
  if (!name) return;
  const provider = form.elements.provider.value;
  const members = form.elements.members.value.split(",").map(value => value.trim()).filter(Boolean);
  const uniqueMembers = [...new Set(members.filter(value => value.toLocaleLowerCase("ru") !== "вы"))];
  const now = new Date();
  const time = now.toLocaleTimeString("ru-RU", {hour:"2-digit",minute:"2-digit"});
  const group = {
    id: "local:group:" + Date.now(),
    provider,
    type: "supergroup",
    title: name,
    description: form.elements.groupDescription.value.trim(),
    subtitle: "Группа · " + (uniqueMembers.length + 1) + " участник(ов)",
    unreadCount: 0,
    lastActivityAt: now.toISOString(),
    participants: [{name:"Вы",role:"Владелец"}, ...uniqueMembers.map(member => ({name:member,role:"Участник"}))],
    messages: [{id:"welcome-"+Date.now(),sender:"UniChat",text:"Группа создана. Здесь можно начать общение.",time}]
  };
  demoChats.push(group);
  savedGroups = demoChats.filter(item => item.id.startsWith("local:group:"));
  try { localStorage.setItem("unichat-created-groups", JSON.stringify(savedGroups)); } catch (_) {}
  form.reset();
  groupCreatePanel.hidden = true;
  activeFilter = "Все";
  activeTypeFilter = "Все";
  filterButtons.forEach(item => item.classList.toggle("active", item.dataset.filter === "Все"));
  typeFilterButtons.forEach(item => item.classList.toggle("active", item.dataset.typeFilter === "Все"));
  renderChats();
  openChat(group.id);
});
chatScreen.addEventListener("submit", event => {
  if (event.target.id === "group-settings-form") {
    event.preventDefault();
    const chat = demoChats.find(item => item.id === selectedChatId);
    if (!chat) return;
    const form = event.target;
    chat.title = form.elements.groupTitle.value.trim() || chat.title;
    chat.description = form.elements.groupDescription.value.trim();
    chat.avatarEmoji = form.elements.groupAvatar.value.trim().slice(0,4) || "◎";
    chat.pinnedMessage = form.elements.pinnedMessage.value.trim();
    chat.permissions = {
      sendMessages: form.elements.allowSend.checked,
      addMembers: form.elements.allowAdd.checked,
      pinMessages: form.elements.allowPin.checked
    };
    persistGroups();
    collapsedGroupSettings.add(chat.id);
    openChat(chat.id);
    const settingsPanel = chatScreen.querySelector(".chat-info-panel");
    if (settingsPanel) {
      settingsPanel.style.display = "none";
      const reopenButton = document.createElement("button");
      reopenButton.type = "button";
      reopenButton.className = "group-settings-reopen";
      reopenButton.dataset.openGroupSettings = "";
      reopenButton.textContent = "⚙ Открыть настройки группы";
      const content = chatScreen.querySelector(".chat-screen-content");
      if (content) content.insertBefore(reopenButton, settingsPanel);
    }
    renderChats();
    return;
  }
  if (event.target.id === "add-member-form") {
    event.preventDefault();
    const chat = demoChats.find(item => item.id === selectedChatId);
    const input = event.target.elements.memberName;
    const name = input.value.trim();
    if (!chat?.participants || !name) return;
    if (chat.permissions && !chat.permissions.addMembers) return;
    if (chat.participants.some(person => person.name.toLocaleLowerCase("ru") === name.toLocaleLowerCase("ru"))) {
      input.setCustomValidity("Такой участник уже есть");
      input.reportValidity();
      return;
    }
    chat.participants.push({name,role:"Участник"});
    chat.subtitle = "Группа · " + chat.participants.length + " участник(ов)";
    persistGroups();
    openChat(chat.id);
    return;
  }
  if (event.target.id !== "demo-message-form") return;
  event.preventDefault();
  const chat = demoChats.find(item => item.id === selectedChatId);
  const input = chatScreen.querySelector("#demo-message-input");
  const text = input?.value.trim();
  if (!chat || !text) return;
  if (["group","supergroup","basic_group"].includes(chat.type)) {
    chat.permissions = Object.assign({sendMessages:true,addMembers:true,pinMessages:false}, chat.permissions || {});
    if (!chat.permissions.sendMessages) {
      input.setCustomValidity("Отправка сообщений отключена в настройках группы");
      input.reportValidity();
      return;
    }
  }
  const now = new Date();
  const time = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  chat.messages.push({ id: "local-" + Date.now(), sender: "Вы", text, time });
  chat.lastActivityAt = now.toISOString();
  chat.unreadCount = 0;
  openChat(chat.id);
  renderChats();
});
document.addEventListener("click", event => {
  const goButton = event.target.closest("[data-go]");
  if (goButton) showView(goButton.dataset.go);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !chatScreen.hidden) closeChat();
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    showView("chats");
    search.focus();
  }
});

renderChats();
