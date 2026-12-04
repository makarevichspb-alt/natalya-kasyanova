/**
 * ============================================================================
 * НАСТРОЙКИ ВЕБ-ВИЗИТКИ НАТАЛЬИ КАСЬЯНОВОЙ («НАШЕ АГЕНТСТВО»)
 * ============================================================================
 */

window.MARINA_CONFIG = {
  agentName: "Наталья Касьянова",
  roleTitle: "Эксперт по недвижимости • Воронеж и все города России",

  agencyName: "НАШЕ АГЕНТСТВО",
  agencySlogan: "НЕДВИЖИМОСТЬ ДЛЯ ЖИЗНИ",
  branchInfo: "Филиал: Воронеж, Воронежская обл. и все города России",
  headOfficeInfo: "Головной офис: г. Ростов-на-Дону, ул. Мечникова, 114",

  phone: "+7 900 306 92 88",
  phoneDigits: "79003069288",
  email: "kasyanovanv1986@mail.ru",

  telegramUsername: "kasyanovakeratin",
  whatsappLink: "https://wa.me/qr/FARH24EDSQXGF1",
  maxLink: "https://max.ru/u/f9LHodD0cOLWvZVTFEoeJBV_Y4i2EEHCHB-dIYQWJEC-fd-2HVGXufgWLGE",

  // Фирменный портрет из папки assets/
  photoUrl: "./assets/natalya-portrait.jpg?v=20261204",

  // ЗАЩИЩЁННЫЙ РЕЖИМ (Cloudflare Worker): токен бота и ntfy.sh скрыты в секретах Cloudflare.
  leadProxyUrl: "https://natalya-lead-proxy.makarevichspb.workers.dev",

  // Коды регионов РФ (Наш.Дом.РФ / ЕИСЖС) для автообновляемой витрины раз в 2 дня:
  // 36 = Воронеж и Воронежская область
  showcaseRegions: "36",

  // Город/регион агента для динамических вопросов квиза и заголовков
  cityName: "Воронеж",
  cityIn: "в Воронеж",
  regionShort: "Воронеж",
  quickCities: ["Воронеж", "Москва", "Ростов-на-Дону"],

  // Открытые поля очищены — вся отправка идёт через leadProxyUrl
  telegramBotToken: "",
  telegramChatId: "",
  crmSyncTopic: ""
};
