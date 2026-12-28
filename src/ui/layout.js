import { Capacitor } from "@capacitor/core";
import { icon } from "./icons.js";
import { APP_VERSION, WEB_VERSION } from "../version.js";
const displayedVersion = Capacitor.isNativePlatform()
  ? APP_VERSION
  : WEB_VERSION;
export const layout = `
<header class="topbar">
  <a href="#" class="brand" style="display: none;" aria-label="..."></a>

  <div id="destination-heading" hidden><button type="button" aria-label="Отменить выбор финиша" id="destination-back">${icon("arrow", 19)}</button><strong>Куда идём?</strong></div>
  <nav class="map-top" aria-label="Режим карты">
    <div class="breadcrumb" id="breadcrumb">Вернадского, 78 <span>/</span> Общий вид</div>
    <div class="map-view-controls">
      <button id="mode-toggle" type="button" role="switch" aria-label="Трёхмерный вид этажа" title="Переключить на 2D" aria-checked="true" data-map-view-selected="3d"><span aria-hidden="true">3D</span></button>
      <button id="building-view-toggle" type="button" title="Показать здание снаружи" aria-label="Трёхмерное здание" aria-pressed="false">${icon("building")}<span class="building-lock" aria-hidden="true">${icon("lock", 13)}</span></button>
    </div>
  </nav>
  <button type="button" id="campus-directory-open" disabled aria-haspopup="menu" aria-controls="campus-switcher-menu" aria-expanded="false">
    <span class="campus-pin">${icon("pin", 17)}</span>
    <span class="campus-choice"><span id="campus-directory-label">Выбрать кампус</span><span id="campus-address-short"></span><span id="campus-code"></span></span>
    <span class="campus-chevron">${icon("down", 16)}</span>
  </button>
  <button type="button" id="entrance-view" hidden>${icon("entrance", 18)}<span>Главный вход</span></button>
  <button type="button" id="next-floor-open" aria-haspopup="dialog" aria-controls="next-floor-dialog" hidden>Выбрать этаж</button>
  <button class="icon-button" id="settings-open" aria-label="Настройки">${icon("settings")}</button>
</header>
<div id="editor-shade" aria-hidden="true"></div>
<aside class="sidebar" aria-label="Поиск и навигация">
  <button class="sheet-handle" id="sheet-toggle" aria-controls="sheet-content" aria-label="Развернуть панель" aria-expanded="false"><span class="sheet-grip"></span><span class="sheet-finish-label" aria-hidden="true">Готово</span><span class="sheet-route-return" aria-hidden="true">К навигации</span><span class="sheet-search-icon" aria-hidden="true">${icon("search")}</span><span class="sheet-collapsed-title">Аудитория или место</span></button>
  <div class="desktop-sidebar-header"><button id="desktop-search" type="button" aria-keyshortcuts="Control+k Meta+k /" aria-label="Поиск по карте" aria-controls="sheet-content" aria-expanded="true" title="Поиск · Ctrl K / ⌘ K">${icon("search", 18)}<span>Поиск по карте</span><kbd aria-hidden="true">/</kbd></button><button id="desktop-collapse" class="icon-button" type="button" aria-label="Свернуть панель" title="Свернуть панель">${icon("close", 18)}</button></div>
  <div class="sidebar-scroll" id="sheet-content">
    <div id="explore-panel"><div class="search-wrap"><div class="search-box">${icon("search", 19)}<input id="search" type="search" autocomplete="off" enterkeyhint="search" placeholder="Аудитория или место" aria-label="Поиск помещения" role="combobox" aria-autocomplete="list" aria-controls="search-options" aria-expanded="false"/><button type="button" id="search-clear" class="input-clear" aria-label="Очистить поиск и категорию" hidden>${icon("close", 17)}</button></div><div id="results" class="search-results" hidden></div><p id="search-status" class="search-status" role="status"></p></div>
    <div id="place-categories" class="place-categories" role="group" aria-label="Полезные места"></div>
    <div id="saved-places"></div>
    <button type="button" id="campus-overview" class="secondary-button" hidden>Все корпуса</button>
  </div>
<section class="room-card" id="room-card" hidden aria-live="polite"></section>
<section id="route-panel" hidden aria-label="Построить маршрут">
<div id="route-point-heading" hidden><strong>Маршрут</strong><button id="route-point-close" aria-label="Свернуть маршрут">${icon("close", 18)}</button></div>
<button id="route-back-search" type="button" class="route-back-search">${icon("arrow", 16)}К поиску</button>
<div class="route-inputs"><div class="route-field"><span class="endpoint-dot start" aria-hidden="true"></span><input id="route-from" aria-label="Откуда" placeholder="Откуда идём?" autocomplete="off" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-controls="route-results" aria-expanded="false"/><button type="button" class="input-clear" id="route-from-clear" aria-label="Очистить поле «Откуда»">${icon("close", 17)}</button><small hidden class="route-point-caption" id="route-from-caption"></small></div><div class="route-field"><span class="endpoint-dot end" aria-hidden="true"></span><input id="route-to" aria-label="Куда" placeholder="Куда идём?" autocomplete="off" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-controls="route-results" aria-expanded="false"/><button type="button" class="input-clear" id="route-to-clear" aria-label="Очистить поле «Куда»">${icon("close", 17)}</button><small hidden class="route-point-caption" id="route-to-caption"></small></div><button id="route-swap" aria-label="Поменять начало и конец">${icon("swap", 20)}</button></div>
<div class="route-origin-actions"><button hidden id="route-use-entrance" type="button" class="route-current-origin">От входа</button><button id="route-use-location" class="route-current-origin" type="button" aria-label="От меня — начать маршрут от моего местоположения на выбранном этаже">${icon("locate", 15)}От меня</button><button type="button" class="route-current-origin" id="route-pick-origin" aria-label="На карте — выбрать начало маршрута" title="Выбрать начало маршрута на плане">На карте</button></div>
<div id="route-results" aria-label="Точки маршрута" role="listbox" class="route-results" hidden></div>
<button id="route-build" class="primary-button">${icon("route", 18)}Построить маршрут</button>
<p id="route-status" class="route-status" role="status">Выберите две точки. Начало пути задаётся вручную.</p>
<div id="route-sections" role="group" aria-labelledby="route-sections-title" hidden>
<strong id="route-sections-title">Отдельные участки</strong>
<button id="route-section-first" type="button" class="secondary-button" hidden></button>
<button id="route-section-second" type="button" class="secondary-button" hidden></button>
</div>
<div id="route-other-marks" role="group" aria-label="Другие отметки на этаже" hidden></div>
<button type="button" id="route-show-place" class="secondary-button" hidden>Показать на плане</button>
<div id="route-summary" hidden></div><div id="route-steps" hidden></div>
<div id="route-actions" class="route-actions" hidden><button id="route-fit">${icon("expand", 16)}Показать путь</button><button id="route-edit" aria-label="Изменить точки маршрута">Изменить</button><button id="route-share">${icon("share", 16)}Поделиться</button><button id="route-clear">Сбросить</button></div>
</section></div>
</aside>
<div id="campus-menu-layer"><div id="campus-switcher-menu" role="menu" aria-label="Выбрать кампус" hidden></div></div>
<dialog id="route-choice-dialog" aria-labelledby="route-choice-title"><div class="dialog-heading"><h2 id="route-choice-title">Как идти в корпус И?</h2><button id="route-choice-close" type="button" class="icon-button" aria-label="Закрыть выбор пути">${icon("close")}</button></div><div id="route-choice-list" aria-label="Варианты маршрута"></div></dialog>
<main class="map-shell">
  <div id="viewport" tabindex="0" role="region" aria-label="Карта. Стрелки перемещают карту, плюс и минус меняют масштаб"><div id="map-destination-pin" aria-hidden="true" hidden></div><div id="location-crosshair" class="location-crosshair" aria-hidden="true" hidden><span></span></div></div>
  <div id="place-map-bar" role="group" aria-label="Места на карте" hidden>
    <button id="place-map-list" type="button" aria-haspopup="dialog" aria-controls="place-map-dialog">${icon("list", 19)}<span><b id="place-map-count"></b><small id="place-map-scope"></small></span></button>
    <button id="place-map-clear" type="button" title="Убрать отметки" aria-label="Убрать отметки">${icon("close", 19)}</button>
  </div>
  <div class="focus-floor-status"><div id="focus-floor-status" aria-live="polite"></div><button id="building-rooms-open" type="button" title="Аудитории корпуса" aria-label="Аудитории корпуса" aria-haspopup="dialog" aria-controls="building-rooms-dialog" hidden><span class="landscape-button-icon">${icon("search")}</span><span>Аудитории</span></button></div>
  <div class="map-title"><div class="eyebrow" id="view-eyebrow">ПРОСТРАНСТВО УНИВЕРСИТЕТА</div><h1 id="view-title">Весь кампус.<br><span>Каждый поворот.</span></h1><p id="view-description">Выберите корпус, чтобы заглянуть внутрь</p><div class="exterior-actions" id="exterior-actions"><button id="street-view">${icon("pin", 14)} Вид с улицы</button><button id="open-interior">${icon("layers", 14)} Открыть этаж</button><button id="aerial-view">${icon("cube", 14)} С высоты</button></div></div>
  <div id="floor-rail" class="floor-rail" role="group" aria-label="Переключение этажей"></div>
  <div class="map-tools"><button id="locate-open" title="Моё местоположение" aria-label="Моё местоположение">${icon("locate")}</button><button id="fit" title="Показать целиком" aria-label="Показать целиком">${icon("expand")}</button><div class="zoom-tools"><button id="zoom-in" aria-label="Приблизить">${icon("plus", 22)}</button><button id="zoom-out" aria-label="Отдалить">${icon("minus", 22)}</button></div></div>
  <button id="route-open" type="button" aria-label="Маршрут" title="Маршрут" aria-controls="route-panel">${icon("route", 20)}<span>Маршрут</span></button>
  <div id="location-pick-banner" class="location-pick-banner" hidden><div class="location-pick-info"><span id="destination-symbol" hidden aria-hidden="true"></span><b id="location-pick-banner-text">Передвиньте карту под меткой</b><small id="location-pick-validity" role="status"></small></div><div class="location-pick-actions"><button id="location-pick-cancel">Отмена</button><button id="location-pick-confirm" class="primary-button" disabled>Я здесь</button></div></div>
  <button id="desktop-help-open" class="desktop-map-help" type="button" aria-haspopup="dialog" aria-controls="desktop-help-dialog">${icon("info", 16)}Управление</button>
  <div class="orientation"><span class="axis-arrow">↗</span><small>Оси плана</small></div>
  <div class="hover-tip" id="hover-tip" hidden></div>
  <div class="map-bottom"><div class="map-caption"><span class="caption-icon">${icon("layers", 23)}</span><div><b id="caption-title">Планы → пространство</b><small id="caption-subtitle">Загрузка…</small></div><span class="approx-badge" id="metric-badge">Высоты ≈</span></div><div class="legend"><span><i class="legend-room"></i>Помещения</span><span><i class="legend-stairs"></i>Лестницы</span><span><i class="legend-unknown"></i>Не уточнено</span></div></div>
  <div class="map-status"><span id="interaction-hint">Перетаскивание — вращение · ПКМ — перемещение · колесо — масштаб</span><span id="scale-note">Горизонтальная геометрия по плану</span></div>
  <div class="loading" id="loading"><span class="loader"></span><b>Собираем пространство</b><small id="load-message">Читаем планы кампуса</small></div>
  <div class="error-state" id="error" hidden></div>
</main>
<dialog id="desktop-help-dialog" aria-labelledby="desktop-help-title"><div class="dialog-heading"><h2 id="desktop-help-title">Управление на компьютере</h2><button id="desktop-help-close" class="icon-button" type="button" aria-label="Закрыть подсказки">${icon("close")}</button></div><div class="desktop-help-content"><dl><dt>Перемещение</dt><dd>Зажмите левую кнопку мыши и двигайте карту.</dd><dt>Поворот и наклон 3D</dt><dd>Зажмите правую кнопку мыши или Shift и левую кнопку.</dd><dt>Масштаб</dt><dd>Колесо мыши, прокрутка трекпада или клавиши + и −.</dd><dt>Быстрый поиск</dt><dd>Ctrl K на Windows, ⌘ K на Mac или /.</dd><dt>Выбор подсказки</dt><dd>Стрелки ↑ ↓ и Enter.</dd><dt>Перемещение с клавиатуры</dt><dd>Нажмите на карту, затем используйте стрелки.</dd><dt>Показать целиком</dt><dd>Клавиша 0.</dd><dt>Закрыть окно или подсказки</dt><dd>Escape.</dd></dl><p>При вводе текста клавиши работают в поле. Кнопки маршрута «Назад» и «Далее» находятся в левой колонке.</p></div></dialog>
<button id="clean-map-exit" type="button" hidden>Вернуть интерфейс</button>
<button id="map-hud-reveal" type="button" class="sr-only" hidden>Показать кнопки карты</button>
<section id="route-guidance-dock" class="route-guidance-dock" hidden aria-label="Навигация по маршруту" aria-live="polite"></section>
<dialog id="building-rooms-dialog" aria-labelledby="building-rooms-title"><div class="dialog-heading"><h2 id="building-rooms-title">Аудитории</h2><button type="button" id="building-rooms-close" class="icon-button" aria-label="Закрыть список аудиторий">${icon("close")}</button></div><div class="building-rooms-content"><label id="building-rooms-filter">Этаж<select id="building-rooms-floor"></select></label><div id="building-rooms-list"></div></div></dialog>
<dialog id="place-map-dialog" aria-labelledby="place-map-title">
  <div class="dialog-heading"><h2 id="place-map-title">Места на карте</h2><button id="place-map-close" class="icon-button" type="button" aria-label="Закрыть список">${icon("close")}</button></div>
  <div id="place-map-filters">
    <label class="floor-wing" id="place-map-type-label">Тип<select id="place-map-type"></select></label>
    <label class="floor-wing" id="place-map-level-label">План<select id="place-map-level"></select></label>
    <button type="button" class="primary-button" id="place-map-apply">Показать на карте</button>
  </div>
  <div id="place-map-items"></div>
</dialog>
<dialog id="next-floor-dialog" aria-labelledby="next-floor-title">
  <h2 id="next-floor-title" class="sr-only" tabindex="-1" autofocus>Этажи</h2>
  <label class="floor-wing"><select id="next-floor-wing" aria-label="Выбрать корпус"></select>${icon("down", 16)}</label>
  <div id="next-floor-list" class="next-floor-list"></div>
  <p class="floor-entry-tip" id="floor-entry-tip" hidden>Главный вход · 2 этаж</p>
  <button type="button" id="next-floor-rooms" class="next-floor-rooms">Аудитории корпуса ${icon("down", 16)}</button>
  <button type="button" id="next-floor-close" class="sr-only">Закрыть этажи</button>
</dialog>
<dialog id="location-dialog" aria-labelledby="location-title"><div class="dialog-heading"><h2 id="location-title">Местоположение</h2><button id="location-close" class="icon-button" aria-label="Закрыть местоположение">${icon("close")}</button></div><div class="location-content"><p id="location-current"></p><p id="location-tracking-state" role="status"></p><button id="location-gps" class="primary-button">Включить геопозицию</button><label id="location-follow-row" class="toggle-row" hidden><span>Следовать за мной</span><input id="location-follow" type="checkbox" checked/><span class="switch"></span></label><p id="location-heading-state"></p><button id="location-enable-heading" type="button" class="secondary-button" hidden>Включить направление телефона</button><button id="location-map" class="secondary-button">Уточнить точку на карте</button><p class="micro-note">Этаж переключается на карте. Геопозиция внутри здания приблизительная; если точка сместилась, уточните её заново.</p><button id="location-reset-correction" class="secondary-button" hidden>Сбросить поправку</button><p id="location-feedback" role="status"></p><details class="gps-refinement-records" hidden><summary>Уточнения GPS<span id="gps-refinement-count"></span></summary><p id="gps-refinement-state" class="micro-note" role="status"></p><div class="gps-refinement-actions"><button id="gps-refinement-export" class="secondary-button" hidden>Выгрузить JSON</button><button id="gps-refinement-clear" class="location-clear" hidden>Удалить записи</button></div><p class="micro-note">Сохраняются только отмеченные вами места и соответствующие показания GPS. Это не запись всего пути; отправка файла — по вашей кнопке.</p></details><button id="location-clear" class="location-clear" hidden>Убрать точку</button></div></dialog>
<dialog id="settings-dialog" aria-labelledby="settings-title"><div class="dialog-heading"><h2 id="settings-title">Настройки</h2><button id="settings-close" class="icon-button" aria-label="Закрыть настройки">${icon("close")}</button></div><div class="settings-content"><label>Тема<select id="theme-setting"><option value="system">Системная</option><option value="light">Светлая</option><option value="dark">Тёмная</option></select></label>
<div id="winter-controls" class="winter-controls" hidden>
  <p class="micro-note">Снег оседает на панелях сам. Чтобы его стряхнуть, резко поднимите телефон.</p>
  <button id="winter-motion-enable" class="secondary-button" type="button" hidden>Включить стряхивание</button>
  <p id="winter-motion-status" class="micro-note" role="status" hidden></p>
</div>
<label>Качество карты<select id="quality-setting"><option value="balanced" selected>Баланс</option><option value="low">Экономное</option><option value="high">Высокое</option><option value="ultra">Ультра</option><option value="auto">Авто</option></select></label><label>Лимит кадров<select id="frame-rate-setting"><option value="auto">Авто</option><option value="30">30 кадров/с</option><option value="60">60 кадров/с</option><option value="120">120 кадров/с</option><option value="144">144 кадра/с</option></select></label><p class="micro-note">«Ультра» повышает чёткость карты. Плавность зависит от частоты экрана и производительности устройства.</p><p class="micro-note next-graphics-note">В автоматическом режиме качество подстраивается под плавность движения карты. Ручной выбор сохраняется.</p><label class="toggle-row"><span>Анимации</span><input id="motion-setting" type="checkbox" role="switch" checked aria-describedby="motion-setting-hint"/><span class="switch"></span></label><p class="micro-note" id="motion-setting-hint">Снег, гирлянда и плавные переходы.</p><button id="location-options" type="button" class="secondary-button">Местоположение и уточнение точки</button>
<section class="settings-layers touch-settings" aria-labelledby="touch-settings-title"><h3 id="touch-settings-title">На телефоне</h3>
<label class="toggle-row"><span>Масштаб одним пальцем</span><input id="quick-zoom-setting" type="checkbox" role="switch" aria-describedby="quick-zoom-hint"/><span class="switch"></span></label>
<p class="micro-note" id="quick-zoom-hint">Двойное касание всегда приближает карту. Если включить эту настройку, на втором касании можно вести палец вниз для приближения или вверх для отдаления.</p>
<label class="toggle-row"><span>Кнопки слева</span><input id="left-controls-setting" type="checkbox" role="switch" aria-describedby="left-controls-hint"/><span class="switch"></span></label>
<p class="micro-note" id="left-controls-hint">Масштаб, обзор, местоположение и кнопка маршрута у левого края.</p>
</section>
<div class="settings-layers"><h3>На карте</h3><label class="toggle-row"><span>Поворачивать по компасу</span><input id="heading-follow-setting" type="checkbox" checked/><span class="switch"></span></label><label class="toggle-row"><span>Ведение по линии маршрута</span><input id="route-snap-setting" type="checkbox" checked aria-describedby="route-snap-hint"/><span class="switch"></span></label><p class="micro-note" id="route-snap-hint">«От меня» выбирает ближайший подтверждённый проход. Метка и камера следуют по маршруту, пока вы рядом. После лестницы подтвердите этаж вручную.</p><label class="toggle-row"><span>Начинать GPS-ведение сразу после построения</span><input id="route-auto-start-setting" type="checkbox"/><span class="switch"></span></label><button id="clean-map-enter" type="button" class="secondary-button">Чистая карта</button><label class="toggle-row"><span>Подписи мест</span><input type="checkbox" id="labels" checked/><span class="switch"></span></label><label class="toggle-row"><span>Фасады зданий</span><input type="checkbox" id="facades" checked/><span class="switch"></span></label><label class="toggle-row"><span>Соседние корпуса</span><input type="checkbox" id="neighbors"/><span class="switch"></span></label></div><section id="settings-campus-links" class="settings-layers" aria-labelledby="settings-campus-title" hidden><h3 id="settings-campus-title">Материалы кампуса</h3><div id="settings-campus-materials"></div></section><div class="settings-note"><b>Офлайн-карта</b><p id="offline-status">Для первого открытия веб-карты нужен интернет. В мобильном приложении карта уже сохранена.</p></div><p class="micro-note">Контуры — по исходным планам. Высоты, фасады и расстояния приблизительны. Занятость аудиторий не отслеживается.</p><p class="micro-note">Территория кампуса · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></p><p id="app-version" class="micro-note">Версия ${displayedVersion}</p></div></dialog>
<div id="map-notice" hidden><span id="notice-symbol" aria-hidden="true"></span><span id="toast" role="status" hidden></span><button type="button" id="notice-close" aria-label="Закрыть уведомление">${icon("close", 16)}</button></div>`;
