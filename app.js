
const chats = [];

const search = document.getElementById("search");
const chatContainer = document.getElementById("chats");
const filterButtons = document.querySelectorAll(".filters button");

let activeFilter = "Все";

function renderChats() {
  const query = search.value.toLowerCase();

  const filteredChats = chats.filter(chat => {
    const matchesSearch = chat.name.toLowerCase().includes(query);
    const matchesFilter =
      activeFilter === "Все" ||
      chat.messenger === activeFilter;

    return matchesSearch && matchesFilter;
  });

  if (filteredChats.length === 0) {
    chatContainer.innerHTML = `
      <div class="empty">
        <h2>Пока нет чатов</h2>
        <p>Подключи мессенджеры, чтобы увидеть переписки.</p>
      </div>
    `;
    return;
  }

  chatContainer.innerHTML = filteredChats.map(chat => `
    <div class="empty">
      <h2>${chat.name}</h2>
      <p>${chat.messenger}</p>
      <p>${chat.message}</p>
    </div>
  `).join("");
}

search.addEventListener("input", renderChats);

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.textContent.trim();

    filterButtons.forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    renderChats();
  });
});

renderChats();
