#!/usr/bin/env python3
"""Generate apps/index.html, kk/apps/index.html, ru/apps/index.html for bekdaulet.github.io."""
import hashlib, os, sys, html

SITE = sys.argv[1]
URL = "https://bekdaulet.github.io"
QYRAN = "/apps/qyran/play/"
GH = "https://github.com/bekdaulet/"

def apk(path):
    p = os.path.join(SITE, path.lstrip("/"))
    b = open(p, "rb").read()
    kb = len(b) / 1024
    size = f"{kb/1024:.1f} MB" if kb > 1000 else f"{round(kb)} KB"
    return size, hashlib.sha256(b).hexdigest()

T = {
 "en": dict(
  lang="en", title="Apps and games", h1="Apps and games",
  intro="Small apps and games I make for children, mostly to teach something. They are free and have no ads. Names, answers and progress stay on your device. Only visits and finished games are counted, without names and cookies. The one exception is online play in Apex, explained in its description.",
  main="← Main page", desc="Free apps and games for children by Bekdaulet Shukirgaliyev: a flight simulator over Kazakhstan, a racing game, a story game about talents, two coding games and two Android helpers.",
  dl="Download APK", play="Play in the browser", src="Source code", android="Android {v} or newer",
  howto="How to install an APK", steps=["Download the file on the phone or tablet.", "Open it. If Android asks, allow installing apps from this source.", "Tap <b>Install</b>. If Play Protect warns about an unknown app, tap <b>More details</b> → <b>Install anyway</b>."],
  howto_note="Each file's SHA-256 checksum is listed under its button.",
  footer="Main page",
  apps=[
   dict(id="qyran", name="Qyran", tag="Flight simulator · in the browser · Kazakh and English",
        p=["A flight simulator over Kazakhstan at 1:10 scale, with real airports, mountains, lakes and weather. You start in a two-seat trainer and earn your way up to airliners such as the Boeing 787.",
           "The flight model is tuned against a Cessna 172 and there are no driving aids: you hold the runway with the rudder yourself. A flight school teaches take-off, circuits and landing. It runs in a desktop browser, with keyboard or touch controls."],
        alt="Qyran screenshot: the aircraft choice menu over the steppe"),
   dict(id="apex", name="Apex", tag="Racing · browser, phone and tablet · Russian, English",
        p=["Create a driver, build your own car and work your way up from street racer to professional. Race on eight tracks or explore cities inspired by New York, Astana, Tashkent and Singapore, with missions, an airport and a changing day and night.",
           "Play alone or invite friends with a link: up to 8 players can race or explore a city together, no account needed. Brand names belong to their owners; this is a fan-made game with no link to the manufacturers.",
           "Online play uses the PeerJS service: players in the same room see each other's nicknames, and their devices connect directly and learn each other's IP addresses. Don't use your real name as a nickname, and share the room code only with friends."],
        alt="Apex screenshot: a red sports car drives down a city street lined with brick houses, trees and yellow taxis"),
   dict(id="segizqyr", name="Segiz Qyr", tag="Story game about your talents · from age 6 · browser, phone and tablet · Kazakh, Russian, English",
        p=["You live through one year in short scenes from everyday life and choose what is most and least like you. From your choices the game puts 34 talents in order, from age 15. Children from 6 to 14 see which of eight sides are strongest in them.",
           "If a scene does not fit your life, tap “Doesn't suit me” and another one comes. There is no alcohol, gambling or dating in the scenes, and nobody asks about your religion. Your name and answers stay on your device. The game has not been tested with a large group of people yet, so take the result as a reason to talk, not as an exam."],
        alt="Segiz Qyr screenshot: friends by a mountain lake, next to them a question and four possible answers"),
   dict(id="jungle-coder", name="Jungle Coder", tag="Coding game for ages 8–12 · Android and browser · Kazakh, Russian, English",
        p=["A monkey collects bananas and walks to the exit door, and the child writes the program that moves it: steps, turns, loops, if / else, while and their own commands with def.",
           "100 levels in 10 worlds, all free. Three stars only when the solution uses the world's idea, and the door moves on every load, so answers cannot be memorised. Works offline."],
        alt="Jungle Coder screenshot: a monkey on a jungle grid and a program with loops"),
   dict(id="code-caravan", name="Code Caravan", tag="Python for ages 6+ · Android and browser · Kazakh, Russian, English",
        p=["The child leads a Silk Road caravan from Otrar to Taraz and Sayram and learns real Python on the way: print, variables and for loops. Code is built by tapping, so there is almost no typing.",
           "Every level is checked on several hidden cases, so a hard-coded answer does not pass. <strong>Early version 0.1:</strong> 3 cities and 45 levels so far."],
        alt="Code Caravan screenshot: the Silk Road map with Otrar, Taraz and Sayram"),
   dict(id="tooth-bravery", name="Tooth Bravery", tag="For children scared of wiggly teeth · Android · English",
        p=["Twinkle, a friendly tooth fairy, helps a child through wiggly and lost baby teeth: a smile photo diary, nine short spoken lessons with a quiz, brave breathing, and a pillow where she leaves a fairy coin.",
           "The idea came from a 7-year-old who was scared of his wiggly teeth. The app never tells a child to pull a tooth. Fully offline; photos stay on the device. It is not medical advice."],
        alt="Tooth Bravery screenshot: Twinkle the tooth fairy greets the child"),
   dict(id="pooply", name="Pooply", tag="Potty tracker for children · Android · English",
        p=["Turns potty time into a game: a talking robot countdown, stars, 21 stickers, a calendar and simple health stats, so children and parents can see what is normal.",
           "Red, black or very pale colours, or tummy pain, show “Please show a grown-up”. Offline, with no accounts; everything stays on the device."],
        alt="Pooply screenshot: the smiling Pooply mascot asks for the child's name"),
  ]),
 "kk": dict(
  lang="kk", title="Қолданбалар мен ойындар", h1="Қолданбалар мен ойындар",
  intro="Балаларға арнап жасаған шағын қолданбалар мен ойындарым. Көбі бір нәрсе үйретеді. Барлығы тегін, жарнамасы жоқ. Есімдер, жауаптар мен ойын барысы құрылғыңызда қалады. Тек кіру саны мен аяқталған ойындар есімсіз, cookie файлдарынсыз саналады. Бір ғана ерекше жағдай — «Апекс» ойынындағы онлайн режим, ол туралы сипаттамасында жазылған.",
  main="← Басты бет", desc="Бекдәулет Шүкірғалиевтің балаларға арналған тегін қолданбалары мен ойындары: Қазақстан үстіндегі ұшу симуляторы, автожарыс ойыны, дарын туралы оқиғалы ойын, бағдарламалауға үйрететін екі ойын және Android-ға арналған екі көмекші.",
  dl="APK жүктеу", play="Браузерде ойнау", src="Бастапқы код", android="Android {v} немесе одан жаңа нұсқасы",
  howto="APK қалай орнатылады", steps=["Файлды телефонға немесе планшетке жүктеңіз.", "Оны ашыңыз. Android сұраса, осы дереккөзден қолданба орнатуға рұқсат беріңіз.", "<b>Орнату</b> батырмасын басыңыз. Play Protect белгісіз қолданба туралы ескертсе, <b>Толығырақ</b> → <b>Бәрібір орнату</b> таңдаңыз."],
  howto_note="Әр файлдың SHA-256 бақылау сомасы жүктеу батырмасының астында берілген.",
  footer="Басты бет",
  apps=[
   dict(id="qyran", name="Qyran", tag="Ұшу симуляторы · браузерде · қазақша және ағылшынша",
        p=["Қазақстанның 1:10 масштабтағы картасының үстімен ұшу симуляторы: нақты әуежайлар, таулар, көлдер және ауа райы бар. Екі орынды оқу ұшағынан бастап Boeing 787 сияқты үлкен лайнерлерге дейін біртіндеп жетесіз.",
           "Ұшу моделі Cessna 172 үлгісіне сай бапталған, автоматты көмекші жоқ: ұшу-қону жолағында ұшақтың бағытын рульмен өзіңіз ұстайсыз. Ұшу мектебі әуеге көтерілуді, айналып ұшуды және қонуды үйретеді. Компьютер браузерінде пернетақтамен немесе сенсорлы экранмен ойнауға болады."],
        alt="Qyran скриншоты: дала үстіндегі ұшақ таңдау мәзірі"),
   dict(id="apex", name="Апекс", tag="Автожарыс · браузер, телефон және планшет · орысша, ағылшынша",
        p=["Жарысшы жасап, өз көлігіңізді құрастырыңыз да, көше жарыстарынан бастап кәсіби деңгейге дейін көтеріліңіз. Сегіз трассада жарысыңыз немесе Нью-Йорк, Астана, Ташкент және Сингапур үлгісімен жасалған қалаларды аралаңыз: онда тапсырмалар мен әуежай бар, күн мен түн ауысып отырады.",
           "Жалғыз ойнаңыз немесе сілтеме арқылы достарыңызды шақырыңыз: 8 ойыншыға дейін бірге жарыса не қалада серуендей алады, аккаунт қажет емес. Марка атаулары өз иелеріне тиесілі, ал бұл — өндірушілерге қатысы жоқ әуесқой ойын.",
           "Онлайн режим PeerJS сервисі арқылы жұмыс істейді: бір бөлмедегі ойыншылар бір-бірінің лақап атын көреді, ал құрылғылары тікелей қосылып, бір-бірінің IP-мекенжайын біледі. Лақап ат ретінде шын есіміңізді жазбаңыз, ал бөлме кодын тек достарыңызбен бөлісіңіз."],
        alt="«Апекс» ойынының скриншоты: кірпіш үйлері, ағаштары және сары таксилері бар қала көшесімен қызыл спорт көлігі жүріп барады"),
   dict(id="segizqyr", name="Сегіз қыр", tag="Дарындарыңыз туралы оқиғалы ойын · 6 жастан бастап · браузер, телефон және планшет · қазақша, орысша, ағылшынша",
        p=["Бір жылды күнделікті өмірден алынған қысқа оқиғалар арқылы өткізесіз де, өзіңізге ең жақын және ең алыс жауапты таңдайсыз. Ойын 15 жастан бастап осы таңдауларға қарап 34 дарынды ретімен тізеді. 6–14 жастағы балалар сегіз қырының қайсысы мықты екенін көреді.",
           "Оқиға өміріңізге сай келмесе, оны басқасына ауыстыра аласыз. Оқиғаларда арақ-шарап, құмар ойын, кездесуге шығу жоқ, дініңізді ешкім сұрамайды. Атыңыз бен жауаптарыңыз құрылғыңызда қалады. Ойын әлі көп адаммен тексерілген жоқ, сондықтан нәтижесін емтихан емес, әңгімеге себеп деп қабылдаңыз."],
        alt="«Сегіз қыр» ойынының скриншоты: таудағы көл жағасында тұрған достар, қасында сұрақ пен төрт жауап"),
   dict(id="jungle-coder", name="Jungle Coder", tag="8–12 жастағы балаларға арналған бағдарламалау ойыны · Android және браузер · қазақша, орысша, ағылшынша",
        p=["Маймыл банан жинап, шығу есігіне барады, ал бала оны басқаратын бағдарлама жазады: қадам, бұрылу, циклдер, if / else, while және def арқылы өз командаларын жасау.",
           "10 әлемде 100 деңгей, барлығы тегін. Шешімде сол әлемнің идеясы қолданылғанда ғана үш жұлдыз беріледі, ал есік әр жолы басқа жерде пайда болады, сондықтан жауапты жаттап алу мүмкін емес. Интернетсіз жұмыс істейді."],
        alt="Jungle Coder скриншоты: джунгли торындағы маймыл және циклы бар бағдарлама"),
   dict(id="code-caravan", name="Code Caravan", tag="6 жастан бастап Python · Android және браузер · қазақша, орысша, ағылшынша",
        p=["Бала Ұлы Жібек жолымен Отырардан Тараз бен Сайрамға керуен бастап барады және жолда нағыз Python үйренеді: print, айнымалылар және for циклі. Код батырмаларды басу арқылы құрастырылады, сондықтан қолмен көп терудің қажеті жоқ.",
           "Әр деңгей бірнеше жасырын тест арқылы тексеріледі, сондықтан жауапты кодқа тікелей жаза салу нәтиже бермейді. <strong>Алғашқы 0.1 нұсқасы:</strong> әзірге 3 қала және 45 деңгей."],
        alt="Code Caravan скриншоты: Отырар, Тараз және Сайрам бар Жібек жолы картасы"),
   dict(id="tooth-bravery", name="Tooth Bravery", tag="Шайқалған тістен қорқатын балаларға · Android · ағылшынша",
        p=["Мейірімді тіс перісі Twinkle балаға шайқалған және түскен сүт тістерінен қорықпауға көмектеседі: күлкі фотокүнделігі, тесті бар тоғыз қысқа аудиосабақ, тыныс алу жаттығуы және пері тиын қалдырып кететін жастық бар.",
           "Идея шайқалған тістерінен қорыққан 7 жасар баладан шықты. Қолданба балаға тісін жұлу керек деп ешқашан айтпайды. Толығымен интернетсіз жұмыс істейді, фотосуреттер құрылғыда қалады. Бұл медициналық кеңес емес."],
        alt="Tooth Bravery скриншоты: тіс перісі Twinkle баламен амандасады"),
   dict(id="pooply", name="Pooply", tag="Балалардың дәретханаға баруын бақылау · Android · ағылшынша",
        p=["Дәретханаға баруды ойынға айналдырады: сөйлейтін робот-таймер, жұлдыздар, 21 стикер, күнтізбе және денсаулықтың қарапайым статистикасы. Бала мен ата-ана ненің қалыпты екенін көре алады.",
           "Түсі қызыл, қара немесе тым ақшыл болса не іші ауырса, қолданба «Үлкендерге көрсет» деп ескертеді. Интернет те, тіркелу де қажет емес, барлық дерек құрылғыда қалады."],
        alt="Pooply скриншоты: күлімдеген Pooply баланың атын сұрайды"),
  ]),
 "ru": dict(
  lang="ru", title="Приложения и игры", h1="Приложения и игры",
  intro="Небольшие приложения и игры, которые я делаю для детей, в основном чтобы чему-то научить. Все бесплатные и без рекламы. Имена, ответы и прогресс остаются на вашем устройстве. Считаются только посещения и законченные игры, без имён и файлов cookie. Единственное исключение: онлайн в «Апексе», о нём сказано в описании.",
  main="← Главная", desc="Бесплатные приложения и игры для детей от Бекдаулета Шукиргалиева: авиасимулятор над Казахстаном, гоночная игра, игра-история о талантах, две игры по программированию и два помощника для Android.",
  dl="Скачать APK", play="Играть в браузере", src="Исходный код", android="Android {v} или новее",
  howto="Как установить APK", steps=["Скачайте файл на телефон или планшет.", "Откройте его. Если Android спросит, разрешите установку приложений из этого источника.", "Нажмите <b>Установить</b>. Если Play Protect предупредит о неизвестном приложении, нажмите <b>Подробнее</b> → <b>Всё равно установить</b>."],
  howto_note="Контрольная сумма SHA-256 каждого файла указана под его кнопкой.",
  footer="Главная",
  apps=[
   dict(id="qyran", name="Qyran", tag="Авиасимулятор · в браузере · казахский и английский",
        p=["Авиасимулятор над Казахстаном в масштабе 1:10: настоящие аэропорты, горы, озёра и погода. Начинаете на двухместном учебном самолёте и постепенно доходите до лайнеров вроде Boeing 787.",
           "Модель полёта настроена по Cessna 172, автоматических помощников нет: на полосе самолёт держите рулём сами. Лётная школа учит взлёту, полёту по кругу и посадке. Работает в браузере на компьютере, с клавиатурой или сенсором."],
        alt="Скриншот Qyran: меню выбора самолёта над степью"),
   dict(id="apex", name="Апекс", tag="Гонки · браузер, телефон и планшет · русский, английский",
        p=["Создайте гонщика, соберите свою машину и пройдите путь от уличных гонок до профессионала. Гоняйте на восьми трассах или исследуйте города по мотивам Нью-Йорка, Астаны, Ташкента и Сингапура: там есть задания, аэропорт и смена дня и ночи.",
           "Играйте в одиночку или позовите друзей по ссылке: до 8 игроков могут вместе гонять или гулять по городу, аккаунт не нужен. Названия марок принадлежат их владельцам, игра любительская и с производителями не связана.",
           "Онлайн работает через сервис PeerJS: игроки в одной комнате видят псевдонимы друг друга, а их устройства соединяются напрямую и узнают IP-адреса друг друга. Не пишите в псевдониме настоящее имя и делитесь кодом комнаты только с друзьями."],
        alt="Скриншот «Апекса»: красная спортивная машина едет по городской улице с кирпичными домами, деревьями и жёлтыми такси"),
   dict(id="segizqyr", name="Segiz Qyr", tag="Игра-история о ваших талантах · с 6 лет · браузер, телефон и планшет · казахский, русский, английский",
        p=["Вы проживаете год в коротких сценах из обычной жизни и выбираете, что на вас больше всего похоже, а что меньше всего. По этим решениям игра с 15 лет расставляет по порядку 34 таланта. Дети от 6 до 14 лет видят, какие из восьми граней у них самые сильные.",
           "Если сцена не подходит к вашей жизни, её можно заменить другой. В сценах нет алкоголя, азартных игр и свиданий, о религии никто не спрашивает. Имя и ответы остаются на вашем устройстве. На большой группе людей игра ещё не проверена, поэтому относитесь к результату как к поводу поговорить, а не как к экзамену."],
        alt="Скриншот Segiz Qyr: друзья у горного озера, рядом вопрос и четыре варианта ответа"),
   dict(id="jungle-coder", name="Jungle Coder", tag="Игра по программированию для детей 8–12 лет · Android и браузер · казахский, русский, английский",
        p=["Обезьянка собирает бананы и идёт к двери, а ребёнок пишет программу, которая её ведёт: шаги, повороты, циклы, if / else, while и свои команды через def.",
           "100 уровней в 10 мирах, все бесплатные. Три звезды даются, только если решение использует идею мира, а дверь каждый раз появляется в новом месте, так что ответы не заучить. Работает без интернета."],
        alt="Скриншот Jungle Coder: обезьянка в джунглях и программа с циклами"),
   dict(id="code-caravan", name="Code Caravan", tag="Python для детей от 6 лет · Android и браузер · казахский, русский, английский",
        p=["Ребёнок ведёт караван по Великому шёлковому пути из Отрара в Тараз и Сайрам и по дороге учит настоящий Python: print, переменные и цикл for. Код собирается нажатием кнопок, печатать почти не нужно.",
           "Каждый уровень проверяется на нескольких скрытых случаях, поэтому ответ, вписанный в код напрямую, не проходит. <strong>Ранняя версия 0.1:</strong> пока 3 города и 45 уровней."],
        alt="Скриншот Code Caravan: карта Шёлкового пути с Отраром, Таразом и Сайрамом"),
   dict(id="tooth-bravery", name="Tooth Bravery", tag="Для детей, которые боятся шатающихся зубов · Android · на английском",
        p=["Добрая зубная фея Twinkle помогает ребёнку пережить шатающиеся и выпавшие молочные зубы: фотодневник улыбки, девять коротких озвученных уроков с тестом, дыхательное упражнение и подушка, под которой она оставляет монетку.",
           "Идея пришла от 7-летнего мальчика, который боялся своих шатающихся зубов. Приложение никогда не говорит ребёнку вырывать зуб. Полностью офлайн, фото остаются на устройстве. Это не медицинский совет."],
        alt="Скриншот Tooth Bravery: зубная фея Twinkle здоровается с ребёнком"),
   dict(id="pooply", name="Pooply", tag="Дневник горшка для детей · Android · на английском",
        p=["Превращает поход на горшок в игру: говорящий робот-таймер, звёзды, 21 наклейка, календарь и простая статистика здоровья, чтобы ребёнок и родители видели, что в норме.",
           "Красный, чёрный или очень светлый цвет, а также боль в животе вызывают подсказку «Покажи взрослому». Без интернета и аккаунтов, все данные остаются на устройстве."],
        alt="Скриншот Pooply: улыбающийся Pooply спрашивает имя ребёнка"),
  ]),
}

