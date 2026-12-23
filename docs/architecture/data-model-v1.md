# UniChat — единая модель данных (v1)

Статус: проектирование. Это внутренняя модель UniChat, а не копия API какого-либо мессенджера.

## Принципы

1. Единый интерфейс работает только с моделью UniChat. Каждый мессенджер подключается через отдельный адаптер.
2. Идентификаторы храним строками: некоторые API возвращают 64-битные числа, которые JavaScript Number может округлить.
3. Идентификатор чата и сообщения всегда привязан к платформе и подключённому аккаунту. Один и тот же человек в Telegram и MAX пока считается двумя разными контактами.
4. Не предполагаем, что все платформы поддерживают одинаковые функции. Возможности адаптера описываются явно.
5. Не храним пароли, коды входа, api_hash или ключи сессии в браузерном коде, GitHub или открытом репозитории.
6. Времена передаём в ISO 8601 UTC. Оригинальные данные провайдера не показываем интерфейсу и не используем как основную модель.

## Сущности

### MessengerAccount

Одно подключение конкретного аккаунта пользователя к платформе.

```json
{
  "id": "acc_telegram_01",
  "provider": "telegram",
  "displayName": "Мой Telegram",
  "username": "example",
  "status": "disconnected",
  "connectedAt": null,
  "lastSyncedAt": null,
  "capabilities": {
    "readChats": true,
    "readMessages": true,
    "sendText": true,
    "sendMedia": true,
    "reply": true,
    "groups": true,
    "search": true,
    "readReceipts": "provider-dependent",
    "voiceMessages": "provider-dependent"
  }
}
```

Допустимые provider: telegram, whatsapp, max, other.
Допустимые status: disconnected, connecting, connected, reauth_required, error.

Значения capabilities должны приходить от адаптера. Если функция не подтверждена, она не должна отображаться как доступная.

### UnifiedChat

```json
{
  "id": "telegram:acc_telegram_01:chat:123456789",
  "provider": "telegram",
  "accountId": "acc_telegram_01",
  "providerChatId": "123456789",
  "type": "private",
  "title": "Алексей",
  "avatarUrl": null,
  "lastMessage": {
    "id": "telegram:acc_telegram_01:chat:123456789:message:55",
    "textPreview": "Привет!",
    "sentAt": "2026-12-23T12:30:00Z"
  },
  "unreadCount": 2,
  "isPinned": false,
  "isMuted": false,
  "lastActivityAt": "2026-12-23T12:30:00Z"
}
```

Допустимые type: private, group, channel, bot, unknown.
Поле id — внутренний составной идентификатор UniChat. providerChatId хранится отдельно без преобразования в число.

### UnifiedMessage

```json
{
  "id": "telegram:acc_telegram_01:chat:123456789:message:55",
  "provider": "telegram",
  "accountId": "acc_telegram_01",
  "chatId": "telegram:acc_telegram_01:chat:123456789",
  "providerMessageId": "55",
  "sender": {
    "id": "telegram:user:987654321",
    "displayName": "Алексей",
    "isMe": false
  },
  "kind": "text",
  "text": {
    "plain": "Привет!",
    "entities": []
  },
  "attachments": [],
  "replyToMessageId": null,
  "sentAt": "2026-12-23T12:30:00Z",
  "editedAt": null,
  "status": "received"
}
```

Допустимые kind на первом этапе: text, photo, video, document, voice, audio, sticker, location, contact, poll, service, unsupported.
Допустимые status: sending, sent, delivered, read, received, failed, unknown. Адаптер не должен выдумывать статус, которого платформа не предоставляет.

Для ответа на сообщение используем replyToMessageId. Для вложений храним метаданные и ссылку/идентификатор файла провайдера; секретные ссылки и токены не помещаем в публичный интерфейс.

### UnifiedContact

```json
{
  "id": "telegram:acc_telegram_01:user:987654321",
  "provider": "telegram",
  "accountId": "acc_telegram_01",
  "providerUserId": "987654321",
  "displayName": "Алексей",
  "username": "alex_example",
  "avatarUrl": null
}
```

Контакты из разных мессенджеров не объединяем автоматически: одинаковые имена или фотографии не доказывают, что это один человек.

## Адаптеры

Каждый адаптер переводит данные платформы в сущности UniChat и обратно:

- connect() — начать авторизацию;
- getConnectionState() — сообщить состояние подключения;
- listChats() — получить список чатов;
- getMessages(chatId, cursor) — получить сообщения;
- sendText(chatId, text, replyToMessageId?) — отправить текст;
- sendAttachment(chatId, attachment) — отправить файл, если поддерживается;
- subscribeUpdates(handler) — передавать новые сообщения и изменения;
- getCapabilities() — вернуть реальные возможности платформы.

Это контракт проектирования. Он не означает, что все методы доступны у каждого мессенджера.

## Telegram: выбранный технический путь

Для полноценного Telegram-клиента изучаем официальный TDLib, а не Bot API. Bot API предназначен для управления ботами и не даёт доступ к личным чатам пользователя. TDLib — библиотека для создания сторонних Telegram-клиентов; она обрабатывает сетевое взаимодействие, локальное хранилище и обновления.

План интеграции:
1. Создать Telegram-адаптер, который реализует контракт UniChat.
2. Научиться переводить TDLib chat, user, message и update-объекты в UnifiedChat, UnifiedContact и UnifiedMessage.
3. Добавить авторизацию и состояния: ожидание номера, кода, пароля двухэтапной проверки и успешный вход.
4. Добавить список чатов и получение истории.
5. Только затем включить отправку сообщений и вложений.

TDLib требует api_id и api_hash собственного приложения, получаемые через my.telegram.org. Эти значения и особенно пользовательские сессии нельзя публиковать в репозитории. Локальная база TDLib должна быть зашифрована ключом пользователя.

## Реалистичный план с iPhone и без бюджета

Текущий сайт на GitHub Pages — статический HTML/CSS/JavaScript. Он подходит для интерфейса и проверки модели, но сам по себе не запускает нативную библиотеку TDLib и не является сервером.

Поэтому этапы разделяем:
- Сейчас: зафиксировать модель, добавить демонстрационные данные и проверить общий список чатов в существующем сайте.
- Далее: подготовить Telegram-адаптер и исследовать вариант запуска TDLib в целевой среде.
- Перед реальным входом: выбрать безопасную архитектуру хранения сессии. Не просить пользователя вводить код Telegram на текущей публичной странице-прототипе.

TDLib официально поддерживает разные платформы, включая iOS и WebAssembly, но интеграция в мобильный браузер — отдельная инженерная задача. Не обещаем, что она заработает простым добавлением JavaScript-файла.

## Критерий готовности первой версии модели

В интерфейсе можно показать в одной ленте два тестовых чата из разных провайдеров, отсортировать их по lastActivityAt, отфильтровать по provider и открыть сообщения — не меняя компоненты интерфейса при добавлении нового адаптера.
