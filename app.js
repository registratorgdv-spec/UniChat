const chats = [];
let activeFilter = "Все";

const search = document.getElementById("search");
const chatContainer = document.getElementById("chats");
const filterButtons = document.querySelectorAll(".filter-chip");
const tabs = document.querySelectorAll(".main-tab");
const views = document.querySelectorAll(".view");

function renderChats() {
  const query = search.value.trim().toLocaleLowerCase("ru");
  const filteredChats = chats.filter(chat => {
    const matchesSearch = chat.name.toLocaleLowerCase("ru").includes(query);
    const matchesFilter = activeFilter === "Все" || chat.messenger === activeFilter;
    return matchesSearch && matchesFilter;
  });

  if (filteredChats.length === 0) {
    chatContainer.innerHTML = query
      ? '<div class="empty-state compact-empty"><div class="empty-emoji">⌕</div><h3>Ничего не найдено</h3><p>Попробуйте изменить запрос или выбрать другой фильтр.</p></div>'
      : '<div class="empty-state"><div class="empty-illustration"><span class="bubble bubble-back"></span><span class="bubble bubble-front">···</span></div><h3>Здесь пока тихо</h3><p>Подключите мессенджеры — и ваши диалоги появятся здесь. Сейчас интеграции ещё находятся в разработке.</p><button class="primary-button" type="button" data-go="connections">Настроить подключения <span>→</span></button></div>';
    return;
  }

  chatContainer.innerHTML = filteredChats.map(chat => `
    <article class="connection-card">
      <div class="connection-info"><h3>${escapeHtml(chat.name)}</h3><p>${escapeHtml(chat.messenger)} · ${escapeHtml(chat.message)}</p></div>
    </article>
  `).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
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
  filterButtons.forEach(item => item.classList.toggle("active", item === button));
  renderChats();
}));
search.addEventListener("input", renderChats);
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