LINKS = {
 "qyran": dict(play=QYRAN, img="/apps/qyran/screen.jpg", w=1280, h=720, icon=None, emoji="✈️"),
 "apex": dict(play="/apps/apex/", img="/apps/apex/screen.jpg", w=1280, h=720, icon="/apps/apex/icon.png"),
 "segizqyr": dict(play="/apps/segizqyr/", img="/apps/segizqyr/screen.jpg", w=1280, h=720, icon="/apps/segizqyr/icon-180.png"),
 "jungle-coder": dict(apk="/apps/jungle-coder/JungleCoder.apk", play="/apps/jungle-coder/play/", src=GH+"jungle-coder", v="7.0", img="/apps/jungle-coder/screen.jpg", w=1280, h=720, icon="/apps/jungle-coder/icon.png"),
 "code-caravan": dict(apk="/apps/code-caravan/CodeCaravan.apk", play="/apps/code-caravan/play/", v="7.0", img="/apps/code-caravan/screen.jpg", w=1280, h=800, icon="/apps/code-caravan/icon.png"),
 "tooth-bravery": dict(apk="/apps/tooth-bravery/ToothBravery.apk", src=GH+"tooth-bravery", v="8.0", img="/apps/tooth-bravery/screen.jpg", w=1280, h=800, icon="/apps/tooth-bravery/icon.png"),
 "pooply": dict(apk="/apps/pooply/Pooply.apk", src=GH+"pooply", v="8.0", img="/apps/pooply/screen.jpg", w=1280, h=800, icon="/apps/pooply/icon.png"),
}

