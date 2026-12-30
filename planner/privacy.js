// The public page and the in-app dialog share the same notice. No account is needed.
export const supportEmail = 'Artem.liubchenko.fr@gmail.com'
export const version = '2026-12-30'
export const operator = 'Любченко Артем Олегович'
export const locationLabel = { ru: 'Франция', uk: 'Франція', en: 'France', fr: 'France' }
const sections = {
  ru: [
    [
      'Кто отвечает за данные',
      'Разработчик Telegram-планера «Шо по делам» использует данные для работы календаря, расчёта заработка, ведения бюджета, синхронизации и напоминаний. Контакт для вопросов и запросов указан ниже.',
    ],
    [
      'На каком основании',
      'Вход, хранение ваших записей, расчёты и синхронизация нужны для выполнения соглашения (ст. 6(1)(b) GDPR). Без данных входа недоступен облачный планер. Подключение Google выполняется по вашему запросу. Напоминания основаны на отдельном согласии (ст. 6(1)(a)). Защита от чужого доступа служит законному интересу в безопасности сервиса (ст. 6(1)(f)). Для ответа на запросы о правах мы используем ваш адрес и текст письма в силу требований закона (ст. 6(1)(c)).',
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
      'Выбор напоминаний',
      'В настройках можно разрешить отправку задач боту или отозвать согласие. Планер работает и без этого. В облаке хранится последний выбор, его дата и версия. Отзыв не меняет законность прошлой обработки. После синхронизации отправляется запрос на отмену известных напоминаний. За старыми копиями и напоминаниями, которые остались у бота, обращайтесь по почте.',
    ],
    [
      'Где обрабатываются данные',
      'Сервер Railway и его том находятся в Амстердаме. Firebase Authentication обрабатывает данные в США. Расположение базы Firestore и гарантии международных передач ещё проверяются. Другие поставщики также могут обрабатывать данные вне ЕЭЗ. Сведения о применимых гарантиях и их копии можно запросить по почте.',
    ],
    [
      'Защита и старые записи',
      'Передача в облако идёт по HTTPS. Сквозного шифрования нет. Защитите доступ к устройству. Не вводите сведения о здоровье. Старую причину отсутствия планер заменяет нейтральной отметкой при следующем сохранении графика. В прежних копиях причина может остаться.',
    ],
    [
      'Сроки',
      'Записи нужны для ведения планера до закрытия аккаунта. Срок для неактивных аккаунтов и копий базы бота пока не установлен. Неактивность не запускает автоматическое удаление. Сведения, необходимые по закону или для защиты прав, могут храниться до прекращения такой необходимости. Локальные копии и отметка о принятии условий остаются до очистки хранилища.',
    ],
    [
      'Копии на устройстве и запросы',
      'Если вы включите копирование, на этом устройстве при работе с планером сохранится первая синхронизированная версия каждого дня. При обращении к хранилищу копии старше 7 дней удаляются. Ключ находится в браузере. Отключить и удалить эти копии можно в настройках. Скачанные файлы остаются у вас. При регистрации запроса на удаление в планере сохраняются номер и дата. Направьте номер по почте. После проверки удаление выполняется вручную.',
    ],
    [
      'Ваши права',
      'Вы можете запросить доступ, информацию об источниках и получателях, копию, перенос, исправление, ограничение или удаление данных, возразить против обработки на основании законного интереса и отозвать согласие. Решений с юридическими или сопоставимыми последствиями на основе автоматической обработки нет. В настройках можно скачать текущий планер и запросить удаление аккаунта. Можно обратиться в CNIL во Франции, в местный надзорный орган ЕС, к Уполномоченному Верховной Рады Украины по правам человека или в суд.',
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
      'Правові підстави',
      'Вхід, зберігання записів, розрахунки та синхронізація потрібні для виконання угоди (ст. 6(1)(b) GDPR). Без даних входу хмарний планер недоступний. Google підключається на ваш запит. Для нагадувань потрібна окрема згода (ст. 6(1)(a)). Захист від стороннього доступу є законним інтересом у безпеці сервісу (ст. 6(1)(f)). Для відповіді на запити щодо прав ми використовуємо вашу адресу та текст листа на виконання вимог закону (ст. 6(1)(c)).',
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
      'Вибір нагадувань',
      'У налаштуваннях можна дозволити надсилання завдань боту або відкликати згоду. Планер працює й без цього. У хмарі зберігаються останній вибір, дата й версія. Відкликання не впливає на правомірність попередньої обробки. Після синхронізації надсилається запит на скасування відомих нагадувань. Щодо старих копій і нагадувань, які залишилися у бота, звертайтеся поштою.',
    ],
    [
      'Де обробляються дані',
      'Сервер Railway та його диск розташовано в Амстердамі. Firebase Authentication обробляє дані у США. Регіон Firestore та гарантії міжнародної передачі ще перевіряються. Інші постачальники теж можуть обробляти дані за межами ЄЕЗ. Відомості про застосовні гарантії та їх копії можна отримати за запитом електронною поштою.',
    ],
    [
      'Захист і старі записи',
      'Для передачі у хмару використовується HTTPS. Наскрізного шифрування немає. Захистіть доступ до пристрою. Не вказуйте відомості про здоров’я. Стару причину відсутності планер замінює нейтральною позначкою під час наступного збереження графіка. У попередніх копіях причина може залишитися.',
    ],
    [
      'Строки',
      'Записи потрібні для ведення планера до закриття облікового запису. Строк для неактивних акаунтів і копій бази бота поки не встановлено. Неактивність не запускає автоматичне видалення. Відомості, необхідні за законом або для захисту прав, можуть зберігатися, поки існує така потреба. Локальні копії та позначка про прийняття умов залишаються до очищення сховища.',
    ],
    [
      'Копії на пристрої та запити',
      'Якщо ввімкнути копіювання, на пристрої під час роботи з планером зберігатиметься перша синхронізована версія кожного дня. Під час доступу до сховища копії старші за 7 днів видаляються. Ключ зберігається у браузері. Вимкнути й видалити копії можна в налаштуваннях. Завантажені файли залишаються у вас. Під час реєстрації запиту на видалення зберігаються номер і дата. Надішліть номер поштою. Після перевірки видалення виконується вручну.',
    ],
    [
      'Ваші права',
      'Ви можете вимагати доступу, відомостей про джерела й отримувачів, копії, перенесення, виправлення, обмеження або видалення даних, заперечити проти обробки на підставі законного інтересу та відкликати згоду. Автоматизованих рішень із правовими чи подібними наслідками немає. У налаштуваннях можна завантажити поточний планер і подати запит на видалення акаунту. Можна звернутися до CNIL у Франції, місцевого наглядового органу ЄС, Уповноваженого Верховної Ради України з прав людини або до суду.',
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
      'Legal grounds',
      'Sign-in, storage, calculations and sync are necessary to perform our agreement (GDPR Art. 6(1)(b)). Cloud access requires sign-in details. We link Google at your request. Reminders rely on separate consent (Art. 6(1)(a)). Preventing unauthorised access serves our legitimate interest in security (Art. 6(1)(f)). We use your email address and message to meet legal duties when handling rights requests (Art. 6(1)(c)).',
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
      'Reminder choices',
      'Allow the bot to receive tasks or withdraw consent in settings. You can use the planner either way. The latest choice, date and version are saved in the cloud. Withdrawal does not affect the lawfulness of earlier processing. After sync the app requests cancellation of known reminders. Email us about old copies or reminders still held by the bot.',
    ],
    [
      'Processing locations',
      'The Railway server and volume are in Amsterdam. Firebase Authentication processes data in the US. The Firestore region and international transfer safeguards are still being verified. Other providers may also process data outside the EEA. Email us for details and copies of applicable safeguards.',
    ],
    [
      'Security and older entries',
      'Cloud traffic uses HTTPS. There is no end-to-end encryption. Restrict access to your device. Do not enter health information. The planner replaces previous reasons for time off with a neutral marker the next time a schedule is saved. Older copies may still contain the reason.',
    ],
    [
      'How long data stays',
      'Your entries are needed to maintain the planner until account closure. There is currently no fixed retention period for inactive accounts or copies of the bot database. Inactivity does not trigger automatic deletion. Data needed to comply with law or defend claims may be kept while necessary. Local copies and acceptance of the terms remain until device storage is cleared.',
    ],
    [
      'Device backups and requests',
      'If you enable backups, the first synced version each day you use the planner is kept on this device. Copies older than 7 days are removed on access. The key stays in the browser. Disable and remove copies in settings. Downloads stay with you. Registering a deletion request stores a reference and date in the planner. Email the reference to us. Erasure is manual after verification.',
    ],
    [
      'Your rights',
      'You can request access, information about sources and recipients, a copy, portability, correction, restriction or erasure. You can object to processing based on legitimate interests and withdraw consent. There are no automated decisions with legal or similarly significant effects. Settings lets you download the current planner and request account deletion. You can complain to the French CNIL, a local EU supervisory authority or the Ukrainian Parliament Commissioner for Human Rights, or go to court.',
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
      'Bases légales',
      'La connexion, le stockage, les calculs et la synchronisation sont nécessaires à l’exécution du contrat (art. 6(1)(b) du RGPD). Sans données de connexion, l’accès au cloud est impossible. Google est associé à votre demande. Les rappels reposent sur un consentement distinct (art. 6(1)(a)). Prévenir les accès non autorisés relève de notre intérêt légitime à sécuriser le service (art. 6(1)(f)). Le traitement de votre e-mail et de votre demande d’exercice de droits répond à une obligation légale (art. 6(1)(c)).',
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
      'Choix des rappels',
      'Dans les réglages, autorisez l’envoi des tâches au bot ou retirez votre consentement. L’agenda fonctionne dans les deux cas. Le dernier choix, sa date et sa version sont enregistrés dans le cloud. Le retrait ne remet pas en cause la licéité du traitement antérieur. Après synchronisation, l’agenda demande l’annulation des rappels connus. Contactez-nous pour les anciennes copies et les rappels restant chez le bot.',
    ],
    [
      'Lieu de traitement',
      'Le serveur Railway et son volume se trouvent à Amsterdam. Firebase Authentication traite les données aux États-Unis. La région de Firestore et les garanties des transferts internationaux restent à vérifier. D’autres prestataires peuvent aussi traiter des données hors EEE. Vous pouvez nous demander par e-mail des précisions et une copie des garanties applicables.',
    ],
    [
      'Sécurité et anciennes entrées',
      'Les échanges avec le cloud utilisent HTTPS, sans chiffrement de bout en bout. Protégez l’accès à votre appareil. Ne saisissez pas de données de santé. Lors du prochain enregistrement du planning, l’ancien motif d’absence sera remplacé par une mention neutre. D’anciennes copies peuvent conserver ce motif.',
    ],
    [
      'Durées',
      'Les entrées servent à tenir votre agenda jusqu’à la fermeture du compte. Aucune durée fixe n’est définie pour les comptes inactifs ni pour les copies de la base du bot. L’inactivité ne déclenche pas d’effacement automatique. Les données requises par la loi ou pour défendre des droits peuvent être conservées le temps nécessaire. Les copies locales et l’acceptation des conditions restent sur l’appareil jusqu’à l’effacement du stockage.',
    ],
    [
      'Copies et demandes',
      'Si vous activez les copies, la première version synchronisée de chaque jour d’utilisation est conservée sur cet appareil. Les copies de plus de 7 jours sont effacées lors de l’accès au stockage. La clé reste dans le navigateur. Vous pouvez désactiver et effacer les copies dans les réglages. Les fichiers téléchargés restent chez vous. La référence et la date de la demande de suppression sont enregistrées dans l’agenda. Envoyez-nous la référence par e-mail. La suppression est manuelle après vérification.',
    ],
    [
      'Vos droits',
      'Vous pouvez demander l’accès, les sources et destinataires, une copie, la portabilité, la rectification, la limitation ou l’effacement, vous opposer au traitement fondé sur l’intérêt légitime et retirer votre consentement. Aucune décision automatisée n’a d’effet juridique ou similaire significatif. Dans les réglages, vous pouvez télécharger l’agenda actuel et demander la suppression du compte. Vous pouvez saisir la CNIL en France, une autorité de contrôle locale de l’UE, le commissaire aux droits de l’homme du Parlement ukrainien ou la justice.',
    ],
    [
      'Contacter le développeur',
      'Décrivez votre demande par e-mail. N’envoyez jamais de mots de passe, de codes de connexion ou de liens d’association.',
    ],
  ],
}
const terms = {
  ru: [
    [
      'О сервисе',
      '«Шо по делам» — бесплатный личный планер в Telegram. Принимая условия, вы просите предоставить календарь, учёт смен и бюджета, а при входе — синхронизацию. Вы распоряжаетесь своими записями. Данные обрабатываются для работы выбранных функций.',
    ],
    [
      'Как пользоваться',
      'Ведите собственный планер. Не вводите медицинские сведения, пароли, банковские реквизиты или чужие персональные данные. Не нарушайте права других людей и не пытайтесь получить доступ к чужим записям.',
    ],
    [
      'Доступ и ссылки',
      'Защищайте Telegram и Google. Подключайте только свой Google-аккаунт. Получатель ссылки на планы может скопировать и переслать их. Отозвать ссылку после отправки нельзя. Для сторонних сервисов действуют их собственные условия.',
    ],
    [
      'Расчёты и уведомления',
      'Проверяйте суммы, курсы и даты самостоятельно. Расчёты приблизительные, финансовые рекомендации не предоставляются. При отсутствии сети возможны задержки синхронизации и напоминаний. Делайте копии важных записей.',
    ],
    [
      'Завершение и изменения',
      'Вы можете отказаться от напоминаний, прекратить использование и запросить удаление аккаунта в настройках или по почте. О существенных изменениях условий мы сообщим в планере до их принятия. Ваши обязательные права по закону сохраняются.',
    ],
  ],
  uk: [
    [
      'Про сервіс',
      '«Шо по делам» — безкоштовний особистий планер у Telegram. Приймаючи умови, ви просите надати календар, облік змін і бюджету, а після входу — синхронізацію. Ви розпоряджаєтесь своїми записами. Дані обробляються для роботи обраних функцій.',
    ],
    [
      'Як користуватися',
      'Ведіть власний планер. Не вводьте медичні відомості, паролі, банківські реквізити чи чужі персональні дані. Не порушуйте права інших людей і не намагайтеся отримати доступ до чужих записів.',
    ],
    [
      'Доступ і посилання',
      'Захищайте Telegram і Google. Підключайте лише власний акаунт Google. Одержувач посилання на плани може скопіювати й переслати їх. Відкликати посилання після надсилання неможливо. Для сторонніх сервісів діють їхні умови.',
    ],
    [
      'Розрахунки та сповіщення',
      'Самостійно перевіряйте суми, курси й дати. Розрахунки орієнтовні, фінансові рекомендації не надаються. Без мережі синхронізація та нагадування можуть затримуватися. Робіть копії важливих записів.',
    ],
    [
      'Завершення та зміни',
      'Ви можете відмовитися від нагадувань, припинити користування й запросити видалення акаунту в налаштуваннях або поштою. Про суттєві зміни умов повідомимо у планері до їх прийняття. Ваші гарантовані законом права зберігаються.',
    ],
  ],
  en: [
    [
      'The service',
      '“Шо по делам” is a free personal planner in Telegram. By accepting these terms you request a calendar, shift and budget tracking, and sync when signed in. You retain control of your entries. We process data to provide the features you choose.',
    ],
    [
      'Acceptable use',
      'Use your own planner. Do not enter medical information, passwords, banking details or anyone else’s personal data. Respect other people’s rights and do not try to access their entries.',
    ],
    [
      'Access and links',
      'Protect your Telegram and Google accounts. Link only your own Google account. Recipients can copy and forward shared plans. A sent link cannot be revoked. Third-party services have their own terms.',
    ],
    [
      'Calculations and notifications',
      'Check amounts, exchange rates and dates yourself. Estimates are approximate and we provide no financial advice. Network outages can delay sync and reminders. Keep a copy of important entries.',
    ],
    [
      'Leaving and changes',
      'You can disable reminders, stop using the service and request account deletion in settings or by email. We will show material changes to these terms in the planner before asking you to accept them. Your mandatory legal rights remain in force.',
    ],
  ],
  fr: [
    [
      'Le service',
      '« Шо по делам » est un agenda personnel gratuit dans Telegram. En acceptant ces conditions, vous demandez un calendrier, le suivi des horaires et du budget, et la synchronisation après connexion. Vous gardez le contrôle de vos entrées. Vos données servent aux fonctions choisies.',
    ],
    [
      'Utilisation',
      'Utilisez votre propre agenda. Ne saisissez ni informations médicales, ni mots de passe, ni coordonnées bancaires, ni données personnelles de tiers. Respectez les droits d’autrui et ne tentez pas d’accéder aux entrées des autres.',
    ],
    [
      'Accès et liens',
      'Protégez vos comptes Telegram et Google. Associez uniquement votre propre compte Google. Les destinataires peuvent copier et transmettre vos projets. Un lien envoyé ne peut pas être révoqué. Les services tiers appliquent leurs propres conditions.',
    ],
    [
      'Calculs et notifications',
      'Vérifiez les montants, taux de change et dates. Les estimations sont indicatives. Nous ne fournissons aucun conseil financier. Les coupures de réseau peuvent retarder la synchronisation et les rappels. Gardez une copie des entrées importantes.',
    ],
    [
      'Fin et modifications',
      'Vous pouvez désactiver les rappels, quitter le service et demander la suppression de votre compte dans les réglages ou par e-mail. Toute modification importante sera présentée dans l’agenda avant acceptation. Vos droits impératifs restent applicables.',
    ],
  ],
}
function documentText(lang, rows) {
  const content = rows.map(([title, text]) => `<h3>${title}</h3><p>${text}</p>`)
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(version))
  return `<article class="privacy-text"><small>${date}</small><strong>${operator} · ${locationLabel[lang]}</strong><br><a href="mailto:${supportEmail}">${supportEmail}</a>${content.join('')}<p>${supportEmail}</p></article>`
}
export const privacyText = (lang) => documentText(lang, sections[lang])
export const termsText = (lang) => documentText(lang, terms[lang])
