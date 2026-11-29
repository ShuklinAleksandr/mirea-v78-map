import { Capacitor } from "@capacitor/core";

export async function prepareOfflineMap(canReloadMap) {
  if (!import.meta.env.PROD || Capacitor.isNativePlatform()) return;

  const status = document.getElementById("offline-status");
  if (!("serviceWorker" in navigator)) {
    status.textContent =
      "Этот браузер не может сохранить веб-карту для работы без сети.";
    return;
  }

  const serviceWorker = navigator.serviceWorker;
  const version = document.querySelector('meta[name="map-release"]')?.content;
  let updateReady = false;
  let retryTimer;

  function checkCurrentRelease() {
    serviceWorker.controller?.postMessage({
      type: "CHECK_MAP_RELEASE",
      version,
    });
  }
  function checkController() {
    const controller = serviceWorker.controller;
    if (controller?.state === "activating") {
      controller.addEventListener("statechange", checkCurrentRelease, {
        once: true,
      });
    } else checkCurrentRelease();
  }
  function applyUpdate() {
    if (canReloadMap()) {
      location.reload();
      return;
    }
    retryTimer = setTimeout(applyUpdate, 3000);
  }
  serviceWorker.addEventListener("message", (event) => {
    if (
      event.source === serviceWorker.controller &&
      event.data?.type === "MAP_RELEASE_READY" &&
      event.data.version !== version &&
      !updateReady
    ) {
      updateReady = true;
      status.textContent =
        "Новая версия сохранена. Карта обновится автоматически после завершения текущего действия.";
      applyUpdate();
    }
  });
  serviceWorker.addEventListener("controllerchange", checkController);
  const failed =
    "Не удалось сохранить карту. Откройте её снова, когда появится интернет.";
  status.textContent =
    "Сохраняем карту, поиск и данные для маршрутов. Дождитесь окончания загрузки.";
  try {
    const base = new URL(import.meta.env.BASE_URL, location.origin);
    const registration = await serviceWorker.register(new URL("sw.js", base), {
      updateViaCache: "none",
    });
    function updateStatus() {
      if (updateReady) return;
      const active = registration.active;
      if (active?.state === "activating") {
        active.addEventListener("statechange", updateStatus, { once: true });
      } else if (active?.state === "activated") {
        status.textContent =
          "Карта Вернадского, 78 сохранена. Поиск, этажи и маршруты доступны без сети.";
      } else if (
        !registration.installing &&
        !registration.waiting &&
        !registration.active
      ) {
        status.textContent = failed;
      }
    }
    function watchInstallation() {
      registration.installing?.addEventListener("statechange", updateStatus);
    }
    watchInstallation();
    registration.addEventListener("updatefound", watchInstallation);
    serviceWorker.addEventListener("controllerchange", updateStatus);
    updateStatus();

    let checking = false;
    async function checkForUpdate() {
      checkController();
      if (
        checking ||
        navigator.onLine === false ||
        !registration.active ||
        registration.installing
      )
        return;
      checking = true;
      try {
        await registration.update();
      } catch {
        // Keep the verified offline copy when Pages or the connection is unavailable.
      } finally {
        checking = false;
      }
    }
    function checkVisibleMap() {
      if (!document.hidden) checkForUpdate();
    }
    document.addEventListener("visibilitychange", checkVisibleMap);
    window.addEventListener("online", checkVisibleMap);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        if (updateReady) {
          clearTimeout(retryTimer);
          applyUpdate();
        } else checkVisibleMap();
      }
    });
    setInterval(checkVisibleMap, 15 * 60 * 1000);
    checkForUpdate();
  } catch {
    status.textContent = failed;
  }
}