CSS = """
    .apps-intro { max-width: 42em; margin-top: 20px; color: var(--muted); font-size: 1.12rem; }
    .apps-toc { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 28px 0 0; padding: 0; list-style: none; }
    .app-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 40px; align-items: start;
                border-top: 1px solid var(--line); padding: 44px 0; }
    .app-head { display: flex; gap: 16px; align-items: center; margin-bottom: 18px; }
    .app-head img, .app-emoji { width: 64px; height: 64px; border-radius: 14px; object-fit: cover; flex: none; }
    .app-emoji { display: grid; place-items: center; font-size: 2.2rem; background: var(--ink); }
    .app-head h2 { font-size: 2.25rem; }
    .app-tag { color: var(--muted); margin-top: 6px !important; font-size: .95rem; }
    .app-card p { margin: 1rem 0; }
    .app-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 24px 0 8px; }
    .app-small { color: var(--muted); font-size: .88rem; margin: 4px 0 !important; }
    .app-sha { font-family: var(--mono); font-size: .72rem; word-break: break-all; color: var(--muted); margin: 4px 0 !important; }
    .app-shot { width: 100%; height: auto; border: 1px solid var(--line); }
    .howto { border-top: 1px solid var(--text); padding: 40px 0 64px; }
    .howto ol { padding-left: 1.3em; max-width: 40em; } .howto li { margin: 6px 0; }
    .page-head { padding: 56px 0 36px; }
    @media (max-width: 760px) { .app-card { grid-template-columns: 1fr; gap: 20px; } .app-head h2 { font-size: 1.9rem; } }
"""

