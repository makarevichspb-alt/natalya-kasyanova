/**
 * Web Business Card & Telegram Mini App — Марина («Наше Агентство»)
 * Zero-backend interactive controller: Telegram SDK, Calculator, Showcase, 5-step CRM Quiz.
 */

(function () {
  "use strict";

  // --------------------------------------------------------------------------
  // 1. CONFIGURATION & TELEGRAM MINI APP INIT
  // --------------------------------------------------------------------------

  var DEFAULT_CONFIG = {
    agentName: "Наталья Касьянова",
    roleTitle: "Эксперт по недвижимости • Все города России",
    agencyName: "НАШЕ АГЕНТСТВО",
    agencySlogan: "НЕДВИЖИМОСТЬ ДЛЯ ЖИЗНИ",
    branchInfo: "Филиал: Воронеж, Воронежская обл. и все города России",
    headOfficeInfo: "Головной офис: г. Ростов-на-Дону, ул. Мечникова, 114",
    phone: "+7 900 306 92 88",
    phoneDigits: "79003069288",
    email: "kasyanovanv1986@mail.ru",
    telegramUsername: "kasyanovakeratin",
    whatsappLink: "https://wa.me/qr/I7TEJQP6U4U2K1",
    maxLink: "https://max.ru/u/f9LHodD0cOIU6LUC005Vnyp9tiCvzGV9gjGuvDiHwqalAToUtyX7tgC09qM",
    photoUrl: "./assets/natalya-portrait.jpg?v=20261204",
    leadProxyUrl: "",
    showcaseRegions: "36",
    cityName: "Воронеж",
    cityIn: "в Воронеж",
    regionShort: "Воронеж",
    quickCities: ["Воронеж", "Москва", "Ростов-на-Дону"],
    telegramBotToken: "",
    telegramChatId: "",
    crmSyncTopic: ""
  };

  var cfg = Object.assign({}, DEFAULT_CONFIG, window.MARINA_CONFIG || {});
  cfg.telegramUsername = String(cfg.telegramUsername || "").replace(/^@+/, "").trim();
  cfg.phoneDigits = String(cfg.phoneDigits || "").replace(/\D/g, "");
  cfg.leadProxyUrl = String(cfg.leadProxyUrl || "").trim();
  cfg.telegramBotToken = String(cfg.telegramBotToken || "").trim();
  cfg.telegramChatId = String(cfg.telegramChatId || "").trim();
  cfg.crmSyncTopic = String(cfg.crmSyncTopic || "").trim();

  var tgApp = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  function initTelegramWebApp() {
    if (!tgApp) return;
    try {
      tgApp.ready();
      tgApp.expand();
      if (typeof tgApp.setHeaderColor === "function") {
        tgApp.setHeaderColor("#07090D");
      }
      if (typeof tgApp.setBackgroundColor === "function") {
        tgApp.setBackgroundColor("#07090D");
      }
    } catch (_err) {
      // Safe fallback in older Telegram clients
    }
  }

  function haptic(style) {
    if (!tgApp || !tgApp.HapticFeedback) return;
    try {
      tgApp.HapticFeedback.impactOccurred(style || "light");
    } catch (_err) {
      // Ignore if unsupported
    }
  }

  // --------------------------------------------------------------------------
  // 2. HELPERS (LINKS, FORMATTING, TOAST, CLIPBOARD)
  // --------------------------------------------------------------------------

  function buildTelegramUrl(text) {
    var base = "https://t.me/" + encodeURIComponent(cfg.telegramUsername || "kasyanovakeratin");
    if (!text) return base;
    return base + "?text=" + encodeURIComponent(text);
  }

  function buildWhatsAppUrl(text) {
    if (!text && cfg.whatsappLink) return cfg.whatsappLink;
    var digits = cfg.phoneDigits || "79003069288";
    var base = "https://wa.me/" + digits;
    if (!text) return base;
    return base + "?text=" + encodeURIComponent(text);
  }

  function openExternalUrl(url, isTelegramLink) {
    if (!url) return;
    if (tgApp) {
      try {
        if (isTelegramLink && typeof tgApp.openTelegramLink === "function") {
          tgApp.openTelegramLink(url);
          return;
        }
        if (typeof tgApp.openLink === "function") {
          tgApp.openLink(url);
          return;
        }
      } catch (_err) {
        // Fallback below
      }
    }
    var opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) {
      window.location.href = url;
    }
  }

  function formatRub(amount) {
    return Math.round(amount).toLocaleString("ru-RU") + " ₽";
  }

  function formatMln(val) {
    var num = Number(val);
    if (!isFinite(num)) return "0";
    return Number.isInteger(num) ? String(num) : num.toFixed(1).replace(/\.0$/, "");
  }

  function pluralYears(n) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return n + " год";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return n + " года";
    return n + " лет";
  }

  var toastTimer = null;
  function showToast(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.add("hidden");
    }, 2800);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return fallbackCopy(text); }
      );
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (_err) {
      return false;
    }
  }

  function scrollToEl(selector) {
    var target = document.querySelector(selector);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // --------------------------------------------------------------------------
  // 3. HYDRATE UI FROM MARINA_CONFIG
  // --------------------------------------------------------------------------

  function hydrateConfigBindings() {
    document.title = cfg.agentName + " — " + cfg.roleTitle + " | " + cfg.agencyName;

    var bindNodes = document.querySelectorAll("[data-bind]");
    bindNodes.forEach(function (node) {
      var key = node.getAttribute("data-bind");
      if (key && cfg[key] !== undefined) {
        node.textContent = cfg[key];
      }
    });

    // Avatar / Monogram
    var monogramEl = document.getElementById("avatarMonogram");
    var avatarImg = document.getElementById("avatarImage");
    if (monogramEl && cfg.agentName) {
      monogramEl.textContent = cfg.agentName.trim().charAt(0).toUpperCase();
    }
    if (avatarImg && cfg.photoUrl) {
      avatarImg.src = cfg.photoUrl;
      avatarImg.alt = cfg.agentName + " — " + cfg.agencyName;
      avatarImg.onload = function () {
        avatarImg.classList.remove("hidden");
        if (monogramEl) monogramEl.classList.add("hidden");
      };
    }

    // Dynamic city localization for advantages, remote section, and quiz
    var regionText = cfg.regionShort || cfg.cityName || "Россия";
    var cityText = cfg.cityName || "вашем городе";
    var cityInText = cfg.cityIn || ("в " + cityText);

    var advDevTitle = document.getElementById("advantagesDevelopersTitle");
    if (advDevTitle) {
      advDevTitle.textContent = "Независимое сравнение 40+ застройщиков (" + regionText + " и вся Россия)";
    }
    var remoteTitle = document.getElementById("remoteSectionTitle");
    if (remoteTitle) {
      remoteTitle.textContent = "Дистанционная покупка (" + cityText + " и любой город России)";
    }
    var relocateBtn = document.getElementById("quizRelocateBtn");
    if (relocateBtn) {
      var relocateVal = "Переезд " + cityInText;
      relocateBtn.setAttribute("data-value", relocateVal);
      var relocateTitle = relocateBtn.querySelector(".option-card__title");
      if (relocateTitle) relocateTitle.textContent = relocateVal;
    }
    var quickPillsEl = document.getElementById("quickCityPills");
    if (quickPillsEl && Array.isArray(cfg.quickCities) && cfg.quickCities.length > 0) {
      quickPillsEl.innerHTML = cfg.quickCities
        .map(function (c) {
          return '<button type="button" class="mini-pill" data-city="' + escapeHtml(c) + '">' + escapeHtml(c) + "</button>";
        })
        .join("");
    }
    var inputCityEl = document.getElementById("inputCity");
    if (inputCityEl) {
      inputCityEl.placeholder = "Например: " + cityText + " или другой город";
    }

    // Contact links (Hero + Footer)
    var greeting = "Здравствуйте, " + cfg.agentName + "! Пишу с вашей визитки по подбору новостройки (" + regionText + " и города России).";
    var tgHref = buildTelegramUrl(greeting);
    var waHref = cfg.whatsappLink || buildWhatsAppUrl(greeting);
    var maxHref = cfg.maxLink || "https://max.ru/u/f9LHodD0cOIU6LUC005Vnyp9tiCvzGV9gjGuvDiHwqalAToUtyX7tgC09qM";
    var telHref = "tel:+" + (cfg.phoneDigits || "79003069288");

    var mapHref = [
      ["btnHeroTelegram", tgHref],
      ["btnHeroWhatsapp", waHref],
      ["btnHeroMax", maxHref],
      ["btnHeroCall", telHref],
      ["footerPhoneLink", telHref],
      ["footerTgLink", tgHref],
      ["footerWaLink", waHref],
      ["footerMaxLink", maxHref]
    ];

    mapHref.forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) el.setAttribute("href", pair[1]);
    });

    // Inside Telegram Mini App, pre-fill client's first name / @username in Step 5
    if (tgApp && tgApp.initDataUnsafe && tgApp.initDataUnsafe.user) {
      var user = tgApp.initDataUnsafe.user;
      var inputName = document.getElementById("inputName");
      var inputContact = document.getElementById("inputContact");
      if (inputName && !inputName.value && user.first_name) {
        inputName.value = user.first_name;
      }
      if (inputContact && !inputContact.value && user.username) {
        inputContact.value = "@" + user.username;
      }
    }
  }

  // --------------------------------------------------------------------------
  // 4. INTERACTIVE MORTGAGE CALCULATOR
  // --------------------------------------------------------------------------

  var calcState = {
    preset: "family",
    programName: "Семейная 6%",
    rate: 6,
    priceMln: 8.5,
    priceRub: 8500000,
    downPct: 20,
    downMode: "pct",
    termYears: 20,
    monthlyRub: 0,
    downRub: 1700000,
    loanRub: 0
  };

  function formatNumberSpaces(num) {
    return String(Math.round(num || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function parseDigitsOnly(str) {
    var digits = String(str || "").replace(/[^\d]/g, "");
    return digits ? parseInt(digits, 10) : 0;
  }

  function updateRangeFill(input) {
    if (!input) return;
    var min = parseFloat(input.min) || 0;
    var max = parseFloat(input.max) || 100;
    var val = parseFloat(input.value) || 0;
    var pct = ((val - min) / (max - min)) * 100;
    pct = Math.max(0, Math.min(100, pct));
    input.style.setProperty("--fill", pct.toFixed(1) + "%");
  }

  function recalcMortgage() {
    var priceRub = Math.max(0, Math.round(calcState.priceRub || calcState.priceMln * 1000000));
    calcState.priceRub = priceRub;
    calcState.priceMln = priceRub / 1000000;

    var downRub;
    if (calcState.downMode === "rub") {
      downRub = Math.min(priceRub, Math.max(0, Math.round(calcState.downRub || 0)));
      calcState.downPct = priceRub > 0 ? Math.round((downRub / priceRub) * 100) : 0;
    } else {
      downRub = Math.round(priceRub * (calcState.downPct / 100));
    }

    var loanRub = Math.max(0, priceRub - downRub);
    var months = calcState.termYears * 12;

    var monthly = 0;
    if (months > 0 && loanRub > 0) {
      if (calcState.rate <= 0) {
        monthly = Math.round(loanRub / months);
      } else {
        var r = calcState.rate / 100 / 12;
        var factor = Math.pow(1 + r, months);
        monthly = Math.round(loanRub * ((r * factor) / (factor - 1)));
      }
    }

    calcState.downRub = downRub;
    calcState.loanRub = loanRub;
    calcState.monthlyRub = monthly;

    // Render values
    var elPrice = document.getElementById("calcPriceDisplay");
    var elDownPct = document.getElementById("calcDownPctDisplay");
    var elDownRub = document.getElementById("calcDownRubDisplay");
    var elTerm = document.getElementById("calcTermDisplay");
    var elMonthly = document.getElementById("calcMonthlyDisplay");
    var elNote = document.getElementById("calcProgramNote");
    var elStatDown = document.getElementById("calcStatDown");
    var elStatLoan = document.getElementById("calcStatLoan");
    var elStatRate = document.getElementById("calcStatRate");

    var elPriceManual = document.getElementById("calcPriceManual");
    var elDownManual = document.getElementById("calcDownRubManual");
    var elTermManual = document.getElementById("calcTermManual");

    if (elPrice) {
      elPrice.textContent = priceRub >= 1000000
        ? formatMln(calcState.priceMln) + " млн ₽"
        : formatRub(priceRub);
    }
    if (elDownPct) elDownPct.textContent = calcState.downPct === 0 ? "0% (Без ПВ)" : calcState.downPct + "%";
    if (elDownRub) elDownRub.textContent = downRub === 0 ? "" : "(" + formatRub(downRub) + ")";
    if (elTerm) elTerm.textContent = pluralYears(calcState.termYears);
    if (elMonthly) elMonthly.textContent = formatRub(monthly) + "/мес";

    if (elPriceManual && document.activeElement !== elPriceManual) {
      elPriceManual.value = formatNumberSpaces(priceRub);
    }
    if (elDownManual && document.activeElement !== elDownManual) {
      elDownManual.value = formatNumberSpaces(downRub);
    }
    if (elTermManual && document.activeElement !== elTermManual) {
      elTermManual.value = String(calcState.termYears);
    }
    if (elNote) {
      elNote.textContent =
        calcState.rate === 0
          ? "Программа: Рассрочка 0% • без переплаты по процентам"
          : "Программа: " + calcState.programName + " • ориентировочный расчёт";
    }
    if (elStatDown) elStatDown.textContent = formatRub(downRub);
    if (elStatLoan) elStatLoan.textContent = formatRub(loanRub);
    if (elStatRate) elStatRate.textContent = calcState.rate + "%";

    // Update direct Telegram link with current calculation
    var directLink = document.getElementById("btnCalcDirectTg");
    if (directLink) {
      var calcMsg =
        "Здравствуйте, " + cfg.agentName + "! Сделал(а) расчёт на вашей визитке:\n" +
        "• Программа: " + calcState.programName + "\n" +
        "• Стоимость: " + formatMln(calcState.priceMln) + " млн ₽\n" +
        "• Первый взнос: " + calcState.downPct + "% (" + formatRub(downRub) + ")\n" +
        "• Срок: " + pluralYears(calcState.termYears) + "\n" +
        "• Платёж: ~" + formatRub(monthly) + "/мес\n" +
        "Подскажите, какие ЖК (" + (cfg.regionShort || cfg.cityName || "в России") + ") подойдут под эти параметры?";
      directLink.setAttribute("href", buildTelegramUrl(calcMsg));
    }
  }

  var PRESET_RATE_OPTIONS = {
    family: {
      label: "Ставка по семейной ипотеке:",
      baseName: "Семейная",
      rates: [2, 5.5, 6, 7.5, 8, 10, 12]
    },
    standard: {
      label: "Ставка по стандартной ипотеке:",
      baseName: "Стандартная",
      rates: [13, 15, 19]
    }
  };

  function renderPresetRates(presetKey, activeRate, activeBtn) {
    var panel = document.getElementById("calcRatesPanel");
    var labelEl = document.getElementById("calcRatesLabel");
    var gridEl = document.getElementById("calcRatesGrid");
    if (!panel || !labelEl || !gridEl) return;

    var opt = PRESET_RATE_OPTIONS[presetKey];
    if (!opt) {
      panel.classList.add("hidden");
      return;
    }

    panel.classList.remove("hidden");
    labelEl.textContent = opt.label;
    gridEl.innerHTML = "";

    opt.rates.forEach(function (rateVal) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "rate-chip" + (Number(rateVal) === Number(activeRate) ? " is-active" : "");
      chip.setAttribute("data-rate", String(rateVal));
      chip.textContent = rateVal + "%";

      chip.addEventListener("click", function () {
        haptic("light");
        gridEl.querySelectorAll(".rate-chip").forEach(function (c) {
          c.classList.remove("is-active");
        });
        chip.classList.add("is-active");

        calcState.rate = rateVal;
        calcState.programName = opt.baseName + " " + rateVal + "%";

        if (activeBtn) {
          activeBtn.setAttribute("data-rate", String(rateVal));
          activeBtn.setAttribute("data-name", calcState.programName);
          var badge = activeBtn.querySelector(".preset-btn__rate");
          if (badge) badge.textContent = rateVal + "%";
        }

        recalcMortgage();
      });

      gridEl.appendChild(chip);
    });
  }

  function initCalculator() {
    var priceInput = document.getElementById("calcPrice");
    var downInput = document.getElementById("calcDownPct");
    var termInput = document.getElementById("calcTerm");
    var presetBtns = document.querySelectorAll(".preset-btn");

    presetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        haptic("light");
        presetBtns.forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");

        calcState.preset = btn.getAttribute("data-preset") || "family";
        calcState.rate = parseFloat(btn.getAttribute("data-rate")) || 0;
        calcState.programName = btn.getAttribute("data-name") || "Ипотека";

        var defaultTerm = parseInt(btn.getAttribute("data-default-term"), 10);
        if (defaultTerm && termInput) {
          calcState.termYears = defaultTerm;
          termInput.value = String(defaultTerm);
          updateRangeFill(termInput);
        }

        renderPresetRates(calcState.preset, calcState.rate, btn);
        recalcMortgage();
      });
    });

    var initialActiveBtn = document.querySelector(".preset-btn.is-active");
    if (initialActiveBtn) {
      renderPresetRates(calcState.preset, calcState.rate, initialActiveBtn);
    }

    var priceManual = document.getElementById("calcPriceManual");
    var downManual = document.getElementById("calcDownRubManual");
    var termManual = document.getElementById("calcTermManual");

    if (priceInput) {
      updateRangeFill(priceInput);
      priceInput.addEventListener("input", function () {
        calcState.priceMln = parseFloat(priceInput.value);
        calcState.priceRub = Math.round(calcState.priceMln * 1000000);
        updateRangeFill(priceInput);
        recalcMortgage();
      });
    }

    if (priceManual) {
      priceManual.addEventListener("input", function () {
        var rub = parseDigitsOnly(priceManual.value);
        if (rub > 500000000) rub = 500000000;
        calcState.priceRub = rub;
        calcState.priceMln = rub / 1000000;
        if (priceInput) {
          var clampedMln = Math.max(parseFloat(priceInput.min) || 4, Math.min(parseFloat(priceInput.max) || 30, calcState.priceMln));
          priceInput.value = String(clampedMln);
          updateRangeFill(priceInput);
        }
        recalcMortgage();
      });
      priceManual.addEventListener("blur", function () {
        if (!calcState.priceRub || calcState.priceRub < 500000) {
          calcState.priceRub = 500000;
          calcState.priceMln = 0.5;
        }
        priceManual.value = formatNumberSpaces(calcState.priceRub);
        recalcMortgage();
      });
    }

    var downChips = document.querySelectorAll(".down-chip");
    function syncDownChips(pct) {
      downChips.forEach(function (chip) {
        var val = parseInt(chip.getAttribute("data-down"), 10);
        chip.classList.toggle("is-active", val === pct);
      });
    }

    downChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        haptic("light");
        var pct = parseInt(chip.getAttribute("data-down"), 10);
        if (isNaN(pct)) return;
        calcState.downMode = "pct";
        calcState.downPct = pct;
        if (downInput) {
          downInput.value = String(pct);
          updateRangeFill(downInput);
        }
        syncDownChips(pct);
        recalcMortgage();
      });
    });

    if (downInput) {
      updateRangeFill(downInput);
      syncDownChips(calcState.downPct);
      downInput.addEventListener("input", function () {
        calcState.downMode = "pct";
        calcState.downPct = parseInt(downInput.value, 10);
        updateRangeFill(downInput);
        syncDownChips(calcState.downPct);
        recalcMortgage();
      });
    }

    if (downManual) {
      downManual.addEventListener("input", function () {
        var rub = parseDigitsOnly(downManual.value);
        if (rub > calcState.priceRub) rub = calcState.priceRub;
        calcState.downMode = "rub";
        calcState.downRub = rub;
        var pct = calcState.priceRub > 0 ? Math.round((rub / calcState.priceRub) * 100) : 0;
        calcState.downPct = pct;
        if (downInput) {
          var clampedPct = Math.max(0, Math.min(parseInt(downInput.max, 10) || 70, pct));
          downInput.value = String(clampedPct);
          updateRangeFill(downInput);
        }
        syncDownChips(pct);
        recalcMortgage();
      });
      downManual.addEventListener("blur", function () {
        downManual.value = formatNumberSpaces(calcState.downRub);
        recalcMortgage();
      });
    }

    if (termInput) {
      updateRangeFill(termInput);
      termInput.addEventListener("input", function () {
        calcState.termYears = parseInt(termInput.value, 10);
        updateRangeFill(termInput);
        recalcMortgage();
      });
    }

    if (termManual) {
      termManual.addEventListener("input", function () {
        var yrs = parseDigitsOnly(termManual.value);
        if (yrs > 30) yrs = 30;
        if (yrs >= 1) {
          calcState.termYears = yrs;
          if (termInput) {
            termInput.value = String(yrs);
            updateRangeFill(termInput);
          }
          recalcMortgage();
        }
      });
      termManual.addEventListener("blur", function () {
        var yrs = parseDigitsOnly(termManual.value);
        if (yrs < 1) yrs = 1;
        if (yrs > 30) yrs = 30;
        calcState.termYears = yrs;
        termManual.value = String(yrs);
        if (termInput) {
          termInput.value = String(yrs);
          updateRangeFill(termInput);
        }
        recalcMortgage();
      });
    }

    var sendCalcBtn = document.getElementById("btnSendCalcToMarina");
    if (sendCalcBtn) {
      sendCalcBtn.addEventListener("click", function () {
        haptic("medium");
        applyCalculatorToQuiz();
      });
    }

    recalcMortgage();
  }

  // --------------------------------------------------------------------------
  // 5. 5-STEP LEAD QUIZ & CRM AUTO-PARSER FORMAT
  // --------------------------------------------------------------------------

  var TOTAL_STEPS = 5;
  var quizState = {
    step: 1,
    goal: "",
    rooms: "",
    budget: "",
    downPayment: "",
    deadline: "",
    finishing: "",
    contextNote: "",
    lastLeadText: ""
  };

  function setQuizContextBanner(text) {
    var banner = document.getElementById("quizContextBanner");
    var label = document.getElementById("quizContextText");
    if (!banner || !label) return;
    if (text) {
      label.textContent = text;
      banner.classList.remove("hidden");
    } else {
      label.textContent = "";
      banner.classList.add("hidden");
    }
  }

  function syncQuizSelectionsUI() {
    var fields = ["goal", "rooms", "budget", "downPayment", "deadline", "finishing"];
    fields.forEach(function (field) {
      var buttons = document.querySelectorAll('[data-field="' + field + '"]');
      buttons.forEach(function (btn) {
        var val = btn.getAttribute("data-value");
        btn.classList.toggle("is-selected", val === quizState[field]);
      });
    });
  }

  function goToQuizStep(stepNum) {
    var clamped = Math.max(1, Math.min(TOTAL_STEPS, stepNum));
    quizState.step = clamped;

    var steps = document.querySelectorAll(".quiz-step");
    steps.forEach(function (el) {
      var s = parseInt(el.getAttribute("data-step"), 10);
      el.classList.toggle("is-active", s === clamped);
    });

    var pct = Math.round((clamped / TOTAL_STEPS) * 100);
    var labelEl = document.getElementById("quizStepLabel");
    var pctEl = document.getElementById("quizStepPercent");
    var fillEl = document.getElementById("quizProgressFill");
    if (labelEl) labelEl.textContent = "Шаг " + clamped + " из " + TOTAL_STEPS;
    if (pctEl) pctEl.textContent = pct + "%";
    if (fillEl) fillEl.style.width = pct + "%";

    var backBtn = document.getElementById("btnQuizBack");
    var nextBtn = document.getElementById("btnQuizNext");
    var submitBtn = document.getElementById("btnQuizSubmit");

    if (backBtn) backBtn.classList.toggle("hidden", clamped === 1);
    if (nextBtn) nextBtn.classList.toggle("hidden", clamped === TOTAL_STEPS);
    if (submitBtn) submitBtn.classList.toggle("hidden", clamped !== TOTAL_STEPS);

    hideQuizError();
  }

  function showQuizError(msg) {
    var el = document.getElementById("quizError");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function hideQuizError() {
    var el = document.getElementById("quizError");
    if (!el) return;
    el.textContent = "";
    el.classList.add("hidden");
  }

  function openQuizForm() {
    var body = document.getElementById("quizBody");
    var success = document.getElementById("quizSuccess");
    if (body) body.classList.remove("hidden");
    if (success) success.classList.add("hidden");
  }

  function applyCalculatorToQuiz() {
    openQuizForm();
    var budgetStr = formatMln(calcState.priceMln);
    quizState.budget = budgetStr;
    quizState.downPayment = calcState.downPct + "% (" + formatRub(calcState.downRub) + ")";
    quizState.contextNote =
      "расчёт " +
      calcState.programName +
      " на " +
      pluralYears(calcState.termYears) +
      " (~" +
      formatRub(calcState.monthlyRub) +
      "/мес)";

    var customBudgetInput = document.getElementById("quizCustomBudget");
    if (customBudgetInput) customBudgetInput.value = budgetStr;

    syncQuizSelectionsUI();
    setQuizContextBanner(
      "Расчёт прикреплён: " +
        budgetStr +
        " млн ₽ • ПВ " +
        calcState.downPct +
        "% • " +
        calcState.programName +
        " (~" +
        formatRub(calcState.monthlyRub) +
        "/мес)"
    );

    // Jump straight to Step 5 for 1-step contact completion (user can still press "Назад")
    goToQuizStep(5);
    scrollToEl("#quiz");
    showToast("Расчёт перенесён в заявку — оставьте контакт");
  }

  function applyShowcaseToQuiz(card) {
    openQuizForm();
    var budgetRange = card.getAttribute("data-budget") || "";
    var rooms = card.getAttribute("data-rooms") || "";
    var goal = card.getAttribute("data-goal") || "";
    var label = card.getAttribute("data-label") || "";

    quizState.budget = budgetRange;
    if (rooms) quizState.rooms = rooms;
    if (goal) quizState.goal = goal;
    quizState.contextNote = label ? "ориентир: " + label : "";

    var customBudgetInput = document.getElementById("quizCustomBudget");
    if (customBudgetInput) customBudgetInput.value = "";

    syncQuizSelectionsUI();
    setQuizContextBanner(
      "Выбран пример: " + label + " (бюджет " + budgetRange + " млн ₽). Уточните первый взнос и контакты."
    );

    // Jump to Step 3 so user sees their pre-selected budget and can choose down payment
    goToQuizStep(3);
    scrollToEl("#quiz");
    showToast("Бюджет и комнатность подставлены в квиз");
  }

  function cleanBudgetValue(raw) {
    var str = String(raw || "")
      .replace(/млн/gi, "")
      .replace(/₽|руб\.?/gi, "")
      .trim();
    return str || "Уточнить";
  }

  /**
   * CRITICAL: Exact 6-line format compatible with Marina's Android CRM auto-parser:
   * 📋 Новая заявка с визитки Натальи
   * Клиент: <Имя>
   * Город: <Город>
   * Телефон: <Телефон>
   * Бюджет: <Бюджет> млн ₽
   * Запрос: <Цель>, <Комнаты>, ПВ <ПВ>, <Срок/Отделка>
   */
  function buildCrmLeadText(name, city, contact) {
    var budgetClean = cleanBudgetValue(quizState.budget);
    var goalText = quizState.goal || "Подбор новостройки";
    var roomsText = quizState.rooms || "комнатность уточнить";
    var pvText = quizState.downPayment || "уточнить";

    var stageParts = [];
    if (quizState.deadline) stageParts.push(quizState.deadline);
    if (quizState.finishing) stageParts.push(quizState.finishing);
    var stageText = stageParts.length > 0 ? stageParts.join(" / ") : "срок и отделка по согласованию";

    var requestParts = [goalText, roomsText, "ПВ " + pvText, stageText];
    if (quizState.contextNote) {
      requestParts.push(quizState.contextNote);
    }

    return [
      "📋 Новая заявка с визитки Натальи",
      "Клиент: " + name,
      "Город: " + (city || "Не указан"),
      "Телефон: " + contact,
      "Бюджет: " + budgetClean + " млн ₽",
      "Запрос: " + requestParts.join(", ")
    ].join("\n");
  }

  function showSuccessState(leadText, sentViaBot, botFailed) {
    quizState.lastLeadText = leadText;

    var quizBody = document.getElementById("quizBody");
    var quizSuccess = document.getElementById("quizSuccess");
    var titleEl = document.getElementById("successTitle");
    var subEl = document.getElementById("successSubtitle");
    var previewEl = document.getElementById("leadPreviewText");
    var btnTg = document.getElementById("btnSuccessTg");
    var btnWa = document.getElementById("btnSuccessWa");

    if (quizBody) quizBody.classList.add("hidden");
    if (quizSuccess) quizSuccess.classList.remove("hidden");
    if (previewEl) previewEl.textContent = leadText;

    var tgUrl = buildTelegramUrl(leadText);
    var waUrl = buildWhatsAppUrl(leadText);
    if (btnTg) btnTg.setAttribute("href", tgUrl);
    if (btnWa) btnWa.setAttribute("href", waUrl);

    if (sentViaBot) {
      if (titleEl) titleEl.textContent = "Заявка отправлена Наталье!";
      if (subEl) {
        subEl.textContent =
          cfg.agentName +
          " уже получила вашу заявку и свяжется с вами в ближайшее время. Также можно сразу написать ей в мессенджер:";
      }
    } else if (botFailed) {
      if (titleEl) titleEl.textContent = "Заявка сформирована — отправьте в 1 клик";
      if (subEl) {
        subEl.textContent =
          "Нажмите Telegram или WhatsApp ниже — готовое сообщение уже заполнено, осталось нажать «Отправить».";
      }
    } else {
      if (titleEl) titleEl.textContent = "Заявка готова к отправке!";
      if (subEl) {
        subEl.textContent =
          "Если Telegram не открылся автоматически, нажмите удобный мессенджер ниже — текст заявки уже подставлен.";
      }
    }

    scrollToEl("#quiz");
  }

  function sendViaProxy(leadText) {
    return fetch(cfg.leadProxyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: leadText })
    }).then(function (res) {
      if (!res.ok) throw new Error("Proxy error: " + res.status);
      return res.json();
    });
  }

  function sendViaTelegramBot(leadText) {
    var url = "https://api.telegram.org/bot" + encodeURIComponent(cfg.telegramBotToken) + "/sendMessage";
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: cfg.telegramChatId,
        text: leadText
      })
    }).then(function (res) {
      if (!res.ok) throw new Error("Telegram API error: " + res.status);
      return res.json();
    });
  }

  function sendToCrmQueue(leadText) {
    if (!cfg.crmSyncTopic) return Promise.resolve();
    return fetch("https://ntfy.sh/" + encodeURIComponent(cfg.crmSyncTopic), {
      method: "POST",
      body: leadText
    }).catch(function () {
      // Non-blocking background sync to Android CRM
    });
  }

  function handleQuizSubmit(event) {
    event.preventDefault();
    hideQuizError();

    var inputName = document.getElementById("inputName");
    var inputCity = document.getElementById("inputCity");
    var inputContact = document.getElementById("inputContact");

    var name = inputName ? inputName.value.trim() : "";
    var city = inputCity ? inputCity.value.trim() : "";
    var contact = inputContact ? inputContact.value.trim() : "";

    if (!name) {
      showQuizError("Пожалуйста, укажите ваше имя.");
      if (inputName) inputName.focus();
      return;
    }

    if (!contact || contact.length < 4) {
      showQuizError("Пожалуйста, укажите телефон или ник в Telegram, чтобы " + cfg.agentName + " могла прислать подборку.");
      if (inputContact) inputContact.focus();
      return;
    }

    haptic("medium");
    var leadText = buildCrmLeadText(name, city, contact);

    // Mode 0 (Recommended): Secure Cloudflare Worker proxy (handles both Telegram & ntfy.sh without exposing tokens)
    if (cfg.leadProxyUrl) {
      var proxyBtn = document.getElementById("btnQuizSubmit");
      var proxyLabel = document.getElementById("quizSubmitLabel");
      if (proxyBtn) proxyBtn.disabled = true;
      if (proxyLabel) proxyLabel.textContent = "Отправляем...";

      sendViaProxy(leadText)
        .then(function () {
          showSuccessState(leadText, true, false);
          showToast("Заявка успешно отправлена!");
        })
        .catch(function () {
          showSuccessState(leadText, false, true);
          openExternalUrl(buildTelegramUrl(leadText), true);
        })
        .finally(function () {
          if (proxyBtn) proxyBtn.disabled = false;
          if (proxyLabel) proxyLabel.textContent = "Получить подборку";
        });
      return;
    }

    // Legacy fallback: direct browser-to-ntfy / Telegram API
    sendToCrmQueue(leadText);

    // Mode A: Telegram Bot API configured in config.js
    if (cfg.telegramBotToken && cfg.telegramChatId) {
      var submitBtn = document.getElementById("btnQuizSubmit");
      var submitLabel = document.getElementById("quizSubmitLabel");
      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = "Отправляем...";

      sendViaTelegramBot(leadText)
        .then(function () {
          showSuccessState(leadText, true, false);
          showToast("Заявка успешно отправлена!");
        })
        .catch(function () {
          showSuccessState(leadText, false, true);
          openExternalUrl(buildTelegramUrl(leadText), true);
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
          if (submitLabel) submitLabel.textContent = "Получить подборку";
        });
      return;
    }

    // Mode B: Zero-backend instant messenger handoff
    showSuccessState(leadText, false, false);
    openExternalUrl(buildTelegramUrl(leadText), true);
  }

  function initQuiz() {
    // Auto-advance single-choice buttons on Steps 1 & 2, select on Steps 3 & 4
    var fieldBtns = document.querySelectorAll("[data-field]");
    fieldBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        haptic("light");
        var field = btn.getAttribute("data-field");
        var value = btn.getAttribute("data-value");
        quizState[field] = value;

        if (field === "budget") {
          var customBudgetInput = document.getElementById("quizCustomBudget");
          if (customBudgetInput) customBudgetInput.value = "";
        }

        syncQuizSelectionsUI();

        // Smooth auto-advance on Steps 1 and 2
        if (field === "goal" && quizState.step === 1) {
          setTimeout(function () { goToQuizStep(2); }, 180);
        } else if (field === "rooms" && quizState.step === 2) {
          setTimeout(function () { goToQuizStep(3); }, 180);
        }
      });
    });

    // Custom exact budget input in Step 3
    var customBudgetInput = document.getElementById("quizCustomBudget");
    if (customBudgetInput) {
      customBudgetInput.addEventListener("input", function () {
        var val = customBudgetInput.value.trim();
        if (val) {
          quizState.budget = val;
          syncQuizSelectionsUI();
        }
      });
    }

    // Quick city pills in Step 5
    var cityPills = document.querySelectorAll("[data-city]");
    var cityInput = document.getElementById("inputCity");
    cityPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        haptic("light");
        var cityVal = pill.getAttribute("data-city") || "";
        if (cityInput) cityInput.value = cityVal;
        cityPills.forEach(function (p) {
          p.classList.toggle("is-selected", p === pill);
        });
      });
    });

    if (cityInput) {
      cityInput.addEventListener("input", function () {
        var typed = cityInput.value.trim().toLowerCase();
        cityPills.forEach(function (p) {
          var pVal = (p.getAttribute("data-city") || "").toLowerCase();
          p.classList.toggle("is-selected", typed === pVal);
        });
      });
    }

    // Navigation buttons
    var backBtn = document.getElementById("btnQuizBack");
    var nextBtn = document.getElementById("btnQuizNext");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        haptic("light");
        goToQuizStep(quizState.step - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        haptic("light");
        goToQuizStep(quizState.step + 1);
      });
    }

    // Clear pre-filled context banner
    var clearContextBtn = document.getElementById("btnClearContext");
    if (clearContextBtn) {
      clearContextBtn.addEventListener("click", function () {
        quizState.contextNote = "";
        setQuizContextBanner("");
      });
    }

    // Form submit
    var form = document.getElementById("leadQuizForm");
    if (form) {
      form.addEventListener("submit", handleQuizSubmit);
    }

    // Success buttons: Copy, MAX, Reset
    var copyBtn = document.getElementById("btnCopyLead");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        haptic("light");
        copyTextToClipboard(quizState.lastLeadText).then(function (ok) {
          showToast(ok ? "Текст заявки скопирован ✓" : "Не удалось скопировать — выделите текст выше");
        });
      });
    }

    var maxSuccessBtn = document.getElementById("btnSuccessMax");
    if (maxSuccessBtn) {
      maxSuccessBtn.addEventListener("click", function () {
        haptic("light");
        copyTextToClipboard(quizState.lastLeadText).then(function () {
          showToast("Текст скопирован — вставьте его в чат MAX");
          setTimeout(function () {
            openExternalUrl(cfg.maxLink || "https://max.ru/", false);
          }, 250);
        });
      });
    }

    var resetBtn = document.getElementById("btnQuizReset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        haptic("light");
        openQuizForm();
        goToQuizStep(1);
      });
    }

    goToQuizStep(1);
  }

  // --------------------------------------------------------------------------
  // 6. HERO CTA & SHOWCASE BINDINGS
  // --------------------------------------------------------------------------

  function bindShowcaseCards() {
    var showcaseCards = document.querySelectorAll("[data-showcase]");
    showcaseCards.forEach(function (card) {
      if (card.getAttribute("data-bound") === "1") return;
      card.setAttribute("data-bound", "1");
      card.addEventListener("click", function () {
        haptic("light");
        applyShowcaseToQuiz(card);
      });
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderShowcaseItems(items, updatedAt, sourceName) {
    var grid = document.getElementById("showcaseGrid");
    if (!grid || !Array.isArray(items) || items.length === 0) return;

    grid.innerHTML = items
      .slice(0, 3)
      .map(function (item) {
        return (
          '<button type="button" class="showcase-card" data-showcase' +
          ' data-budget="' + escapeHtml(item.budgetRange || "6–8") + '"' +
          ' data-budget-exact="' + escapeHtml(item.budgetExact || "7.5") + '"' +
          ' data-rooms="' + escapeHtml(item.rooms || "1к") + '"' +
          ' data-goal="' + escapeHtml(item.goal || "Для себя") + '"' +
          ' data-label="' + escapeHtml(item.label || item.title) + '">' +
          '<div class="showcase-card__top">' +
          '<span class="showcase-badge">' + escapeHtml(item.badge) + "</span>" +
          '<span class="showcase-tag">' + escapeHtml(item.tag) + "</span>" +
          "</div>" +
          '<h3 class="showcase-card__title">' + escapeHtml(item.title) + "</h3>" +
          '<p class="showcase-card__meta">' + escapeHtml(item.meta) + "</p>" +
          '<div class="showcase-card__footer">' +
          '<div class="showcase-price">' +
          '<span class="showcase-price__main">' + escapeHtml(item.monthlyText) + "</span>" +
          '<span class="showcase-price__sub">' + escapeHtml(item.budgetSubText) + "</span>" +
          "</div>" +
          '<span class="showcase-action">Подобрать →</span>' +
          "</div>" +
          "</button>"
        );
      })
      .join("");

    bindShowcaseCards();

    var noteEl = document.getElementById("showcaseUpdatedNote");
    if (noteEl && updatedAt) {
      var parts = String(updatedAt).split("-");
      var ruDate = parts.length === 3 ? parts[2] + "." + parts[1] + "." + parts[0] : updatedAt;
      noteEl.textContent =
        "Актуально на " + ruDate + " • " + (sourceName || "реестр Наш.Дом.РФ") + " (обновляется раз в 2 дня)";
    }
  }

  function loadLiveShowcase() {
    if (!cfg.leadProxyUrl || !cfg.leadProxyUrl.trim()) return;
    var regions = String(cfg.showcaseRegions || "36").trim();
    var slot = Math.floor(Date.now() / (2 * 24 * 60 * 60 * 1000));
    var cacheKey = "na_showcase_v1_" + regions + "_" + slot;

    try {
      var cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        var cached = JSON.parse(cachedRaw);
        if (cached && cached.ok && Array.isArray(cached.items) && cached.items.length >= 3) {
          renderShowcaseItems(cached.items, cached.updatedAt, cached.source);
          return;
        }
      }
    } catch (e) {
      // Ignore storage errors
    }

    var isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    var base = isLocal ? "" : cfg.leadProxyUrl.trim().replace(/\/+$/, "");
    var endpoint = base + "/showcase?regions=" + encodeURIComponent(regions);

    fetch(endpoint, { method: "GET" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok && Array.isArray(data.items) && data.items.length >= 3) {
          renderShowcaseItems(data.items, data.updatedAt, data.source);
          try {
            localStorage.setItem(cacheKey, JSON.stringify(data));
          } catch (e) {
            // Ignore quota errors
          }
        }
      })
      .catch(function () {
        // Silently keep built-in showcase cards as fallback
      });
  }

  function initHeroAndShowcase() {
    var heroQuizBtn = document.getElementById("btnHeroQuiz");
    if (heroQuizBtn) {
      heroQuizBtn.addEventListener("click", function () {
        haptic("light");
        openQuizForm();
        scrollToEl("#quiz");
      });
    }

    bindShowcaseCards();
    loadLiveShowcase();
  }

  // --------------------------------------------------------------------------
  // BOOTSTRAP
  // --------------------------------------------------------------------------

  document.addEventListener("DOMContentLoaded", function () {
    initTelegramWebApp();
    hydrateConfigBindings();
    initCalculator();
    initQuiz();
    initHeroAndShowcase();
  });
})();
