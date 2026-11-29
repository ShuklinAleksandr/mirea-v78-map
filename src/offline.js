import { Capacitor } from "@capacitor/core";

export async function prepareOfflineMap() {
  if (!import.meta.env.PROD || Capacitor.isNativePlatform()) return;

  const status = document.getElementById("offline-status");
  if (!("serviceWorker" in navigator)) {
    status.textContent =
      "Этот браузер не может сохранить веб-карту для работы без сети.";
    return;
  }

  const serviceWorker = navigator.serviceWorker;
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
      if (registration.waiting && registration.active) {
        status.textContent =
          "Обновление карты сохранено. Закройте вкладки с картой и откройте её снова.";
      } else if (registration.active?.state === "activated") {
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
  } catch {
    status.textContent = failed;
  }
}