# the counter: title, text, button while counting, button while not counting
COUNT = {
 'en': ('Visitor statistics', 'The pages with apps and the browser games count visits, how long a game is played (1 or 10 minutes) and finished levels. Also counted: country or region, browser, screen size and the site you came from, and in Segiz Qyr the age group and language. No names, no answers, no cookies. The IP address is not stored. The counting is done by', 'Do not count this device', 'This device is not counted. Count it again'),
 'kk': ('Кіру статистикасы', 'Қолданбалар беті мен браузердегі ойындар кіру санын, ойын ұзақтығын (1 немесе 10 минут) және аяқталған деңгейлерді санайды. Бұған қоса ел немесе аймақ, браузер, экран өлшемі, қай сайттан келгеніңіз, ал «Сегіз қыр» ойынында жас тобы мен тіл саналады. Есім де, жауап та, cookie де жоқ. IP-мекенжай сақталмайды. Санайтын қызмет:', 'Бұл құрылғыны санамау', 'Бұл құрылғы саналмайды. Қайта санау'),
 'ru': ('Статистика посещений', 'Страницы с приложениями и браузерные игры считают посещения, длительность игры (1 или 10 минут) и законченные уровни. Ещё учитываются страна или регион, браузер, размер экрана и сайт, с которого вы пришли, а в Segiz Qyr возрастная группа и язык. Без имён, без ответов, без cookie. IP-адрес не сохраняется. Считает сервис', 'Не считать это устройство', 'Это устройство не считается. Считать снова'),
}

