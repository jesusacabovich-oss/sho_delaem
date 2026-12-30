export const langs = { ru: 'Русский', uk: 'Українська', en: 'English', fr: 'Français' }
export function supportedLanguage(...choices) {
  for (const choice of choices) {
    const code = choice?.toLowerCase().split(/[-_]/)[0]
    if (Object.hasOwn(langs, code)) return code
  }
  return 'ru'
}
const keys = Object.keys(langs)
const strings = `login|Войти с Google|Увійти з Google|Sign in with Google|Connexion Google
connectGoogle|Подключить Google|Підключити Google|Connect Google|Associer Google
googleHint|Продолжайте, только если сами начали подключение в Telegram. После входа подтвердите адрес в планере.|Продовжуйте, лише якщо ви самі почали підключення в Telegram. Після входу підтвердьте адресу в планері.|Continue only if you started linking your account in Telegram. After signing in, confirm your email in the planner.|Continuez uniquement si vous avez lancé l’association dans Telegram. Après la connexion, confirmez votre adresse e-mail dans l’agenda.
googleChoose|Выбрать аккаунт Google|Вибрати обліковий запис Google|Choose a Google account|Choisir un compte Google
googleWait|Подключение…|Підключення…|Connecting…|Connexion en cours…
googleConfirm|Вернитесь в Telegram и подтвердите адрес {email} в планере. Эту вкладку можно закрыть.|Поверніться в Telegram і підтвердьте адресу {email} у планері. Цю вкладку можна закрити.|Return to Telegram and confirm {email} in the planner. You can close this tab.|Retournez dans Telegram et confirmez l’adresse {email} dans l’agenda. Vous pouvez fermer cet onglet.
googleInvalid|Ссылка недействительна или устарела. Начните подключение заново в Telegram.|Посилання недійсне або застаріло. Почніть підключення знову в Telegram.|This link is invalid or has expired. Start again in Telegram.|Ce lien est invalide ou a expiré. Relancez l’association dans Telegram.
googleFailed|Не удалось войти. Повторите попытку или начните подключение заново в Telegram.|Не вдалося ввійти. Спробуйте ще раз або почніть підключення знову в Telegram.|Sign-in failed. Try again or restart the process in Telegram.|Échec de la connexion. Réessayez ou relancez l’association dans Telegram.
googleOffline|Не удалось загрузить страницу входа. Проверьте соединение и начните подключение заново в Telegram.|Не вдалося завантажити сторінку входу. Перевірте з’єднання та почніть підключення знову в Telegram.|Couldn’t load sign-in. Check your connection and start again in Telegram.|Impossible de charger la page de connexion. Vérifiez votre connexion et recommencez dans Telegram.
grantGoogle|Этот аккаунт получит доступ к чтению и изменению всех записей.|Цей акаунт зможе читати й змінювати всі записи.|This account can read and modify all records.|Ce compte pourra lire et modifier toutes les entrées.
disconnectGoogle|Отключить Google|Відключити Google|Disconnect Google|Dissocier Google
legacyLocal|Добавить прежние записи|Додати попередні записи|Add older records|Ajouter les anciennes données
linkDevice|Подключить Telegram|Підключити Telegram|Link Telegram|Associer Telegram
guide|Скопируйте код. Откройте планер в браузере, войдите через Google и вставьте код в «Подключить Telegram». Код действует 10 минут. Никому его не отправляйте.|Скопіюйте код. Відкрийте планер у браузері, увійдіть через Google та вставте код у «Підключити Telegram». Код діє 10 хвилин. Не надсилайте його іншим.|Copy the code. Open the planner in your browser, sign in with Google and paste it under Link Telegram. Valid for 10 minutes. Keep it private.|Copiez le code. Ouvrez le planning dans le navigateur, connectez-vous avec Google et collez le code dans Associer Telegram. Valable 10 minutes. Gardez-le secret.
browser|Открыть в браузере|Відкрити в браузері|Open in browser|Ouvrir dans le navigateur
authorize|Вставьте код только со своего устройства. Оно получит доступ ко всем записям и сможет менять их.|Вставте код лише зі свого пристрою. Він отримає доступ до всіх записів і зможе їх змінювати.|Paste the code from your own device only. It will be able to read and edit all records.|Collez le code de votre propre appareil uniquement. Il pourra lire et modifier toutes les données.
approve|Открыть планер этого аккаунта на устройстве?|Відкрити планер цього акаунта на пристрої?|Open this account on this device?|Ouvrir ce compte sur cet appareil ?
offline|На устройстве|На пристрої|On device|Sur cet appareil
noSetup|Владелец ещё не подключил Firebase. Доступен локальный режим.|Власник ще не підключив Firebase. Доступний локальний режим.|Firebase is not configured. Local mode only.|Firebase non configuré. Mode local uniquement.
online|Синхронизировано|Синхронізовано|Synced|Synchronisé
saving|Сохранение…|Збереження…|Saving…|Enregistrement…
issue|Нет подтверждения из облака. Проверьте сеть и доступ.|Немає підтвердження з хмари. Перевірте мережу та доступ.|Cloud not confirmed. Check connection and access.|Cloud non confirmé. Vérifiez la connexion et les droits.
conflict|В облаке другая версия. При загрузке несохранённые изменения пропадут.|У хмарі інша версія. Завантаження скасує незбережені зміни.|The cloud version has changed. Reloading discards unsaved edits.|La version en ligne a changé. Le rechargement effacera les modifications locales.
reloadCloud|Загрузить из облака|Завантажити з хмари|Reload cloud data|Recharger le cloud
discardDraft|Отменить несохранённые изменения на этом устройстве?|Відкинути незбережені зміни на цьому пристрої?|Discard unsynced edits on this device?|Ignorer les changements locaux non synchronisés ?
logout|Выйти|Вийти|Sign out|Déconnexion
devices|Устройства|Пристрої|Devices|Appareils
unlink|Отключить устройство|Від’єднати пристрій|Disconnect device|Déconnecter l’appareil
migrate|Добавить записи с устройства|Додати записи з пристрою|Add records from this device|Ajouter les données de cet appareil
migrateAsk|Это ваши записи? Добавить их в аккаунт? При совпадении сохранятся облачные записи. Локальная копия останется на устройстве.|Це ваші записи? Додати до акаунта? При збігу залишаться хмарні записи. Локальна копія збережеться.|Are these your records? Add them to your account? Cloud entries win on matching IDs. Local copies stay on this device.|Ces données sont-elles à vous ? Les ajouter au compte ? Les données cloud ont priorité. La copie locale sera conservée.
jump|Записи за другие периоды|Записи за інші періоди|Other periods|Autres périodes
plannedIncome|Плановые поступления|Заплановані надходження|Planned income|Revenus prévus
planIncome|Запланировать доход|Запланувати дохід|Plan income|Prévoir un revenu
planBill|Запланировать платёж|Запланувати платіж|Plan a payment|Prévoir un paiement
regular|Добавить поступление|Додати надходження|Add planned income|Ajouter un revenu
expected|Ожидается|Очікується|Expected|En attente
received|Получено|Отримано|Received|Reçu
receive|Подтвердить получение|Підтвердити отримання|Mark received|Confirmer la réception
first|Дата первого поступления|Дата першого надходження|First payment date|Premier versement
potential|Потенциальный заработок|Потенційний заробіток|Potential earnings|Gains potentiels
credit|В бюджет|У бюджет|Add to budget|Ajouter au budget
credited|Зачислено|Зараховано|Credited|Crédité
undo|Вернуть в потенциальный заработок?|Повернути до потенційного заробітку?|Return to potential earnings?|Reclasser en gains potentiels ?
bill|Обязательный платёж|Обов’язковий платіж|Required payment|Paiement obligatoire
payments|Платежи|Платежі|Payments|Paiements
planned|Обязательные платежи|Обов’язкові платежі|Required payments|Paiements obligatoires
prev|Предыдущий месяц|Попередній місяць|Previous month|Mois précédent
next|Следующий месяц|Наступний місяць|Next month|Mois suivant
prevWeek|Предыдущая неделя|Попередній тиждень|Previous week|Semaine précédente
nextWeek|Следующая неделя|Наступний тиждень|Next week|Semaine suivante
collapseWeek|Свернуть до недели|Згорнути до тижня|Show week|Voir la semaine
expandMonth|Показать месяц|Показати місяць|Show month|Voir le mois
reserve|К оплате|До сплати|Due|À payer
available|После платежей|Після платежів|After bills|Après paiements
paid|Оплачено|Сплачено|Paid|Payé
mark|Отметить оплату|Позначити оплату|Mark paid|Marquer payé
frequency|Периодичность|Періодичність|Frequency|Fréquence
once|Один раз|Один раз|Once|Une seule fois
daily|Каждый день|Щодня|Every day|Tous les jours
weekly|Каждую неделю|Щотижня|Every week|Chaque semaine
biweekly|Раз в две недели|Раз на два тижні|Every two weeks|Toutes les deux semaines
monthly|Каждый месяц|Щомісяця|Every month|Tous les mois
quarterly|Раз в три месяца|Раз на три місяці|Every three months|Tous les trois mois
yearly|Каждый год|Щороку|Every year|Tous les ans
custom|Свой интервал|Власний інтервал|Custom interval|Intervalle personnalisé
customLabel|Раз в {0}|Раз на {0}|Every {0}|Intervalle de {0}
moreDates|Ещё даты|Ще дати|More dates|Autres dates
countUnits|Количество|Кількість|Number|Nombre
periodUnit|Период|Період|Unit|Unité
period_day|Дни|Дні|Days|Jours
period_week|Недели|Тижні|Weeks|Semaines
period_month|Месяцы|Місяці|Months|Mois
period_year|Годы|Роки|Years|Années
unit_day|дн.|дн.|d|j
unit_week|нед.|тиж.|wk|sem.
unit_month|мес.|міс.|mo|mois
unit_year|г.|р.|yr|an(s)
nextDates|Далее|Далі|Next dates|À suivre
editFrequency|Изменить периодичность|Змінити періодичність|Change frequency|Modifier la fréquence
applyFrom|Начиная с|Починаючи з|Starting on|À partir du
changeHint|Предыдущие даты и проведённые операции сохранятся.|Попередні дати та проведені операції збережуться.|Earlier dates and confirmed transactions will be kept.|Les dates précédentes et les opérations confirmées seront conservées.
applyUntil|До следующего изменения|До наступної зміни|Until next change|Jusqu’au prochain changement
stop|Прекратить с этой даты|Припинити з цієї дати|Stop from this date|Arrêter à cette date
erase|Убрать|Прибрати|Remove|Retirer
repeats|Повторы|Повтори|Repeats|Récurrences
seriesManage|Управление и отмена повторов|Керування та скасування повторів|Manage and cancel repeats|Gérer et annuler les répétitions
seriesHeading|Регулярные операции|Регулярні операції|Recurring transactions|Opérations récurrentes
seriesIncome|Поступления|Надходження|Income|Revenus
seriesNext|Далее|Далі|Next|À venir
seriesEmpty|Нет предстоящих регулярных платежей и поступлений.|Немає майбутніх регулярних платежів і надходжень.|There are no upcoming recurring payments or income.|Aucun paiement ni revenu récurrent à venir.
cancelAction|Отменить|Скасувати|Cancel|Annuler
cancelSeries|Отменить повторы|Скасувати повтори|Cancel repeats|Annuler les répétitions
cancelSeriesQ|Отменить повторы?|Скасувати повтори?|Cancel repeats?|Annuler les répétitions ?
seriesCutoff|Начиная с {0} эта операция больше не будет повторяться в планере.|Починаючи з {0} ця операція більше не повторюватиметься у планері.|This transaction will stop recurring in the planner from {0} onward.|Cette opération ne se répétera plus dans le planificateur à partir du {0}.
seriesBack|Назад|Назад|Back|Retour
seriesStopped|Повторы отменены|Повтори скасовано|Repeats cancelled|Répétitions annulées
seriesRefresh|Данные изменились. Проверьте синхронизацию и откройте список заново.|Дані змінилися. Перевірте синхронізацію й відкрийте список знову.|The data changed. Check sync and reopen the list.|Les données ont changé. Vérifiez la synchronisation et rouvrez la liste.
stopQ|Убрать из плана с {0} и далее? Проведённые операции сохранятся.|Прибрати з плану з {0} і далі? Проведені операції збережуться.|Remove from the plan from {0} onward? Confirmed transactions will be kept.|Retirer du planning à partir du {0} ? Les opérations confirmées seront conservées.
collapse|Свернуть|Згорнути|Collapse|Réduire
expand|Развернуть|Розгорнути|Expand|Développer
from|С|З|From|Début
to|До|До|To|Fin
interval|По времени|За часом|Start and end|Horaires
manual|Вручную|Вручну|Manual|Durée
removeBoth|Удалить обе части ночной смены и связанные доходы?|Видалити обидві частини нічної зміни та пов’язані доходи?|Delete both parts of the overnight shift and related earnings?|Supprimer les deux parties de la session et les revenus associés ?
allBalance|Баланс всех валют|Баланс усіх валют|Balance in all currencies|Solde toutes devises
ratesWait|Загружаем курсы…|Завантажуємо курси…|Loading rates…|Chargement des taux…
ratesMissing|Нет курса для пересчёта|Немає курсу для перерахунку|Exchange rate unavailable|Taux indisponible
ratesLast|Курсы валют|Курси валют|Exchange rates|Taux de change
night|Следующий день|Наступний день|Next day|Jour suivant
removePaid|Удалить смену и связанный доход?|Видалити зміну й відповідний дохід?|Delete shift and related income?|Supprimer la session et son revenu ?
planner|Планер|Планер|Planner|Agenda
summary|Сводка|Зведення|Summary|Bilan
monthSummary|За месяц|За місяць|Monthly summary|Bilan du mois
tasks|Задачи|Завдання|Tasks|Tâches
allTasks|Все задачи|Усі завдання|All tasks|Toutes les tâches
backToDay|К дате|До дати|Back to day|Voir le jour
deleteTask|Удалить задачу|Видалити завдання|Delete task|Supprimer la tâche
work|Работа|Робота|Work|Travail
budget|Бюджет|Бюджет|Budget|Budget
hours|Часы|Години|Hours|Heures
workedHours|Отработанные часы|Відпрацьовані години|Hours worked|Heures travaillées
pay|Заработок|Заробіток|Earnings|Rémunération
left|Остаток лимита|Залишок ліміту|Budget left|Budget restant
limit|Лимит на месяц|Ліміт на місяць|Monthly limit|Plafond mensuel
income|Доходы|Доходи|Income|Revenus
expense|Расходы|Витрати|Expenses|Dépenses
addIncome|Добавить доход|Додати дохід|Add income|Ajouter un revenu
addExpense|Добавить расход|Додати витрату|Add expense|Ajouter une dépense
balance|Баланс|Баланс|Balance|Solde
today|Сегодня|Сьогодні|Today|Aujourd’hui
all|Все|Усі|All|Tout
done|Готово|Готово|Done|Terminées
day|Прогресс дня|Прогрес дня|Daily progress|Progression du jour
cal|Календарь|Календар|Calendar|Calendrier
new|Новая задача|Нове завдання|New task|Nouvelle tâche
name|Название|Назва|Title|Titre
note|Заметки|Нотатки|Notes|Notes
date|Дата|Дата|Date|Date
addEntry|Добавить запись|Додати запис|Add an entry|Ajouter une entrée
time|Начало|Початок|Start time|Début
endTime|Окончание|Завершення|End time|Fin
clearEnd|Без окончания|Без завершення|Remove end time|Retirer la fin
needStart|Укажите время начала.|Вкажіть час початку.|Enter a start time.|Indiquez l’heure de début.
sameTime|Начало и окончание совпадают.|Початок і завершення збігаються.|Choose a different end time.|Choisissez une autre heure de fin.
editTask|Изменить задачу|Змінити завдання|Edit task|Modifier la tâche
rem|Напомнить|Нагадати|Remind me|Rappel
start|В начале|На початку|At start|Au début
before|За {0} мин|За {0} хв|{0} min before|{0} min avant
save|Сохранить|Зберегти|Save|Enregistrer
cancel|Отмена|Скасувати|Cancel|Annuler
del|Удалить запись?|Видалити запис?|Delete entry?|Supprimer cette entrée ?
empty|Записей пока нет|Записів ще немає|No entries yet|Aucune entrée
rotationTitle|График работы|Графік роботи|Work schedule|Planning de travail
cycle|График|Графік|Schedule|Planning
cycleHint|5/2, 2/2, 3/3 или свой цикл рабочих и выходных дней.|5/2, 2/2, 3/3 або власний цикл робочих і вихідних днів.|5/2, 2/2, 3/3 or your own pattern of workdays and days off.|5/2, 2/2, 3/3 ou un cycle personnalisé de travail et de repos.
createRotation|Добавить график|Додати графік|Add schedule|Créer un planning
editRotation|Изменить|Змінити|Edit|Modifier
stopRotation|Остановить|Зупинити|Stop|Arrêter
stopRotationQ|Остановить график «{0}» с сегодняшнего дня? Учтённые смены и заработок сохранятся.|Зупинити графік «{0}» від сьогодні? Враховані зміни та заробіток збережуться.|Stop “{0}” from today? Recorded shifts and earnings will be kept.|Arrêter « {0} » à partir d’aujourd’hui ? Les postes enregistrés et les gains seront conservés.
duplicateRotation|Такой график уже есть. Его можно изменить в разделе «Работа».|Такий графік уже є. Його можна змінити в розділі «Робота».|This schedule already exists. Edit it under Work.|Ce planning existe déjà. Modifiez-le dans Travail.
workDays|Рабочие дни|Робочі дні|Days on|Jours travaillés
restDays|Выходные|Вихідні|Days off|Jours de repos
rotationStart|Первая смена|Перша зміна|First shift|Premier poste
rotationEnd|Последняя (необяз.)|Остання (необов.)|Until (optional)|Fin (facultative)
defaultShift|Смена|Зміна|Shift|Poste
dayOff|Выходной по графику|Вихідний за графіком|Scheduled day off|Jour de repos prévu
absenceTitle|Отметить отсутствие|Позначити відсутність|Mark time off|Signaler une absence
absences|Отсутствия|Відсутність|Time off|Absences
off|Отсутствие|Відсутність|Time off|Absence
restoreShift|Вернуть смену|Повернути зміну|Restore shift|Rétablir le poste
absenceHint|Изменится только выбранная смена. Остальной график останется прежним.|Зміниться лише обрана зміна. Решта графіка залишиться без змін.|Only this shift will change. The rest of the schedule stays the same.|Seul ce poste changera. Le reste du planning restera inchangé.
notScheduled|На эту дату нет смены. Выберите рабочий день.|На цю дату немає зміни. Виберіть робочий день.|No shift on this date. Choose a workday.|Aucun poste à cette date. Choisissez un jour travaillé.
alreadyWorked|Смена уже учтена. Выберите другую дату.|Зміну вже враховано. Виберіть іншу дату.|This shift has already been logged. Choose another date.|Ce poste a déjà été enregistré. Choisissez une autre date.
payDates|Даты зарплаты и аванса|Дати зарплати й авансу|Salary and advance dates|Dates de salaire et d’acompte
salary|Зарплата|Зарплата|Salary|Salaire
advance|Аванс|Аванс|Advance|Acompte
payDatesHint|Обе даты необязательны. Отметки появятся в календаре. Доход в бюджет вы вносите сами.|Обидві дати необов’язкові. Позначки з’являться в календарі. Дохід у бюджет ви вносите самі.|Both dates are optional. They appear in the calendar. Record income in your budget separately.|Les deux dates sont facultatives. Elles figurent dans le calendrier. Enregistrez les revenus séparément dans le budget.
clearPayday|Убрать дату|Прибрати дату|Clear date|Effacer la date
byRotation|По графику|За графіком|Scheduled|Prévu
scheduledHours|Осталось по графику|Залишилося за графіком|Scheduled hours remaining|Heures restantes au planning
plannedShift|Запланированная смена|Запланована зміна|Scheduled shift|Poste prévu
recordedShift|Учтённая смена|Врахована зміна|Logged shift|Poste enregistré
recordShift|Учесть смену|Врахувати зміну|Log shift|Enregistrer
plannedHint|Для учёта часов и заработка нажмите «Учесть смену» в календаре.|Для обліку годин і заробітку натисніть «Врахувати зміну» в календарі.|Use “Log shift” in the calendar to record hours and earnings.|Appuyez sur « Enregistrer » dans le calendrier pour comptabiliser les heures et les gains.
shifts|Смены|Зміни|Shifts|Postes
shift|Добавить смену|Додати зміну|Add shift|Ajouter une session
rate|Ставка за час|Ставка за годину|Hourly rate|Taux horaire
min|Минуты|Хвилини|Minutes|Minutes
h|ч|год|h|h
m|мин|хв|min|min
project|Вид работы|Вид роботи|Type of work|Type de travail
shiftPreset|Предыдущие смены|Попередні зміни|Previous shifts|Sessions précédentes
newPreset|＋ Новый вид работы|＋ Новий вид роботи|＋ New type of work|＋ Nouveau type de travail
history|История|Історія|History|Historique
tx|Новая операция|Нова операція|New transaction|Nouvelle opération
sum|Сумма|Сума|Amount|Montant
category|Категория|Категорія|Category|Catégorie
type|Тип|Тип|Type|Type
set|Задать лимит|Задати ліміт|Set limit|Définir un plafond
editLimit|Изменить лимит|Змінити ліміт|Edit limit|Modifier le plafond
lang|Язык|Мова|Language|Langue
currency|Валюта|Валюта|Currency|Devise
theme|Тема|Тема|Theme|Thème
month|Месяц|Місяць|Month|Mois
year|Год|Рік|Year|Année
prevYear|Предыдущий год|Попередній рік|Previous year|Année précédente
nextYear|Следующий год|Наступний рік|Next year|Année suivante
currentMonth|Текущий месяц|Поточний місяць|This month|Mois en cours
send|Отправить боту|Надіслати боту|Send to bot|Envoyer au bot
retry|Повторить отправку|Повторити надсилання|Send again|Renvoyer
error|Проверьте данные|Перевірте дані|Check your entries|Vérifiez les données
fail|Сохранение не удалось|Не вдалося зберегти|Save failed|Échec de l’enregistrement
bot|Откройте через кнопку после /start в Telegram.|Відкрийте кнопкою після /start у Telegram.|Use the keyboard button after /start in Telegram.|Utilisez le bouton du clavier après /start dans Telegram.
botWait|Изменения ещё не переданы боту|Зміни ще не передано боту|Bot update pending|Mise à jour du bot en attente
botBusy|Обновляем напоминания…|Оновлюємо нагадування…|Updating reminders…|Mise à jour des rappels…
botOK|Бот сохранил изменения|Бот зберіг зміни|Bot saved the changes|Modifications enregistrées par le bot
botFail|Бот не подтвердил изменения. Повторим автоматически.|Бот не підтвердив зміни. Повторимо автоматично.|No confirmation from the bot. Retrying automatically.|Aucune confirmation du bot. Nouvel essai automatique.
botLocal|Для напоминаний откройте планер в Telegram и добавьте записи с устройства в настройках аккаунта.|Для нагадувань відкрийте планер у Telegram і додайте записи з пристрою в налаштуваннях акаунта.|For reminders, open the planner in Telegram and add device records in account settings.|Pour les rappels, ouvrez le planning dans Telegram et ajoutez les données locales dans les réglages du compte.
noReminder|Без даты напоминания нет|Без дати нагадування немає|No reminder without a date|Pas de rappel sans date
defaultTime|Без времени задача назначена на 09:00|Без часу завдання призначено на 09:00|Tasks without a time default to 09:00|Sans heure, la tâche est prévue à 09:00
more|Откройте снова для отправки остальных изменений.|Відкрийте знову для надсилання решти змін.|Reopen to send the remaining changes.|Rouvrez pour envoyer la suite.
nodate|Без даты|Без дати|No date|Sans date
settings|Настройки|Налаштування|Settings|Réglages
help|Помощь|Допомога|Help|Aide
terms|Пользовательское соглашение|Угода користувача|Terms of use|Conditions d’utilisation
beforeStart|Перед началом|Перед початком|Before you start|Avant de commencer
entryNote|Для синхронизации планер использует ваш ID в Telegram и хранит записи в Firebase. Данные входа обрабатываются в США. Копии могут остаться на устройстве.|Для синхронізації планер використовує ваш ID у Telegram і зберігає записи у Firebase. Дані входу обробляються у США. Копії можуть залишитися на пристрої.|To sync, the planner uses your Telegram ID and stores entries in Firebase. Sign-in data is processed in the US. Copies can remain on your device.|Pour synchroniser vos données, l’agenda utilise votre identifiant Telegram et stocke les entrées dans Firebase. Les données de connexion sont traitées aux États-Unis. Des copies peuvent rester sur votre appareil.
entryChoice|Не вводите сведения о здоровье. Напоминания бота можно включить и отключить в настройках. Ранее назначенные напоминания могут продолжать приходить.|Не вводьте відомості про здоров’я. Нагадування бота можна ввімкнути й вимкнути в налаштуваннях. Попередні нагадування можуть надходити й далі.|Do not enter health information. You can turn bot reminders on or off in settings. Earlier reminders may still arrive.|Ne saisissez pas de données de santé. Activez ou désactivez les rappels du bot dans les réglages. Les anciens rappels peuvent encore arriver.
acceptTerms|Принимаю пользовательское соглашение|Приймаю угоду користувача|I accept the terms of use|J’accepte les conditions d’utilisation
openPlanner|Открыть планер|Відкрити планер|Open planner|Ouvrir l’agenda
noEntry|Без входа можно запросить копию или удаление данных по почте.|Без входу можна запросити копію або видалення даних поштою.|You can email us for a copy or deletion without signing in.|Sans connexion, demandez une copie ou la suppression par e-mail.
deviceHistory|Копии на устройстве|Копії на пристрої|Device backups|Copies sur cet appareil
historyHint|Сохранять на этом устройстве первую синхронизированную версию за день. Копии за последние 7 дней можно скачать как JSON. Не включайте на чужом устройстве.|Зберігати на цьому пристрої першу синхронізовану версію за день. Копії за останні 7 днів можна завантажити як JSON. Не вмикайте на чужому пристрої.|Keep the first synced version each day on this device. Download the last 7 days of copies as JSON. Only use on a private device.|Conserver sur cet appareil la première version synchronisée du jour. Téléchargez les copies des 7 derniers jours en JSON. À réserver à un appareil personnel.
historyOn|Включить копирование|Увімкнути копіювання|Enable backups|Activer les copies
historyOff|Отключить и удалить эти копии|Вимкнути й видалити ці копії|Turn off and remove these copies|Désactiver et effacer ces copies
historyError|Не удалось сохранить или открыть копии. Проверьте свободное место и доступ к хранилищу.|Не вдалося зберегти або відкрити копії. Перевірте вільне місце й доступ до сховища.|Could not save or open backups. Check available space and storage permissions.|Échec de l’enregistrement ou de l’ouverture des copies. Vérifiez l’espace et l’accès au stockage.
eraseConfirm|Сохранить запрос и отключить напоминания? Отмена запроса не включит их заново.|Зберегти запит і вимкнути нагадування? Скасування запиту не ввімкне їх знову.|Save the request and disable reminders? Cancelling the request will not turn reminders back on.|Enregistrer la demande et désactiver les rappels ? L’annulation ne les réactivera pas.
erasePending|Мой запрос на удаление|Мій запит на видалення|My deletion request|Ma demande de suppression
eraseRegister|Зарегистрировать запрос|Зареєструвати запит|Register request|Enregistrer la demande
eraseExplain|Запрос сохранится в вашем планере. Отправьте его номер разработчику по почте. После проверки владельца аккаунт и записи будут удалены вручную. До этого можно отменить запрос.|Запит збережеться у вашому планері. Надішліть його номер розробнику поштою. Після перевірки власника акаунт і записи буде видалено вручну. До цього запит можна скасувати.|The request will be saved in your planner. Email the reference to the developer. The account and records will be erased manually after ownership verification. You can cancel before processing.|La demande sera enregistrée dans votre agenda. Envoyez sa référence au développeur par e-mail. Le compte et les entrées seront supprimés manuellement après vérification. Vous pouvez annuler avant traitement.
eraseCancel|Отменить запрос на удаление|Скасувати запит на видалення|Cancel deletion request|Annuler la demande de suppression
eraseRef|Номер запроса|Номер запиту|Request reference|Référence de la demande
dataRights|Мои данные|Мої дані|My data|Mes données
downloadData|Скачать копию планера|Завантажити копію планера|Download planner copy|Télécharger une copie de l’agenda
downloadHint|JSON с текущими записями и настройками. Храните файл в безопасном месте.|JSON із поточними записами та налаштуваннями. Зберігайте файл у безпечному місці.|A JSON file of current entries and settings. Store it securely.|Fichier JSON des entrées et réglages actuels. Gardez-le en lieu sûr.
requestErase|Запросить удаление аккаунта|Запросити видалення акаунту|Request account deletion|Demander la suppression du compte
eraseHint|Отправьте письмо и подтвердите владение аккаунтом. Запрос охватывает данные планера, вход, привязки и напоминания. Открытие письма ничего не удаляет. Локальные копии на устройствах нужно очистить отдельно. Не присылайте пароли или коды.|Надішліть лист і підтвердьте право на акаунт. Запит охоплює дані планера, вхід, зв’язки й нагадування. Відкриття листа нічого не видаляє. Локальні копії на пристроях потрібно очистити окремо. Не надсилайте паролі чи коди.|Send an email and verify ownership. The request covers planner data, sign-in, links and reminders. Opening the email deletes nothing. Local copies on devices must be cleared separately. Never send passwords or codes.|Envoyez un e-mail et confirmez que le compte vous appartient. La demande concerne les entrées, la connexion, les associations et les rappels. Ouvrir le message ne supprime rien. Effacez séparément les copies locales sur vos appareils. N’envoyez aucun mot de passe ni code.
eraseBody|Прошу удалить мой аккаунт планера, записи, привязки, напоминания и связанные копии. Сообщите, как безопасно подтвердить владение и когда удаление будет завершено.|Прошу видалити мій акаунт планера, записи, зв’язки, нагадування та пов’язані копії. Повідомте, як безпечно підтвердити право на акаунт і коли видалення буде завершено.|Please delete my planner account, entries, links, reminders and associated copies. Tell me how to verify ownership securely and confirm when deletion is complete.|Veuillez supprimer mon compte, mes entrées, associations, rappels et copies liées. Indiquez-moi comment confirmer mon identité en toute sécurité et confirmez la fin de la suppression.
openMail|Открыть письмо|Відкрити лист|Open email|Ouvrir le courriel
botOptIn|Разрешить напоминания|Дозволити нагадування|Allow reminders|Autoriser les rappels
botOptOut|Отозвать согласие на напоминания|Відкликати згоду на нагадування|Withdraw reminder consent|Retirer mon consentement aux rappels
botChoice|Для напоминаний бот на Railway получит названия, заметки, даты, время и статус всех задач, язык и часовой пояс. Доставка через Telegram. Разрешение можно отозвать здесь.|Для нагадувань бот на Railway отримає назви, нотатки, дати, час і статус усіх завдань, мову й часовий пояс. Доставка через Telegram. Дозвіл можна відкликати тут.|For reminders, the bot on Railway will receive all task titles, notes, dates, times and status, your language and time zone. Telegram delivers reminders. Withdraw permission here at any time.|Le bot sur Railway recevra les titres, notes, dates, heures et états de toutes les tâches, votre langue et fuseau horaire. Telegram envoie les rappels. Vous pouvez retirer votre accord ici.
botStop|Прекратить отправку задач и запросить отмену известных напоминаний? Задачи останутся в планере.|Припинити надсилання завдань і запросити скасування відомих нагадувань? Завдання залишаться в планері.|Stop sending tasks and request cancellation of known reminders? Your tasks will stay in the planner.|Arrêter l’envoi des tâches et demander l’annulation des rappels connus ? Les tâches resteront dans l’agenda.
botDisabled|Для напоминаний включите их в настройках.|Увімкніть нагадування в налаштуваннях.|Enable reminders in settings to receive them.|Activez les rappels dans les réglages pour les recevoir.
stopOld|Отменить прежние напоминания|Скасувати попередні нагадування|Cancel earlier reminders|Annuler les anciens rappels
privacyPolicy|Политика конфиденциальности|Політика конфіденційності|Privacy policy|Politique de confidentialité
contactDeveloper|Написать разработчику|Написати розробнику|Email the developer|Contacter le développeur
intro|Знакомство с планером|Знайомство з планером|Planner tour|Découvrir l’agenda
welcome|С чего начать|З чого почати|Getting started|Premiers pas
intro_cal|Выберите день и нажмите «+», чтобы добавить задачу на эту дату.|Виберіть день і натисніть «+», щоб додати завдання на цю дату.|Pick a day and tap + to add a task for that date.|Choisissez un jour et appuyez sur « + » pour ajouter une tâche à cette date.
intro_work|Задайте график и отмечайте отработанные смены, чтобы видеть заработок.|Задайте графік і позначайте відпрацьовані зміни, щоб бачити заробіток.|Set your schedule and log completed shifts to track your earnings.|Définissez vos horaires et notez les heures travaillées pour suivre vos gains.
intro_budget|Нажмите «+» рядом с доходами или расходами, чтобы записать сумму.|Натисніть «+» біля доходів або витрат, щоб записати суму.|Tap + next to income or expenses to record an amount.|Appuyez sur « + » à côté des revenus ou des dépenses pour saisir un montant.
introTask|Добавить первую задачу|Додати перше завдання|Add your first task|Ajouter ma première tâche
skipIntro|Пропустить|Пропустити|Skip|Passer
backToSettings|Вернуться в настройки|Повернутися до налаштувань|Back to settings|Retour aux réglages
cleanup|Очистка данных|Очищення даних|Clear data|Effacer des données
clear_balance|Очистить баланс|Очистити баланс|Clear balance|Réinitialiser le solde
clear_tasks|Очистить задачи|Очистити завдання|Clear tasks|Effacer les tâches
clear_work|Очистить работу|Очистити роботу|Clear work data|Effacer les données de travail
clearBalanceInfo|Удалятся доходы и расходы только за этот месяц в выбранной валюте. Лимит и планы останутся. Подтверждённые операции вернутся в план, а заработок можно будет зачислить снова.|Видаляться доходи й витрати лише за цей місяць у вибраній валюті. Ліміт і плани залишаться. Підтверджені операції повернуться до плану, а заробіток можна буде зарахувати знову.|Only income and expenses for this month and currency will be cleared. Limits and plans stay. Confirmed plans will be pending again, and shift earnings can be credited again.|Seuls les revenus et dépenses de ce mois dans cette devise seront effacés. Les plafonds et prévisions resteront. Les opérations confirmées repasseront en attente et les gains pourront être crédités à nouveau.
clearTasksInfo|Удалятся все задачи за всё время, включая выполненные и без даты. Напоминания будут отменены после синхронизации с ботом.|Видаляться всі завдання за весь час, зокрема виконані й без дати. Нагадування буде скасовано після синхронізації з ботом.|All tasks from all dates, including completed and undated tasks, will be deleted. Reminders will be cancelled when the bot syncs.|Toutes les tâches, y compris les tâches terminées et sans date, seront supprimées. Les rappels seront annulés lors de la synchronisation avec le bot.
clearWorkInfo|Удалятся смены и графики за всё время во всех валютах, включая отметки отсутствий и выплат. Зачисленный заработок сохранится в доходах. Незачисленный заработок исчезнет.|Видаляться зміни й графіки за весь час в усіх валютах, включно з відсутностями й датами виплат. Зарахований заробіток залишиться в доходах. Незарахований заробіток зникне.|All shifts and schedules in all currencies will be deleted, including time off and pay dates. Credited earnings stay in income. Uncredited earnings will be lost.|Tous les postes et plannings seront supprimés pour toutes les devises, y compris les absences et dates de paie. Les gains crédités resteront dans les revenus. Les gains non crédités seront perdus.
clearEntries|Операции|Операції|Transactions|Opérations
clearSchedules|Графики|Графіки|Schedules|Plannings
clearCloud|Изменение затронет все устройства этого аккаунта.|Зміна торкнеться всіх пристроїв цього акаунта.|This affects all devices on this account.|Tous les appareils de ce compte seront concernés.
clearLocal|Только на этом устройстве.|Лише на цьому пристрої.|Only on this device.|Sur cet appareil uniquement.
clearConfirm|Очистить|Очистити|Clear|Effacer
cleared|Данные очищены|Дані очищено|Data cleared|Données effacées
clearUndo|Вернуть данные|Повернути дані|Restore data|Restaurer les données
clearUndoHint|Отменить очистку можно до выхода из настроек или следующего изменения данных.|Скасувати очищення можна до виходу з налаштувань або наступної зміни даних.|You can undo this until you leave settings or change your data again.|Vous pouvez annuler avant de quitter les réglages ou de modifier à nouveau vos données.
restored|Данные восстановлены|Дані відновлено|Data restored|Données restaurées
clearWait|Дождитесь синхронизации и повторите попытку.|Дочекайтеся синхронізації та спробуйте ще раз.|Wait for sync to finish and try again.|Attendez la fin de la synchronisation et réessayez.
account|Аккаунт|Акаунт|Account|Compte
close|Закрыть|Закрити|Close|Fermer
light|Светлая|Світла|Light|Clair
dark|Тёмная|Темна|Dark|Sombre
appearance|Интерфейс|Інтерфейс|Appearance|Affichage
sharePlans|Поделиться планами|Поділитися планами|Share plans|Partager mes projets
plansTitle|Планы|Плани|Plans|Programme
planDay|День|День|Day|Jour
planWeek|7 дней|7 днів|7 days|7 jours
planThrough|По|По|Through|Fin incluse
planSelected|Выбрано|Вибрано|Selected|Sélection
planInvalid|Проверьте даты начала и конца периода.|Перевірте дати початку й кінця періоду.|Check the start and end dates.|Vérifiez les dates de début et de fin.
planEmpty|На эти даты нет невыполненных задач. Выберите другой период.|На ці дати немає невиконаних завдань. Виберіть інший період.|No open tasks on these dates. Choose another period.|Aucune tâche en attente à ces dates. Choisissez une autre période.
planPick|Отметьте хотя бы одну задачу.|Позначте хоча б одне завдання.|Select at least one task.|Sélectionnez au moins une tâche.
planPrivacy|Все, у кого есть ссылка, увидят даты, время и названия выбранных задач. Копия не обновляется, отозвать её нельзя.|Усі, хто має посилання, побачать дати, час і назви вибраних завдань. Копія не оновлюється, відкликати її неможливо.|Anyone with the link can see the selected titles, dates and times. This copy won’t update and can’t be revoked.|Toute personne ayant le lien verra les titres, dates et heures sélectionnés. Cette copie est figée et ne peut pas être révoquée.
planLarge|Ссылка слишком длинная. Снимите часть отметок или сократите период.|Посилання надто довге. Зніміть частину позначок або скоротіть період.|Link too long. Select fewer tasks or a shorter period.|Lien trop long. Sélectionnez moins de tâches ou une période plus courte.
planReadOnly|Только просмотр|Лише перегляд|View only|Lecture seule
planBroken|Не удалось открыть планы. Проверьте ссылку или попросите отправить её ещё раз.|Не вдалося відкрити плани. Перевірте посилання або попросіть надіслати його ще раз.|Could not open these plans. Check the link or ask the sender to share it again.|Impossible d’ouvrir ce programme. Vérifiez le lien ou demandez un nouvel envoi.
planShare|Поделиться|Поділитися|Share|Partager
planCopy|Скопировать ссылку|Скопіювати посилання|Copy link|Copier le lien
planCopied|Ссылка скопирована|Посилання скопійовано|Link copied|Lien copié
planManual|Выделите и скопируйте ссылку.|Виділіть і скопіюйте посилання.|Select and copy the link.|Sélectionnez et copiez le lien.
planChoose|Куда отправить?|Куди надіслати?|Share via|Partager via
planAll|Выбрать все|Вибрати всі|Select all|Tout sélectionner
planNone|Снять все|Зняти всі|Deselect all|Tout désélectionner
planUnavailable|Откройте ссылку в обновлённом браузере.|Відкрийте посилання в оновленому браузері.|Open the link in an up-to-date browser.|Ouvrez le lien dans un navigateur à jour.
refresh|Обновить курсы|Оновити курси|Refresh rates|Actualiser les taux`
const messages = Object.fromEntries(
  keys.map((lang, index) => [
    lang,
    Object.fromEntries(
      strings.split('\n').map((line) => {
        const [key, ...values] = line.split('|')
        return [key, values[index]]
      }),
    ),
  ]),
)
export function translate(lang, key) {
  return messages[lang][key]
}

// Keep ISO codes in stored data and use the same symbols in labels and amounts.
const symbols = { EUR: '€', UAH: '₴', USD: '$', PLN: 'zł' }
export function currencySymbol(code) {
  return symbols[code] ?? code
}

const moneyFormats = new Map()
export function formatMoney(amount, currency, lang) {
  const key = lang + currency
  if (!moneyFormats.has(key)) {
    const formatter = new Intl.NumberFormat(lang, {
      style: 'currency',
      currency,
      currencyDisplay: symbols[currency] ? 'narrowSymbol' : 'symbol',
    })
    // Some WebViews still return a local abbreviation for the narrow symbol.
    const token = formatter.formatToParts(0).find((part) => part.type === 'currency').value
    const symbol = symbols[currency] || token
    moneyFormats.set(
      key,
      token === symbol ? formatter.format : (value) => formatter.format(value).replace(token, symbol),
    )
  }
  return moneyFormats.get(key)(amount / 100)
}
