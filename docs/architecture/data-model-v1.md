# UniChat — единая модель данных (v1.1)

Статус: архитектурная спецификация. Модель не является копией API одного мессенджера.

## Архитектурные принципы

1. Интерфейс работает с единой моделью UniChat; каждый сервис подключается отдельным адаптером.
2. Все внешние идентификаторы храним строками: 64-битные ID нельзя безопасно преобразовывать в JavaScript Number.
3. ID чатов и сообщений привязаны к provider и конкретному аккаунту.
4. Возможности каждого адаптера описываются явно. Не поддерживаемая функция не должна имитироваться как настоящая.
5. Не храним пароли, коды входа, api_hash, bot-токены или пользовательские сессии в браузерном коде и публичном GitHub.
6. Время — ISO 8601 UTC. Оригинальные объекты API не становятся публичной моделью UI.

## Сущности

### MessengerAccount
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
    "privateChats": true,
    "basicGroups": true,
    "supergroups": true,
    "channels": true,
    "bots": true,
    "topics": true,
    "sendText": true,
    "sendMedia": true,
    "reactions": "provider-dependent",
    "stories": "provider-dependent",
    "calls": "provider-dependent",
    "miniApps": "provider-dependent"
  }
}
```
provider: telegram, whatsapp, max, other.
status: disconnected, connecting, connected, reauth_required, error.
Capabilities заполняются адаптером на основании реально реализованных и доступных методов.

### UnifiedChat
```json
{
  "id": "telegram:acc_telegram_01:chat:123456789",
  "provider": "telegram",
  "accountId": "acc_telegram_01",
  "providerChatId": "123456789",
  "type": "supergroup",
  "title": "Команда UniChat",
  "avatarUrl": null,
  "lastMessage": {
    "id": "telegram:acc_telegram_01:chat:123456789:message:55",
    "textPreview": "Обсудим обновление",
    "sentAt": "2026-12-23T12:30:00Z"
  },
  "unreadCount": 2,
  "isPinned": false,
  "isMuted": false,
  "lastActivityAt": "2026-12-23T12:30:00Z",
  "memberCount": 24,
  "isForum": true
}
```
type: private, basic_group, supergroup, channel, bot, secret, unknown.
memberCount и isForum необязательны. Для групповых супергрупп с темами isForum=true; сами темы будут отдельной сущностью UnifiedChatTopic, связанной с chatId.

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
    "isMe": false,
    "isBot": false
  },
  "kind": "text",
  "text": { "plain": "Привет!", "entities": [] },
  "attachments": [],
  "replyToMessageId": null,
  "threadId": null,
  "sentAt": "2026-12-23T12:30:00Z",
  "editedAt": null,
  "status": "received",
  "forwardInfo": null,
  "views": null,
  "reactions": []
}
```
kind: text, photo, video, document, voice, audio, sticker, animation, location, contact, poll, game, service, unsupported.
status: sending, sent, delivered, read, received, failed, unknown. Не выдумывать статусы, которых источник не сообщает.
Реакции, просмотры, пересылка и threadId опциональны: не все платформы их поддерживают.

### UnifiedContact
```json
{
  "id": "telegram:acc_telegram_01:user:987654321",
  "provider": "telegram",
  "accountId": "acc_telegram_01",
  "providerUserId": "987654321",
  "displayName": "Алексей",
  "username": "alex_example",
  "avatarUrl": null,
  "isBot": false
}
```
Не объединяем автоматически контакты из разных сервисов только по имени или фотографии.

### UnifiedChatTopic
```json
{
  "id": "telegram:acc_telegram_01:chat:123456789:topic:77",
  "provider": "telegram",
  "chatId": "telegram:acc_telegram_01:chat:123456789",
  "providerTopicId": "77",
  "title": "Разработка",
  "iconColor": null,
  "lastActivityAt": "2026-12-23T12:30:00Z"
}
```
Используется для форумных супергрупп/тем, если источник их предоставляет.

## Telegram: охват возможностей

Целевой список возможностей клиента, а не обещание, что все будут готовы в первой версии:

- Личные чаты и «Избранное».
- Группы: basic groups, супергруппы, участники, роли/права, администраторы, приглашения и управление участниками — поэтапно.
- Каналы: просмотр публикаций, комментарии через связанные группы, подписка/отписка и публикация только там, где API и права аккаунта это разрешают.
- Темы (форумные группы): список тем, отдельные ветки сообщений и ответы.
- Боты: список ботов, команды и подсказки команд, кнопки/клавиатуры, callback-кнопки, вложения, deep links, запуск ботов и Mini Apps там, где возможно безопасно поддержать webview и Telegram-совместимые API.
- Сообщения: редактирование/удаление, ответы, пересылка, закрепление, реакции, форматирование entities, медиа, документы, голосовые, опросы и геолокация — по мере реализации.
- Поиск, архив, папки/фильтры, закреплённые и непрочитанные чаты.
- Профили, контакты, блокировки и настройки приватности — только если соответствующие методы и UX будут реализованы корректно.
- Звонки, Stories, платежи, подарки и другие специальные функции требуют отдельной оценки. Их нельзя считать доступными только потому, что они есть в официальном приложении.

## Адаптеры

Общий контракт:
- connect() / getConnectionState()
- listChats() / getMessages(chatId, cursor)
- sendText(chatId, text, replyToMessageId?)
- sendAttachment(chatId, attachment)
- subscribeUpdates(handler)
- getCapabilities()
- platform-specific methods за отдельными интерфейсами для групп, каналов, тем, ботов и Mini Apps.

Платформенно-специфичные методы не нужно искусственно втискивать в универсальный API. Общие функции остаются едиными, специальные — доступны через расширения адаптера.

## Telegram: технический путь

Для пользовательского Telegram-аккаунта используем официальный TDLib, а не Bot API. TDLib предназначена для разработки сторонних клиентов и управляет сетевым взаимодействием, локальным хранилищем и последовательностью обновлений. Bot API предназначена для управления ботами разработчика, а не для чтения личных чатов пользователя.

TDLib различает личные чаты, базовые группы, супергруппы, каналы и секретные чаты. Секретные чаты имеют особые ограничения: они доступны только на устройстве, где были созданы/приняты, и не должны обещаться как синхронизируемые между устройствами.

Для интеграции потребуются собственные api_id и api_hash, полученные через my.telegram.org. Их нельзя публиковать. Пользовательские сессии и ключи локального хранилища должны быть защищены. В публичной версии приложения необходимо соблюдать официальные Telegram API Terms: корректно указывать использование Telegram API, не использовать официальный логотип Telegram как логотип UniChat, не нарушать приватность и поведение статусов.

## План реализации с iPhone и без бюджета

1. На GitHub Pages проверяем модель на демонстрационных данных. Это только UI, без входа в аккаунт и реальных сообщений.
2. Разрабатываем и проверяем нормализатор данных и контракт адаптера.
3. Выбираем способ запуска TDLib: нативное iOS-приложение или отдельная поддерживаемая web-сборка. Статический GitHub Pages сам по себе не запускает TDLib.
4. До реальной авторизации проектируем безопасное хранение сессии. Никогда не вводить Telegram-код на публичной странице-прототипе.
5. Подключаем сначала чтение чатов/истории, затем отправку, затем группы/темы/ботов и дополнительные возможности.

## Этап 0.5 — критерий готовности

Одна лента показывает демонстрационные private, group, channel и bot-чаты Telegram, а также чаты другого сервиса. Лента фильтруется и сортируется единообразно; у каждого чата видны тип и источник. Демоданные явно обозначены как демонстрационные.