def page(L):
    t = T[L]
    pre = "" if L == "en" else f"/{L}"
    langs = []
    for code, lab in (("en", "EN"), ("kk", "ҚАЗ"), ("ru", "РУС")):
        href = "/apps/" if code == "en" else f"/{code}/apps/"
        langs.append(f'<li><span class="current" aria-current="page" lang="{code}">{lab}</span></li>' if code == L
                     else f'<li><a href="{href}" lang="{code}" hreflang="{code}">{lab}</a></li>')
    cards, toc = [], []
    for a in t["apps"]:
        k = LINKS[a["id"]]
        toc.append(f'<li><a href="#{a["id"]}">{a["name"]}</a></li>')
        icon = (f'<img src="{k["icon"]}" alt="" width="64" height="64">' if k.get("icon")
                else f'<span class="app-emoji" aria-hidden="true">{k["emoji"]}</span>')
        btns, small = [], []
        if k.get("apk"):
            size, sha = apk(k["apk"])
            btns.append(f'<a class="btn" href="{k["apk"]}" download>⬇ {t["dl"]} ({size})</a>')
            small.append(f'<p class="app-small">{t["android"].format(v=k["v"])}</p>')
            small.append(f'<p class="app-sha">SHA-256: {sha}</p>')
        if k.get("play"):
            ext = k["play"].startswith("http")
            tgt = ' target="_blank" rel="noopener"' if ext else ""
            btns.append(f'<a class="btn" href="{k["play"]}"{tgt}>▶ {t["play"]}</a>')
        if k.get("src"):
            btns.append(f'<a class="btn" href="{k["src"]}" target="_blank" rel="noopener">{t["src"]} ↗</a>')
        paras = "\n          ".join(f"<p>{p}</p>" for p in a["p"])
        cards.append(f'''      <article class="app-card" id="{a["id"]}">
        <div>
          <div class="app-head">{icon}<div><h2>{a["name"]}</h2><p class="app-tag">{a["tag"]}</p></div></div>
          {paras}
          <div class="app-actions">{"".join(btns)}</div>
          {"".join(small)}
        </div>
        <div><img class="app-shot" src="{k["img"]}" alt="{html.escape(a["alt"])}" width="{k["w"]}" height="{k["h"]}" loading="lazy"></div>
      </article>''')
    steps = "".join(f"<li>{s}</li>" for s in t["steps"])
    canon = f"{URL}{pre}/apps/"
    return f'''<!DOCTYPE html>
<html lang="{L}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{t["title"]} · Bekdaulet Shukirgaliyev</title>
  <meta name="description" content="{html.escape(t["desc"])}">
  <meta property="og:title" content="{t["title"]} · Bekdaulet Shukirgaliyev">
  <meta property="og:description" content="{html.escape(t["desc"])}">
  <meta property="og:image" content="{URL}/apps/qyran/screen.jpg">
  <meta property="og:url" content="{canon}">
  <link rel="canonical" href="{canon}">
  <link rel="alternate" hreflang="en" href="{URL}/apps/">
  <link rel="alternate" hreflang="kk" href="{URL}/kk/apps/">
  <link rel="alternate" hreflang="ru" href="{URL}/ru/apps/">
  <link rel="alternate" hreflang="x-default" href="{URL}/apps/">
  <link rel="icon" href="/assets/monogram.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/style.css">
  <style>{CSS}  </style>
  <script defer src="/count.js"></script>
</head>
<body>
<header class="site-header">
  <nav class="nav container">
    <a class="brand" href="{pre}/" aria-label="B. Shukirgaliyev"><span aria-hidden="true">BS</span></a>
    <ul class="nav-links"><li><a href="{pre}/">{t["main"]}</a></li></ul>
    <ul class="lang-switch" aria-label="Language">{"".join(langs)}</ul>
  </nav>
</header>
<main id="top">
  <section class="section">
    <div class="container">
      <div class="page-head">
        <h1>{t["h1"]}</h1>
        <p class="apps-intro">{t["intro"]}</p>
        <ul class="apps-toc">{"".join(toc)}</ul>
      </div>
{chr(10).join(cards)}
      <div class="howto" id="install">
        <h3>{t["howto"]}</h3>
        <ol>{steps}</ol>
        <p class="app-small">{t["howto_note"]}</p>
      </div>
      <div class="howto" id="statistics">
        <h3>{COUNT[L][0]}</h3>
        <p>{COUNT[L][1]} <a href="https://www.goatcounter.com/help/privacy" target="_blank" rel="noopener">GoatCounter</a>.</p>
        <p><button class="btn" id="count-switch" type="button" data-off="{COUNT[L][2]}" data-on="{COUNT[L][3]}" hidden></button></p>
      </div>
    </div>
  </section>
</main>
<footer class="site-footer">
  <div class="container">
    <p>© 2026 Bekdaulet Shukirgaliyev · <a href="{pre}/">{t["footer"]}</a></p>
    <a class="to-top" href="#top">↑</a>
  </div>
</footer>
</body>
</html>
'''

for L in ("en", "kk", "ru"):
    out = os.path.join(SITE, ("" if L == "en" else L + "/") + "apps/index.html")
    open(out, "w").write(page(L))
    print("wrote", out)
