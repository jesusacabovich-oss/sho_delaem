// The public page and the in-app dialog share the same notice. No account is needed.
export const supportEmail = 'Artem.liubchenko.fr@gmail.com'
const sections = {
  ru: [
    [
      'Кто отвечает за данные',
      'Разработчик Telegram-планера «Шо по делам» использует данные для работы календаря, расчёта заработка, ведения бюджета, синхронизации и напоминаний. Контакт для вопросов и запросов указан ниже.',
    ],
    [
      'Вход и синхронизация',
      'При запуске из Telegram сервер на Railway проверяет подписанные данные запуска, включая ваш Telegram ID. Для входа используется Firebase Authentication. Google подключается по желанию. После подтверждения адреса связанный аккаунт сможет читать и менять все записи. Для связи используются идентификатор аккаунта и электронная почта.',
    ],
    [
      'Что сохраняется',
      'В облачном режиме Google Cloud Firestore хранит задачи, заметки, даты, смены, графики, исключения, ставки, операции, лимиты, настройки и очередь напоминаний. В локальном режиме записи остаются в хранилище браузера. На устройстве также могут оставаться черновики, локальные копии и настройки вида.',
    ],
    [
      'Напоминания и другие сервисы',
      'Для напоминаний бот получает данные задач, включая названия, заметки, даты, время, статус, язык и часовой пояс. Сервер хранит данные напоминаний, а Telegram доставляет сообщения. Страницы размещены на GitHub Pages. Для курсов сервис Frankfurter получает коды валют без ваших сумм. При сетевых запросах сервисы могут получать технические данные, включая IP-адрес.',
    ],
    [
      'Когда вы делитесь планами',
      'Ссылка содержит период, названия, даты и время выбранных задач. Любой, у кого есть ссылка, может прочитать и переслать эти сведения. Изменение или удаление записи не отзывает уже отправленную ссылку.',
    ],
    [
      'Хранение и удаление',
      'Записи нужны, пока вы ведёте планер. Очистить отдельные разделы можно в настройках. Отключение Google прекращает доступ через эту привязку, но сохраняет записи. Очистка браузера может уничтожить несинхронизированные данные. Для получения копии, исправления или удаления данных, включая аккаунт и напоминания, напишите разработчику. Может потребоваться подтверждение владения аккаунтом.',
    ],
    [
      'Связаться с разработчиком',
      'Опишите запрос в письме. Не отправляйте пароли, коды входа или ссылки подключения.',
    ],
  ],
  uk: [
    [
      'Хто відповідає за дані',
      'Розробник Telegram-планера «Шо по делам» використовує дані для роботи календаря, розрахунку заробітку, ведення бюджету, синхронізації та нагадувань. Контакт для запитів наведено нижче.',
    ],
    [
      'Вхід і синхронізація',
      'Під час запуску з Telegram сервер на Railway перевіряє підписані дані запуску, зокрема ваш Telegram ID. Для входу використовується Firebase Authentication. Google підключається за бажанням. Після підтвердження адреси пов’язаний обліковий запис зможе читати та змінювати всі записи. Для зв’язку використовуються ідентифікатор облікового запису й електронна пошта.',
    ],
    [
      'Що зберігається',
      'У хмарному режимі Google Cloud Firestore зберігає завдання, нотатки, дати, зміни, графіки, винятки, ставки, операції, ліміти, налаштування й чергу нагадувань. У локальному режимі записи залишаються у сховищі браузера. На пристрої також можуть залишатися чернетки, локальні копії та параметри відображення.',
    ],
    [
      'Нагадування та інші сервіси',
      'Для нагадувань бот отримує дані завдань, зокрема назви, нотатки, дати, час, стан, мову й часовий пояс. Сервер зберігає дані нагадувань, а Telegram доставляє повідомлення. Сторінки розміщені на GitHub Pages. Для курсів сервіс Frankfurter отримує коди валют без ваших сум. Під час мережевих запитів сервіси можуть отримувати технічні дані, зокрема IP-адресу.',
    ],
    [
      'Коли ви ділитеся планами',
      'Посилання містить період, назви, дати й час вибраних завдань. Кожен, хто має посилання, може прочитати й переслати ці відомості. Зміна або видалення запису не відкликає вже надіслане посилання.',
    ],
    [
      'Зберігання та видалення',
      'Записи потрібні, поки ви користуєтеся планером. Очистити окремі розділи можна в налаштуваннях. Відключення Google припиняє доступ через цей зв’язок, але зберігає записи. Очищення браузера може знищити несинхронізовані дані. Щоб отримати копію, виправити або видалити дані, зокрема обліковий запис і нагадування, напишіть розробнику. Може знадобитися підтвердження права на обліковий запис.',
    ],
    [
      'Зв’язатися з розробником',
      'Опишіть запит у листі. Не надсилайте паролі, коди входу або посилання для підключення.',
    ],
  ],
  en: [
    [
      'Who handles your data',
      'The developer of the Telegram planner “Шо по делам” uses your data to run your calendar, calculate earnings, track your budget, sync entries and send reminders. Contact details are below.',
    ],
    [
      'Sign-in and sync',
      'When you open the planner from Telegram, a server hosted on Railway verifies signed launch data, including your Telegram ID. Sign-in uses Firebase Authentication. Linking Google is optional. Once you confirm your email, the linked account can read and change all entries. The link uses your account ID and email address.',
    ],
    [
      'What is saved',
      'In cloud mode, Google Cloud Firestore stores tasks, notes, dates, shifts, schedules, exceptions, pay rates, transactions, limits, preferences and pending reminders. In local mode, entries stay in browser storage. Drafts, local copies and display preferences may also remain on your device.',
    ],
    [
      'Reminders and other services',
      'For reminders, the bot receives task information including titles, notes, dates, times, status, language and time zone. The server stores reminder data and Telegram delivers the messages. GitHub Pages hosts the app. Frankfurter receives currency codes to provide exchange rates, without your balances. Network requests may expose technical information such as your IP address to these services.',
    ],
    [
      'When you share plans',
      'A link contains the date range and the titles, dates and times of selected tasks. Anyone with the link can read and forward this information. Editing or deleting an entry does not revoke a link you have already sent.',
    ],
    [
      'Retention and deletion',
      'Entries are needed while you use the planner. You can clear individual sections in settings. Unlinking Google removes access through that link and keeps your entries. Clearing browser storage may erase unsynced data. To request a copy, correction or deletion of your data, including your account and reminders, contact the developer. You may need to verify account ownership.',
    ],
    [
      'Contact the developer',
      'Describe your request by email. Never send passwords, sign-in codes or account linking URLs.',
    ],
  ],
  fr: [
    [
      'Qui traite vos données',
      'Le développeur de l’agenda Telegram « Шо по делам » utilise vos données pour gérer le calendrier, calculer vos gains, suivre votre budget, synchroniser les entrées et envoyer des rappels. Ses coordonnées figurent ci-dessous.',
    ],
    [
      'Connexion et synchronisation',
      'À l’ouverture depuis Telegram, un serveur hébergé sur Railway vérifie les données de lancement signées, dont votre identifiant Telegram. La connexion utilise Firebase Authentication. L’association à Google est facultative. Une fois votre adresse confirmée, le compte associé peut lire et modifier toutes vos entrées. L’association utilise votre identifiant de compte et votre adresse e-mail.',
    ],
    [
      'Données enregistrées',
      'En mode cloud, Google Cloud Firestore conserve les tâches, notes, dates, horaires, plannings, exceptions, taux horaires, opérations, plafonds, préférences et rappels en attente. En mode local, les entrées restent dans le stockage du navigateur. Les brouillons, les copies locales et les options d’affichage peuvent aussi rester sur votre appareil.',
    ],
    [
      'Rappels et autres services',
      'Pour les rappels, le bot reçoit les titres, notes, dates, heures et états des tâches, la langue et le fuseau horaire. Le serveur stocke les données des rappels et Telegram transmet les messages. GitHub Pages héberge les pages. Frankfurter reçoit les codes des devises pour fournir les taux de change, sans vos montants. Lors des requêtes, ces services peuvent recevoir des données techniques, dont votre adresse IP.',
    ],
    [
      'Partage de vos projets',
      'Un lien contient la période, les titres, les dates et les heures des tâches choisies. Toute personne disposant du lien peut lire et transmettre ces informations. Modifier ou supprimer une entrée ne révoque pas un lien déjà envoyé.',
    ],
    [
      'Conservation et suppression',
      'Les entrées sont nécessaires tant que vous utilisez l’agenda. Vous pouvez effacer des rubriques dans les réglages. Dissocier Google met fin à cet accès et conserve vos entrées. Effacer le stockage du navigateur peut supprimer les données non synchronisées. Pour demander une copie, une correction ou la suppression de vos données, y compris le compte et les rappels, contactez le développeur. Une vérification de la propriété du compte peut être nécessaire.',
    ],
    [
      'Contacter le développeur',
      'Décrivez votre demande par e-mail. N’envoyez jamais de mots de passe, de codes de connexion ou de liens d’association.',
    ],
  ],
}

export function privacyText(lang) {
  const content = sections[lang].map(([title, text]) => `<h3>${title}</h3><p>${text}</p>`)
  return `<article class="privacy-text">${content.join('')}<a href="mailto:${supportEmail}">${supportEmail}</a></article>`
}
