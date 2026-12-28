# Карта РТУ МИРЭА

[**Открыть карту**](https://shuklinaleksandr.github.io/mirea-v78-map/) · [Скачать APK для Android](https://github.com/ShuklinAleksandr/mirea-v78-map/releases/download/v0.5.39/MIREA-V78.apk) · [Запустить на своём компьютере](#локальный-запуск)

Введите номер аудитории, укажите, откуда идёте, и посмотрите, где свернуть или сменить этаж. Маршрут можно пройти по шагам в 2D или рассмотреть в 3D. В поиске есть и другие места — от гардероба до спортзала.

<a href="https://shuklinaleksandr.github.io/mirea-v78-map/project/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="project/media/hero-plan-dark.webp">
    <img src="project/media/hero-plan-light.webp" width="100%" alt="План кампуса на Вернадского, 78. Открыть страницу проекта.">
  </picture>
</a>

## Установка и быстрый старт

**На телефоне и компьютере** достаточно [открыть сайт](https://shuklinaleksandr.github.io/mirea-v78-map/). На iPhone карту можно добавить на экран «Домой» через меню «Поделиться» в Safari. Чтобы пользоваться картой без сети, откройте её заранее и дождитесь сообщения «Карты кампусов сохранены» в настройках.

**На Android 7.0 и новее** можно установить [тестовый APK 0.5.39](https://github.com/ShuklinAleksandr/mirea-v78-map/releases/tag/v0.5.39). Планы уже в приложении.

**На [веб-карте](https://shuklinaleksandr.github.io/mirea-v78-map/)** можно договориться о встрече прямо у двери. В поле «Куда» нажмите «Выбрать на карте», подведите коридор под метку и подтвердите финиш. Кнопка этажа показывает и корпус, например «Г · 3». В [инструкции](docs/MAP_GUIDE.md) есть подсказки по жестам, переносу кнопок под левую руку и просмотру фасадов вблизи.

1. На сайте нажмите на адрес вверху, выберите кампус и найдите нужное место через поиск.
2. Нажмите «Маршрут сюда». Укажите вход, другую аудиторию или точку на плане.
3. Нажмите «В путь». После лестницы подтвердите этаж вручную. GPS не распознаёт этаж, а внутри здания может показать соседнее помещение.

## Где работают маршруты

| Кампус | Открыть пример |
| --- | --- |
| Вернадского, 78 | [Из Д-203 в Г-213](https://shuklinaleksandr.github.io/mirea-v78-map/#campus=v-78&from=v-78--floor-1--6fo&to=v-78--floor-1--6ds) |
| Вернадского, 86 | [От входа к буфету](https://shuklinaleksandr.github.io/mirea-v78-map/#campus=v-86&projection=3d&view=floor&floor=v-86-floor1&from=v-86--floor-3--2ni&to=v-86-hall-buffet) |
| Стромынка, 20 | [От гардероба к медпункту 103](https://shuklinaleksandr.github.io/mirea-v78-map/#campus=s-20&projection=3d&view=floor&floor=s-20-floor1&from=s-20--floor-0--10a&to=s-20--floor-0--14q) |
| Малая Пироговская, 1, стр. 5 | [От входа в корпус А до Б-410](https://shuklinaleksandr.github.io/mirea-v78-map/#campus=mp-1&view=floor&projection=3d&floor=mp-1-floor1&from=mp-1-main-entrance&to=mp-1-floor4--room--9437c6ef5daab74a) |

**Как попасть в спорткомплекс на Вернадского, 78.** Переход начинается на втором этаже корпуса Д между Д-225 и Д-201. [К раздевалке](https://shuklinaleksandr.github.io/mirea-v78-map/#campus=v-78&view=floor&projection=3d&from=v-78--floor-2--9yb&to=v-78--floor-0--231) идите прямо под лестничной площадкой. [В большой зал](https://shuklinaleksandr.github.io/mirea-v78-map/#campus=v-78&view=floor&projection=3d&from=v-78--floor-2--9yb&to=v-78--floor-1--6kk) поднимайтесь по лестнице слева. [Посмотреть развилку на снимках](docs/WEB_D_SPORTS.md).

Не все двери отмечены на планах. Иногда линия заканчивается у ближайшего ориентира. В таком случае последние метры пройдите по указателям. Для остальных пяти адресов в меню «Кампус» доступны справочные материалы без маршрутов.

[Жесты, горячие клавиши и работа без сети](docs/MAP_GUIDE.md) · [Как строятся маршруты](docs/ROUTING.md)

## Локальный запуск

Для Windows, macOS и Linux понадобятся Git и [Node.js 24](https://nodejs.org/) с npm. Откройте PowerShell или терминал и выполните команды по порядку.

```sh
git clone https://github.com/ShuklinAleksandr/mirea-v78-map.git
cd mirea-v78-map
npm ci
npm run dev
```

Перейдите по адресу из терминала, обычно [http://127.0.0.1:5173](http://127.0.0.1:5173). Оставьте терминал открытым. Чтобы остановить сервер, нажмите `Ctrl+C`.

Если вы скачали ZIP с GitHub, распакуйте его и выполните только `npm ci` и `npm run dev` в папке с `package.json`.

- `npm run check` проверяет форматирование, запускает тесты и собирает сайт. Для тестов нужен Python 3 с командой `python3`.
- `npm run build` собирает сайт в `dist/`. Команда `npm run preview` сначала обновляет сборку, затем открывает локальный сервер.
- `npm run check:maps` проверяет данные, маршруты и отображение этажей. Нужны зависимости из [scripts/requirements-data.txt](scripts/requirements-data.txt).

[Версии в исходном коде](src/version.js) · [Версия сайта и опубликованный коммит](https://shuklinaleksandr.github.io/mirea-v78-map/build-info.json)

[Сборка Android](docs/MOBILE.md) · [Публикация на GitHub Pages](docs/INTERFACE_COMPARISON.md#публикация-одной-веб-сборки) · [Документация и история изменений](docs/README.md)

## Сверка с виртуальными экскурсиями

В ветке `develop` доступны [итоговая проверка четырёх карт](docs/vr-audit/result.md), [покрытие по этажам](docs/vr-audit/floors.md) и [журнал исправлений](docs/vr-audit/changes.md). Откройте [сравнение до и после](docs/vr-audit/review.html) из локальной копии в браузере. Для просмотра снимков и поиска по сценам сервер не нужен. В отчёте указаны маршруты, которые пока заканчиваются у ориентира или не имеют подтверждённого прохода.

## Как поправить карту

Если на месте оказалась стена или вы нашли проход, которого нет на плане, [сообщите об этом](https://github.com/ShuklinAleksandr/mirea-v78-map/issues/new?template=map_correction.md). Укажите адрес, корпус, этаж, откуда и куда шли. По номерам соседних аудиторий проще найти нужный поворот.

[Что ещё нужно уточнить](ВОПРОСЫ_ПО_КАРТЕ.md) · [Как предложить изменения в коде](CONTRIBUTING.md)

## Источники

У проекта нет единой лицензии на код, планы и фотографии. Перед использованием материалов проверьте [их происхождение](docs/DATA_SOURCES.md) и [список источников](docs/SOURCES.md). Данные о территории — © [участники OpenStreetMap](https://www.openstreetmap.org/copyright).
