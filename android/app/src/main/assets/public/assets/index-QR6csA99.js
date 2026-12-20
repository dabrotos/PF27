const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/YandexCityMap-BLCNbrWN.js","assets/rolldown-runtime-nwr4M8im.js","assets/vendor-map-Cie7P8Ey.js","assets/vendor-map-DvTUgzRd.css","assets/vendor-ui-w955mjLP.js","assets/vendor-react-DtrXlKma.js","assets/vendor-charts-DAthJ3pN.js","assets/navigation-BBbUozqM.js","assets/AnalyticsView-CwP2398G.js","assets/table-DIeM6rNz.js","assets/CabinetView-DLV4tQD-.js","assets/EventDetailView-DXwQIEs-.js","assets/ApplicationModal-COvV4r8V.js","assets/formScenarios-Dc6_oXK-.js","assets/InviteLandingView-Dde6Jvng.js","assets/JudgingView-Dy9cCmYQ.js","assets/OrganizerStudioView-DIxusMrr.js","assets/exportUtils-DSwy_Kcx.js","assets/OwnerAdminView-BTC0z1Az.js","assets/SetupWizardView-CRFEmKKm.js","assets/StandingsView-DWdGv-G9.js"])))=>i.map(i=>d[i]);
import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { n as require_client, t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
import { A as Search, At as Check, Ct as Clock, E as ShieldAlert, G as MailCheck, H as Map$1, Lt as ArrowUpRight, Nt as Calendar, Rt as ArrowLeft, S as Smartphone, St as CloudFog, T as ShieldCheck, U as MapPin, X as List, Y as LoaderCircle, _ as TriangleAlert, _t as Copy, a as DialogOverlay$1, at as Globe, b as Sun, bt as CloudSnow, c as X, d as Users, et as KeyRound, f as User, g as Trophy, i as DialogDescription$1, jt as ChartColumn, kt as ChevronLeft, l as Wind, mt as Download, n as DialogClose, o as DialogPortal$1, r as DialogContent$1, s as DialogTitle$1, st as Gavel, t as Dialog$1, u as WifiOff, vt as Compass, wt as ClipboardList, xt as CloudRain, yt as Cloud, z as Moon } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// \0vite/preload-helper.js
var import_client = require_client();
var scriptRel = "modulepreload";
var assetsURL = function(dep) {
	return "/" + dep;
};
var seen = {};
var failedCssLinks = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		delete seen[href];
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				const preloadedHrefSet = isCss ? preloadedHrefs.styles : preloadedHrefs.all;
				const failedCssLink = isCss ? failedCssLinks[dep.href] : void 0;
				if (!failedCssLink && preloadedHrefSet.has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				if (failedCssLink) delete failedCssLinks[dep.href];
				if (failedCssLink?.isConnected) failedCssLink.replaceWith(link);
				else document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") {
							failedCssLinks[dep.href] = link;
							rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						} else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// ../../@vite-plugin-pwa/virtual:pwa-register
var autoUpdateMode = "true";
var selfDestroying = "false";
var auto = autoUpdateMode === "true";
var autoDestroy = selfDestroying === "true";
function registerSW(options = {}) {
	const { immediate = false, onNeedReload, onNeedRefresh, onOfflineReady, onRegistered, onRegisteredSW, onRegisterError } = options;
	let wb;
	let registerPromise;
	let sendSkipWaitingMessage;
	const updateServiceWorker = async (_reloadPage = true) => {
		await registerPromise;
		if (!auto) sendSkipWaitingMessage?.();
	};
	async function register() {
		if ("serviceWorker" in navigator) {
			wb = await __vitePreload(async () => {
				const { Workbox } = await import("./workbox-window.prod.es5-CzJxx9q2.js");
				return { Workbox };
			}, []).then(({ Workbox }) => {
				return new Workbox("/sw.js", {
					scope: "/",
					type: "classic"
				});
			}).catch((e) => {
				onRegisterError?.(e);
			});
			if (!wb) return;
			sendSkipWaitingMessage = () => {
				wb?.messageSkipWaiting();
			};
			if (!autoDestroy) {
				if (auto) {
					wb.addEventListener("activated", (event) => {
						if (event.isUpdate || event.isExternal) {
							if (onNeedReload) onNeedReload();
							else window.location.reload();
						}
					});
					wb.addEventListener("installed", (event) => {
						if (!event.isUpdate) onOfflineReady?.();
					});
				} else {
					let onNeedRefreshCalled = false;
					const showSkipWaitingPrompt = () => {
						onNeedRefreshCalled = true;
						wb?.addEventListener("controlling", (event) => {
							if (event.isUpdate) {
								if (onNeedReload) onNeedReload();
								else window.location.reload();
							}
						});
						onNeedRefresh?.();
					};
					wb.addEventListener("installed", (event) => {
						if (typeof event.isUpdate === "undefined") {
							if (typeof event.isExternal !== "undefined") {
								if (event.isExternal) showSkipWaitingPrompt();
								else !onNeedRefreshCalled && onOfflineReady?.();
							} else !onNeedRefreshCalled && onOfflineReady?.();
						} else if (!event.isUpdate) onOfflineReady?.();
					});
					wb.addEventListener("waiting", showSkipWaitingPrompt);
				}
			}
			wb.register({ immediate }).then((r) => {
				if (onRegisteredSW) onRegisteredSW("/sw.js", r);
				else onRegistered?.(r);
			}).catch((e) => {
				onRegisterError?.(e);
			});
		}
	}
	registerPromise = register();
	return updateServiceWorker;
}
// src/lib/api.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var authToken = null;
function setAuthToken(token) {
	authToken = token;
}
function createIdempotencyKey(prefix = "pf") {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `${prefix}-${crypto.randomUUID()}`;
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
var ApiError = class extends Error {
	constructor(status, code, message, details, data) {
		super(message);
		this.status = status;
		this.code = code;
		this.details = details;
		this.data = data;
	}
};
function mapHttpErrorMessage(status) {
	let lang = "ru";
	try {
		if (typeof window !== "undefined" && window.localStorage.getItem("pf_lang") === "en") lang = "en";
	} catch {}
	if (lang === "en") {
		if (status === 401) return "Session expired or authorization is required (HTTP 401).";
		if (status === 403) return "Request was blocked by access control or security filter (HTTP 403).";
		if (status === 404) return "Requested API endpoint was not found (HTTP 404).";
		if (status === 413) return "Request payload is too large (HTTP 413).";
		if (status >= 500) return `Server is temporarily unavailable (HTTP ${status}). Please try again later.`;
		return `Request failed (HTTP ${status}).`;
	}
	if (status === 401) return "Сессия истекла или требуется авторизация (HTTP 401).";
	if (status === 403) return "Запрос отклонён системой доступа или фильтром безопасности (HTTP 403).";
	if (status === 404) return "Запрошенный метод API не найден (HTTP 404).";
	if (status === 413) return "Превышен допустимый размер запроса (HTTP 413).";
	if (status >= 500) return `Сервер временно недоступен (HTTP ${status}). Повторите попытку чуть позже.`;
	return `Ошибка выполнения запроса (HTTP ${status}).`;
}
async function apiRequest(path, options = {}) {
	const { idempotencyKey, headers: customHeaders, ...fetchOptions } = options;
	const method = String(fetchOptions.method || "GET").toUpperCase();
	let requestBody = fetchOptions.body;
	if (requestBody === void 0 && (method === "POST" || method === "PUT" || method === "PATCH")) requestBody = "{}";
	const headers = {
		Accept: "application/json",
		"X-Requested-With": "XMLHttpRequest",
		...customHeaders || {}
	};
	if (requestBody !== void 0 && !headers["Content-Type"] && !headers["content-type"]) headers["Content-Type"] = "application/json";
	if (authToken) headers.Authorization = `Bearer ${authToken}`;
	if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
	const apiBase = String("").trim().replace(/\/+$/, "");
	const response = await fetch(`${apiBase}/api/v1${path}`, {
		...fetchOptions,
		method,
		...requestBody !== void 0 ? { body: requestBody } : {},
		credentials: "include",
		headers
	});
	const text = await response.text();
	const contentType = response.headers.get("content-type") || "";
	const looksLikeHtml = /text\/html|application\/xhtml\+xml/i.test(contentType) || /^\s*(?:<!doctype|<html|<head|<body)/i.test(text);
	let data = {};
	if (text && !looksLikeHtml) try {
		const parsed = JSON.parse(text);
		if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed;
		else data = { message: String(parsed) };
	} catch {
		const cleaned = text.replace(/\s+/g, " ").trim();
		data = { message: cleaned.length > 0 && cleaned.length <= 240 ? cleaned : mapHttpErrorMessage(response.status) };
	}
	if (!response.ok) {
		const code = looksLikeHtml ? `HTTP_${response.status}` : String(data.code || "API_ERROR");
		const message = looksLikeHtml ? mapHttpErrorMessage(response.status) : String(data.message || mapHttpErrorMessage(response.status));
		throw new ApiError(response.status, code, message, data.details, data);
	}
	return data;
}
// src/i18n/translations.ts
var FORMAT_LABELS_BY_LANG = {
	ru: {
		car_audio: "Автозвук и тюнинг",
		tuning_expo: "Выставка",
		city_quest: "Городской квест",
		quiz: "Квиз",
		sport: "Спорт / автоспорт"
	},
	en: {
		car_audio: "Car Audio & Tuning",
		tuning_expo: "Exhibition",
		city_quest: "City Quest",
		quiz: "Quiz",
		sport: "Motorsport / Sport"
	}
};
var METRIC_LABELS_BY_LANG = {
	ru: {
		db: "Децибелы (дБ)",
		points: "Баллы",
		time: "Время (сек)",
		vote: "Голосование (баллы)"
	},
	en: {
		db: "Decibels (dB)",
		points: "Points",
		time: "Time (sec)",
		vote: "Voting (points)"
	}
};
var APP_STATUS_LABELS_BY_LANG = {
	ru: {
		draft: "Черновик",
		submitted: "Подана",
		accepted: "Принята",
		rejected: "Отклонена"
	},
	en: {
		draft: "Draft",
		submitted: "Submitted",
		accepted: "Accepted",
		rejected: "Rejected"
	}
};
var ROLE_LABELS_BY_LANG = {
	ru: {
		participant: "Участник",
		captain: "Капитан команды",
		organizer: "Организатор",
		judge: "Судья / секретарь",
		event_admin: "Администратор мероприятия",
		observer: "Наблюдатель",
		owner: "Владелец портала"
	},
	en: {
		participant: "Participant",
		captain: "Team Captain",
		organizer: "Organizer",
		judge: "Judge / Secretary",
		event_admin: "Event Administrator",
		observer: "Observer",
		owner: "Portal Owner"
	}
};
var FIELD_TYPE_LABELS_BY_LANG = {
	ru: {
		text: "Текст",
		number: "Число",
		select: "Выбор из списка",
		multiselect: "Множественный выбор",
		date: "Дата",
		phone: "Телефон (с кодом страны)",
		license_plate: "Госномер авто",
		checkbox: "Флажок (да/нет)",
		radio: "Переключатель"
	},
	en: {
		text: "Text",
		number: "Number",
		select: "Dropdown Select",
		multiselect: "Multi-select",
		date: "Date",
		phone: "Phone (country code)",
		license_plate: "License Plate",
		checkbox: "Checkbox (Yes/No)",
		radio: "Radio Choice"
	}
};
var COUNTRY_NAMES_BY_ISO = {
	ru: {
		RU: "Россия",
		BY: "Беларусь",
		KZ: "Казахстан",
		RS: "Сербия"
	},
	en: {
		RU: "Russia",
		BY: "Belarus",
		KZ: "Kazakhstan",
		RS: "Serbia"
	}
};
var UI_TRANSLATIONS = {
	ru: {
		metaTitle: "PlaceFest — Портал автоматизации мероприятий, заявок и результатов",
		loadingApp: "Загрузка PlaceFest...",
		nav: {
			catalog: "Каталог",
			standings: "Таблицы",
			cabinet: "Кабинет",
			organizer: "Организация",
			judging: "Судейство",
			analytics: "Аналитика",
			admin: "Портал",
			eventsMobile: "События",
			searchPlaceholder: "Поиск событий...",
			searchAria: "Поиск по порталу",
			profile: "Профиль",
			profileAuthedAria: "Профиль — выполнен вход",
			darkTheme: "Тёмная тема",
			lightTheme: "Светлая тема",
			darkShort: "Тёмная",
			lightShort: "Светлая",
			switchToLight: "Включить светлую тему",
			switchToDark: "Включить тёмную тему",
			mobileNavAria: "Мобильная навигация",
			swipeBackHint: "Вернуться на предыдущую страницу"
		},
		footer: {
			legal: "Обработка ПДн и правила",
			owner: "Владелец портала",
			legalTitle: "Политика обработки персональных данных и условия портала",
			legalBody: "Внимание: в настоящий момент идёт тестирование портала — возможны обновления функций и сброс тестовых данных. Портал собирает только данные, необходимые для регистрации и участия в мероприятиях (ФИО, email, контактный телефон, госномер автомобиля при выборе соответствующих форматов). Оплата участия происходит вне портала. Удаление или выгрузка персональных данных выполняется по запросу к владельцу портала.",
			close: "Закрыть"
		},
		catalog: {
			eventsStat: "Событий",
			citiesStat: "Городов",
			appsStat: "Заявок",
			popularUpcoming: "Популярное грядущее",
			appsCount: "Заявок",
			applyBtn: "Подать заявку",
			standingsBtn: "Таблица итогов",
			loadingSpotlight: "Загрузка главного события...",
			weatherAtVenue: "Погода на площадке",
			weatherLoading: "Загрузка...",
			windUnit: "м/с",
			weatherClear: "Ясно",
			weatherCloudy: "Облачно",
			weatherFog: "Туман",
			weatherPrecip: "Осадки",
			weatherSnow: "Снег",
			weatherVariable: "Переменно",
			quickLinks: "Быстрые ссылки",
			allStandingsLink: "Сводные таблицы и итоги",
			showFeedLink: "Показать ленту событий",
			showMapLink: "Открыть карту городов",
			cabinetLink: "Личный кабинет и заявки",
			searchPlaceholder: "Поиск по названию, городу или формату...",
			countryFilterAria: "Фильтр по стране",
			allCountries: "Все страны",
			cityFilterAria: "Фильтр по городу",
			allCities: "Все города",
			citySearchPlaceholder: "Город (Россия, Беларусь, Казахстан, Сербия)...",
			feedTab: "Лента",
			mapTab: "Карта городов",
			allFormats: "Все форматы",
			formatAudio: "Автозвук",
			formatSport: "Автоспорт",
			formatQuest: "Квесты",
			formatExpo: "Выставки",
			formatQuiz: "Квизы",
			resetFilters: "Сбросить фильтры",
			loadError: "Не удалось загрузить каталог",
			emptyTitle: "По заданным фильтрам мероприятий не найдено",
			emptyDesc: "Попробуйте сбросить фильтр города или выбрать другой формат.",
			mapTitle: "География проведения мероприятий",
			mapSubtitle: "Яндекс Карты · нажмите на метку города для подробностей",
			mapPoints: "Городов",
			mapPlannedPrefix: "Запланировано соревнований:",
			mapScheme: "Схема",
			mapHybrid: "Спутник",
			mapFitAll: "Показать все",
			mapOpenEvent: "Открыть событие",
			mapBuildRoute: "Маршрут",
			deadlineUntil: "Заявок до",
			teamUpTo: "До",
			teamUnlimited: "Без лимита",
			openAndApply: "Открыть и подать",
			tableShort: "Таблица",
			nearestStageLabel: "Ближайший этап",
			stageCountPrefix: "Этапов:",
			registerNearestBtn: "На этап",
			detailsBtn: "Подробнее"
		},
		cityPicker: {
			placeholder: "Введите название города...",
			searching: "Поиск городов по адресному справочнику...",
			notFound: "Город не найден в России, Беларуси, Казахстане и Сербии",
			clear: "Сбросить город",
			allCitiesOption: "Все города",
			dbBadge: "В базе",
			geoBadge: "Адресный поиск",
			hint: "Поиск по городам России, Беларуси, Казахстана и Сербии"
		},
		detail: {
			backToCatalog: "Вернуться в каталог",
			loadError: "Не удалось загрузить мероприятие",
			notFound: "Мероприятие не найдено",
			windUnit: "м/с",
			teamsUpTo: "Команды до",
			teamsUnlimited: "Команды без ограничений",
			pplUnit: "чел.",
			datesLabel: "Даты проведения",
			regStartLabel: "Открытие регистрации",
			deadlineLabel: "Закрытие регистрации",
			teamLimitLabel: "Лимит команды",
			upTo: "До",
			unlimited: "Без ограничений",
			autoAcceptLabel: "Принятие заявок",
			autoAcceptYes: "Автоматическое",
			autoAcceptNo: "Модерация организатора",
			staffPartLabel: "Участие персонала",
			allowed: "Разрешено",
			forbidden: "Запрещено",
			organizerLabel: "Организатор",
			staffConflict: "У вас есть staff-роль в этом мероприятии ({roles}). Подача заявки заблокирована настройкой мероприятия.",
			applicationNum: "Заявка #",
			teamPrefix: "Команда:",
			applyCta: "Подать заявку на участие",
			standingsCta: "Таблицы и итоги",
			judgingCta: "Судейство",
			manageCta: "Управление",
			stagesTitle: "Этапы мероприятия",
			totalStages: "Всего",
			metricPrefix: "Метрика",
			judgesPrefix: "Судей",
			stagePublished: "Таблица опубликована",
			stageActive: "Идёт этап",
			stagePending: "Запланирован",
			stageCancelled: "Отменён",
			eventCancelledBanner: "Мероприятие отменено организатором",
			eventCancelReasonLabel: "Причина отмены:",
			allStagesCancelledHint: "Активные этапы отменены — подача новых заявок приостановлена.",
			nearestStageBadge: "Ближайший этап",
			nearestStageTitle: "Регистрация на ближайший этап",
			nearestStageApplyCta: "Зарегистрироваться на ближайший этап",
			noStagesRegHint: "Единое мероприятие — регистрация открыта на всё событие целиком.",
			regNotStartedBanner: "Регистрация ещё не открыта. Приём заявок начнётся с {date}.",
			regNotStartedNoDateBanner: "Регистрация ещё не открыта организатором.",
			regClosedBanner: "Регистрация завершена — приём заявок окончен.",
			eventCompletedBanner: "Мероприятие уже пройдено — регистрация завершена.",
			eventInProgressBanner: "Идёт мероприятие.",
			stageScheduleLabel: "Даты этапа",
			stageTimeLabel: "Время проведения",
			stageDeadlineLabel: "Заявки на этап до",
			stageVenueLabel: "Локация этапа",
			stageRegisteredLabel: "Этап",
			noStagesEmpty: "Мероприятие проводится без этапов.",
			teamsTitle: "Команды",
			noTeams: "Пока нет сформированных команд. Укажите название команды при подаче заявки.",
			captainLabel: "Капитан",
			venueLabel: "Место проведения",
			venueCityFallback: "Ориентир по городу",
			venueCoordsPrefix: "Точка на карте:",
			buildRouteBtn: "Построить маршрут",
			locatingRouteBtn: "Определяем геопозицию...",
			routeFromUserNote: "Маршрут от вашего местоположения в навигаторе устройства",
			routeCityCenterNote: "Откроется навигатор до места проведения (включите геолокацию в навигаторе)",
			routeOpenDeviceNav: "Открыть в навигаторе",
			routeOpenYandexNavi: "Яндекс Навигатор",
			routeOpenYandexMaps: "Яндекс Карты",
			routeOpenGoogleMaps: "Google Карты",
			routeOpenAppleMaps: "Apple Карты"
		},
		applicationModal: {
			subtitle: "Подача заявки на участие",
			inviteInfo: "Приглашение в команду",
			captain: "Капитан",
			guestHeader: "Данные для автоматического создания личного кабинета",
			alreadyHaveAccount: "Уже есть аккаунт? Войти",
			fullName: "Имя и фамилия *",
			fullNamePlaceholder: "Александр Смирнов",
			email: "Email *",
			passwordOptional: "Пароль для входа в ЛК (опционально)",
			passwordOptionalPlaceholder: "Если оставить пустым, пароль сформируется автоматически",
			countryCode: "Код страны",
			allowedFormats: "Допустимые форматы:",
			selectPlaceholder: "Выберите вариант...",
			checkboxConfirm: "Да, подтверждаю",
			teamOptional: "Команда (необязательно; лимит до {limit} чел.)",
			teamOptionalUnlimited: "Команда (необязательно; без ограничений по числу участников)",
			teamPlaceholder: "Название команды, например Apex Racing",
			teamExists: "Команда уже существует · Капитан:",
			roster: "Состав:",
			iAmCaptain: "Я капитан этой команды (смогу генерировать инвайт-ссылки и управлять составом)",
			pdnText: "Подтверждаю согласие на обработку персональных данных (ФИО, телефон, госномер) и ознакомлен с правилами мероприятия. Уведомлён(а), что в настоящий момент идёт тестирование портала.",
			saveDraft: "Сохранить черновик",
			submit: "Подать заявку",
			submitting: "Отправка...",
			submitError: "Не удалось отправить заявку",
			stageSelectLabel: "Этап регистрации",
			nearestStageTag: "Ближайший",
			applyingForStage: "Регистрация на этап:",
			regUnavailableEvent: "Регистрация на это мероприятие сейчас закрыта или ещё не открылась.",
			regUnavailableStage: "Регистрация на выбранный этап сейчас недоступна.",
			noOpenStagesBanner: "Сейчас нет этапов с открытой регистрацией."
		},
		auth: {
			loginTitle: "Единый вход на портал",
			unifiedLoginDesc: "Укажите email и пароль — после входа откроется кабинет, соответствующий вашим правам на портале.",
			registerTitle: "Регистрация участника",
			resetTitle: "Восстановление пароля",
			ownerTitle: "Инициализация владельца портала",
			tabLogin: "Вход",
			tabRegister: "Регистрация",
			tabReset: "Забыли пароль",
			email: "Email",
			password: "Пароль",
			passwordMin: "Пароль (от 6 символов)",
			fullName: "Имя и фамилия",
			pdnConsent: "Согласен на обработку персональных данных (ФИО, email, телефон, госномер) в соответствии с политикой портала. Уведомлён(а), что идёт тестирование портала.",
			loggingIn: "Выполняется вход...",
			loginBtn: "Войти",
			registering: "Создание учётной записи...",
			registerBtn: "Зарегистрироваться",
			accountEmail: "Email учётной записи",
			resetCode: "6-значный код из письма",
			newPassword: "Новый пароль (от 6 символов)",
			confirmPassword: "Повторите новый пароль",
			sendResetCode: "Отправить код на email",
			verifyResetCodeBtn: "Подтвердить код",
			verifyingResetCodeBtn: "Проверка кода...",
			saveNewPassword: "Сохранить новый пароль",
			resendCodeBtn: "Отправить код повторно",
			resendWaitPrefix: "Повторная отправка через",
			changeEmailBtn: "Другой email",
			resetStepHintRequest: "Шаг 1 из 3: укажите email, на который зарегистрирован аккаунт — мы отправим одноразовый 6-значный код.",
			resetStepHintVerify: "Шаг 2 из 3: введите 6-значный код из письма для подтверждения перед сменой пароля.",
			resetStepHintConfirm: "Шаг 3 из 3: код подтверждён. Задайте новый пароль для входа.",
			resetPasswordMismatch: "Пароли не совпадают",
			resetSuccess: "Пароль обновлён. Теперь вы можете войти.",
			ownerPasscodeHint: "Укажите код доступа из PORTAL_OWNER_PASSCODE и данные учётной записи.",
			ownerInitHint: "Первичная инициализация владельца портала: назначьте первый аккаунт с правами модерации каталога, создания сотрудников и глобального аудита.",
			ownerName: "Имя владельца",
			ownerNamePlaceholder: "Руководитель портала",
			ownerCodeLabel: "Код владельца (PORTAL_OWNER_PASSCODE)",
			claimOwnerBtn: "Назначить владельцем портала",
			ownerInitLink: "Первичная настройка владельца портала",
			twoFaTitle: "Подтверждение 2FA",
			twoFaDesc: "Введите 6-значный код из приложения-аутентификатора для аккаунта",
			twoFaCodeLabel: "Код подтверждения (6 цифр)",
			twoFaCodePlaceholder: "000000",
			twoFaSubmit: "Подтвердить вход",
			twoFaBack: "Назад к логину",
			twoFaError: "Неверный код 2FA",
			demoQuickLogin: "Быстрый вход в тестовые мультиролевые профили",
			loginError: "Ошибка входа",
			registerError: "Ошибка регистрации",
			resetError: "Ошибка сброса пароля",
			confirmError: "Ошибка подтверждения",
			ownerError: "Не удалось получить права владельца",
			demoError: "Ошибка демо-входа",
			codeLogPrefix: "Код для проверки (email-лог):",
			forgotPasswordLink: "Забыли пароль?",
			cooldownLockedTitle: "Вход временно ограничен",
			cooldownCountdownPrefix: "Повторная попытка через",
			recoverViaEmailBtn: "Восстановить пароль по email",
			resetEmailNotice: "Если аккаунт с таким email существует, 6-значный код для сброса пароля отправлен на вашу почту (действует 30 минут).",
			accountNotFoundRegisterHint: "Аккаунт с таким email не найден — похоже, вы ещё не регистрировались. Завершите регистрацию ниже."
		},
		cabinet: {
			title: "Личный кабинет",
			guestDesc: "Войдите или зарегистрируйтесь, чтобы видеть свои заявки, роли по мероприятиям, состав команды и приглашения.",
			guestBtn: "Войти или зарегистрироваться",
			badge: "PlaceFest · Личный кабинет",
			emailVerified: "Email подтверждён",
			emailNotVerified: "Email не подтверждён",
			appsStat: "Заявок",
			teamsStat: "Команд",
			createEventBtn: "Создать мероприятие",
			logout: "Выйти",
			verifyBannerTitle: "Подтвердите email:",
			verifyBannerDesc: "введите 6-значный код из письма или перейдите по ссылке подтверждения.",
			verifyCodePlaceholder: "000000",
			verifyBtn: "Подтвердить",
			verifyResendBtn: "Отправить повторно",
			verifyResendCooldown: "Повторить через",
			verifyResentOk: "Новое письмо с 6-значным кодом и ссылкой отправлено",
			verifyResentInbox: "Новый 6-значный код и ссылка сохранены в журнале уведомлений ниже",
			verifyLinkModalTitle: "Подтверждение email",
			verifyLinkChecking: "Проверяем ссылку подтверждения...",
			verifyLinkOk: "Ваш email успешно подтверждён! Теперь можете вернуться в личный кабинет.",
			verifyLinkFailed: "Не удалось подтвердить email по ссылке.",
			rolesTitle: "Мои роли с привязкой к мероприятиям",
			rolesDesc: "Права действуют изолированно по каждому мероприятию: роль персонала в одном событии не мешает участвовать или быть капитаном в другом.",
			colScope: "Область",
			colRole: "Роль",
			colEvent: "Мероприятие",
			colAction: "Действие",
			scopePortal: "Портал",
			scopeStaff: "Персонал",
			scopePart: "Участие",
			allEvents: "Все мероприятия",
			global: "Глобально",
			openOrganizer: "Кабинет организатора",
			openJudging: "Внесение результатов",
			openAdmin: "Панель владельца",
			openAnalytics: "Аналитика",
			viewEvent: "Просмотр",
			eventCard: "Карточка",
			teamQuote: "команда",
			myAppsTitle: "Мои заявки",
			noApps: "У вас пока нет заявок. Выберите мероприятие в каталоге для участия.",
			appNum: "Заявка #",
			stageLabel: "Этап:",
			teamLabel: "Команда",
			captainBadge: "Капитан",
			eventCancelledBadge: "Мероприятие отменено",
			stageCancelledBadge: "Этап отменён",
			rejectionReason: "Причина отклонения:",
			submitDraftBtn: "Подать",
			teamsSection: "Мои команды и инвайты капитана",
			youAreCaptain: "Вы капитан команды",
			teamMember: "Участник команды",
			inviteLimitLabel: "Лимит инвайта:",
			createInviteBtn: "Создать инвайт-ссылку",
			newTeamPlaceholder: "Новая команда...",
			switchTeamBtn: "Сменить команду",
			leaveTeamBtn: "Выйти из команды",
			roleCaptain: "Капитан",
			roleByInvite: "По инвайту",
			roleDirect: "Прямая заявка",
			kickBtn: "Исключить",
			inviteLinksTitle: "Инвайт-ссылки команды",
			usedCount: "Использовано:",
			until: "до",
			copyLink: "Копировать ссылку",
			emailLogTitle: "Журнал email-уведомлений",
			noNotifications: "Уведомлений пока нет.",
			msgDraftSubmitted: "Заявка успешно подана",
			msgInviteCreated: "Инвайт создан:",
			msgValidUntil: "действует до",
			msgKicked: "Участник исключён из команды",
			msgSwitched: "Вы перешли в команду",
			msgLeft: "Вы вышли из команды",
			msgEmailOk: "Email успешно подтверждён",
			msgLinkCopied: "Ссылка скопирована:",
			errProfile: "Ошибка загрузки профиля",
			errSubmit: "Ошибка подачи заявки",
			errInvite: "Не удалось создать инвайт",
			errKick: "Ошибка исключения участника",
			errSwitch: "Не удалось сменить команду",
			errVerify: "Неверный код подтверждения",
			passwordCardTitle: "Смена пароля",
			passwordCardDesc: "Пароли хранятся только в хешированном виде (scrypt). После смены пароля ограничения на вход сбрасываются.",
			passwordDemoHint: "Для демонстрационного профиля смена пароля отключена. Зарегистрируйте личный аккаунт, чтобы управлять паролем.",
			currentPasswordLabel: "Текущий пароль",
			newPasswordLabel: "Новый пароль (мин. 6 симв.)",
			confirmPasswordLabel: "Повторите новый пароль",
			changePasswordBtn: "Сменить пароль",
			changingPasswordBtn: "Сохраняем...",
			msgPasswordChanged: "Пароль успешно изменён",
			errPasswordMismatch: "Новый пароль и подтверждение не совпадают",
			errPasswordShort: "Новый пароль должен содержать минимум 6 символов",
			errPasswordSame: "Новый пароль должен отличаться от текущего",
			errPasswordChange: "Не удалось изменить пароль",
			messengerCardTitle: "Push-уведомления в мессенджерах",
			messengerCardDesc: "Подключите Telegram, MAX или ВКонтакте, чтобы мгновенно получать уведомления о статусе ваших заявок, переносах, результатах и рассылках организаторов.",
			messengerTelegram: "Telegram",
			messengerMax: "MAX",
			messengerVk: "ВКонтакте",
			messengerConnected: "Подключён",
			messengerPaused: "На паузе",
			messengerNotConnected: "Не привязан",
			messengerBotOffline: "Токен бота на сервере не задан",
			messengerConnectBtn: "Получить код привязки",
			messengerOpenBotBtn: "Перейти в бота",
			messengerCopyCmdBtn: "Копировать",
			messengerCmdCopied: "Команда привязки скопирована в буфер обмена",
			messengerTestBtn: "Тест пуша",
			messengerTestSent: "Тестовое push-уведомление отправлено",
			messengerPauseBtn: "Пауза",
			messengerResumeBtn: "Включить",
			messengerDisconnectBtn: "Отвязать",
			messengerTokenHint: "Перейдите в бота для автоматической отправки команды или скопируйте код (15 мин):",
			messengerRefreshBtn: "Обновить статус",
			messengerBotCommandsHint: "Команды в чате с ботом: /myevents — ваши заявки, /stop — пауза пушей.",
			ownerIntTitle: "Подключение ботов и почтовых отправлений (владелец)",
			ownerIntDesc: "Настройки сохраняются на сервере в .env и применяются мгновенно без перезапуска. Секретные ключи и токены не отображаются повторно в браузере — оставляйте поле пустым, чтобы сохранить текущий ключ.",
			ownerIntTabBots: "Боты (Telegram / MAX / VK)",
			ownerIntTabEmail: "Почта (Brevo / Resend / SMTP)",
			ownerIntConfigured: "Настроен",
			ownerIntNotConfigured: "Не настроен",
			ownerIntSecretSavedHint: "Задан (оставьте пустым, чтобы не менять)",
			ownerIntEnterTokenPlaceholder: "Вставьте токен или ключ...",
			ownerIntClearSecretBtn: "Очистить",
			ownerIntTgUsername: "Username бота (без @)",
			ownerIntTgToken: "Токен бота (TELEGRAM_BOT_TOKEN)",
			ownerIntWebhookSecret: "Секрет webhook (опционально)",
			ownerIntMaxUsername: "Username бота MAX (без @)",
			ownerIntMaxToken: "Токен бота (MAX_BOT_TOKEN)",
			ownerIntVkScreenName: "Короткое имя сообщества (без @)",
			ownerIntVkGroupId: "ID сообщества (только цифры)",
			ownerIntVkToken: "Ключ доступа сообщества (VK_BOT_TOKEN)",
			ownerIntVkConfirm: "Строка подтверждения Callback API",
			ownerIntVkSecret: "Секретный ключ Callback API",
			ownerIntSaveBotsBtn: "Сохранить настройки ботов",
			ownerIntSavingBtn: "Сохраняем...",
			ownerIntBotsSaved: "Настройки ботов сохранены и применены",
			ownerIntWebhookSyncTitle: "Регистрация Webhook для продакшена (HTTPS)",
			ownerIntWebhookSyncHint: "Telegram работает автоматически и без webhook (через getUpdates), но для продакшена с публичным HTTPS-доменом можно зарегистрировать webhook здесь.",
			ownerIntSyncWebhooksBtn: "Установить Webhook",
			ownerIntSyncDone: "Результат регистрации webhook",
			ownerIntEmailProviderLabel: "Активный способ отправки",
			ownerIntEmailProviderAuto: "Автовыбор (Brevo → Resend → SMTP)",
			ownerIntEmailProviderBrevo: "Brevo API (до 300 писем/день бесплатно)",
			ownerIntEmailProviderResend: "Resend API (до 3 000 писем/мес бесплатно)",
			ownerIntEmailProviderSmtp: "Свой SMTP-сервер (Яндекс, Mail.ru, Timeweb)",
			ownerIntBrevoKey: "API-ключ Brevo (BREVO_API_KEY)",
			ownerIntResendKey: "API-ключ Resend (RESEND_API_KEY)",
			ownerIntSmtpHost: "SMTP-сервер (хост)",
			ownerIntSmtpPort: "Порт SMTP",
			ownerIntSmtpSecure: "Использовать SSL/TLS (обычно для порта 465)",
			ownerIntSmtpUser: "SMTP логин (email)",
			ownerIntSmtpPass: "SMTP пароль / пароль приложения",
			ownerIntSmtpFrom: "Отправитель (SMTP_FROM)",
			ownerIntSmtpReplyTo: "Адрес для ответов (Reply-To, опционально)",
			ownerIntArchiveBcc: "Скрытая копия всех писем (BCC, опционально)",
			ownerIntArchiveBccHint: "Дублирует каждое исходящее письмо на указанный ящик (через запятую). Работает с SMTP, Brevo и Resend.",
			ownerIntImapSectionTitle: "Копия в папке «Отправленные» (IMAP)",
			ownerIntImapSectionHint: "SMTP не сохраняет письма в «Отправленные» на хостинге. Включите IMAP-копирование — если поля ниже оставить пустыми, используются логин, пароль и сервер imap.<домен> из настроек SMTP.",
			ownerIntImapSaveSent: "Сохранять копию каждого письма в «Отправленные» по IMAP",
			ownerIntImapHost: "IMAP-сервер (опционально)",
			ownerIntImapPort: "Порт IMAP",
			ownerIntImapSecure: "SSL/TLS (993)",
			ownerIntImapUser: "IMAP логин (если отличается от SMTP)",
			ownerIntImapPass: "IMAP пароль (если отличается от SMTP)",
			ownerIntImapFolder: "Папка (пусто — автопоиск «Отправленные»)",
			ownerIntImapActive: "IMAP активен",
			ownerIntImapInactive: "IMAP выключен",
			ownerIntSaveEmailBtn: "Сохранить настройки почты",
			ownerIntEmailSaved: "Настройки почтовой отправки сохранены",
			ownerIntTestEmailTitle: "Проверка отправки писем",
			ownerIntTestEmailBtn: "Отправить тестовое письмо",
			ownerIntTestEmailSent: "Тестовое письмо успешно отправлено на",
			ownerIntTestEmailImapOk: "(копия сохранена в «Отправленные»)",
			ownerIntTestEmailImapWarn: "(письмо доставлено, но IMAP-копия не сохранилась:",
			ownerIntLogsTitle: "Журнал исходящих писем (контроль доставки)",
			ownerIntLogsDesc: "Последние 50 исходящих писем портала. Текст писем и коды подтверждения скрыты для безопасности.",
			ownerIntLogsRefresh: "Обновить",
			ownerIntLogsEmpty: "Исходящих писем пока нет.",
			ownerIntLogColDate: "Дата",
			ownerIntLogColTo: "Кому",
			ownerIntLogColSubject: "Тема",
			ownerIntLogColStatus: "Статус",
			ownerIntLogColImap: "IMAP",
			ownerIntLogStatusSent: "Отправлено",
			ownerIntLogStatusFailed: "Ошибка",
			ownerIntLogStatusSkipped: "Не настроен",
			ownerIntLogStatusQueued: "В очереди",
			ownerIntLogImapSaved: "В «Отправленных»"
		},
		twoFa: {
			cardTitle: "Двухфакторная аутентификация (2FA)",
			cardDescPrivileged: "Для владельца, администраторов, организаторов и судей рекомендуется включить 2FA. Без неё безопасность учётной записи остаётся под вашей личной ответственностью.",
			cardDescUser: "Защитите аккаунт одноразовыми 6-значными кодами из Google Authenticator, Яндекс Ключа или другого TOTP-приложения.",
			enabledStatus: "2FA подключена",
			disabledStatus: "2FA отключена",
			enableBtn: "Подключить 2FA",
			disableBtn: "Отключить 2FA",
			recommendTitle: "Рекомендуем включить двухфакторную аутентификацию",
			recommendWarning: "Вы вошли с расширенными правами (владелец, администратор, организатор или судья), но 2FA в вашем профиле отключена. Вы можете подключить её сейчас или продолжить без 2FA — в этом случае защита доступа остаётся на вашей личной ответственности и совести.",
			enableNowBtn: "Подключить 2FA сейчас",
			declineRiskBtn: "Отказаться и продолжить без 2FA",
			setupTitle: "Настройка двухфакторной аутентификации (2FA)",
			scanQrHint: "Отсканируйте QR-код в приложении-аутентификаторе (Google Authenticator, Яндекс Ключ, 1Password и др.) или введите секретный ключ вручную.",
			manualKeyLabel: "Секретный ключ для ручного ввода",
			copyKeyBtn: "Скопировать",
			keyCopied: "Скопировано",
			confirmCodeLabel: "Введите 6-значный код из приложения для активации",
			confirmEnableBtn: "Подтвердить и включить 2FA",
			disableTitle: "Отключение двухфакторной аутентификации",
			disableHint: "Для отключения 2FA введите текущий пароль и одноразовый код из приложения.",
			currentPasswordLabel: "Текущий пароль",
			disableCodeLabel: "6-значный код 2FA",
			confirmDisableBtn: "Отключить 2FA",
			msgEnabled: "Двухфакторная аутентификация успешно включена",
			msgDisabled: "Двухфакторная аутентификация отключена",
			errSetup: "Не удалось сгенерировать ключ 2FA",
			errEnable: "Неверный 6-значный код подтверждения",
			errDisable: "Не удалось отключить 2FA",
			cancelBtn: "Отмена"
		},
		organizer: {
			title: "Кабинет организатора",
			guestDesc: "Авторизуйтесь, чтобы создавать мероприятия, настраивать конструктор заявок, этапы и права доступа.",
			loginBtn: "Войти в систему",
			subtitle: "Создание мероприятий, drag-and-drop конструктор полей заявки, этапы, доступы команды, расчёт и публикация сезона.",
			backToEvents: "К моим мероприятиям",
			newEventBtn: "Новое мероприятие",
			newEventTitle: "Новое мероприятие",
			eventTitleLabel: "Название мероприятия *",
			eventTitlePlaceholder: "Например: Кубок Урала по автозвуку",
			descLabel: "Описание",
			formatLabel: "Формат",
			teamLimitLabel: "Лимит человек в команде",
			teamLimitHint: "0 — без ограничений",
			countryLabel: "Страна (РФ / РБ / КЗ / Сербия)",
			cityLabel: "Город (поиск по адресному справочнику)",
			startDateLabel: "Дата начала",
			endDateLabel: "Дата окончания",
			regStartDateLabel: "Дата открытия регистрации",
			deadlineLabel: "Дата закрытия регистрации",
			autoAcceptCheck: "Автопринятие заявок",
			allowStaffCheck: "Разрешить участие персонала (allow_staff_participation)",
			inviteOnlyCheck: "Только по приглашениям (invite-only)",
			createAndPublishBtn: "Создать и опубликовать в каталоге",
			noEventsTitle: "У вас пока нет мероприятий в управлении",
			noEventsDesc: "Создайте первое мероприятие или попросите организатора выдать вам доступ администратора.",
			createFirstBtn: "Создать мероприятие",
			managedEventLabel: "Управляемое мероприятие",
			judgingBtn: "Внесение результатов",
			standingsBtn: "Публичные таблицы",
			tabSettings: "Параметры",
			tabFields: "Конструктор полей",
			tabStages: "Этапы",
			tabApps: "Заявки",
			tabStaff: "Доступы",
			tabSeason: "Итог сезона и правила",
			tabBroadcast: "Рассылка",
			settingsTitle: "Настройки мероприятия",
			nameLabel: "Название",
			teamLimitShort: "Лимит команды (чел.)",
			regStartDateShort: "Открытие регистрации",
			appDeadlineShort: "Закрытие регистрации",
			saveSettingsBtn: "Сохранить параметры",
			coverSectionLabel: "Обложки мероприятия (для десктопа и телефона)",
			coverSpecsHint: "Рекомендуемые размеры: Десктоп — 1600×900 px (16:9), Телефон — 800×600 или 750×1000 px (4:3 / 3:4). Допустимые форматы: JPG, PNG, WebP.",
			coverDesktopSlotLabel: "Десктопная обложка (16:9 · 1600×900 px)",
			coverMobileSlotLabel: "Мобильная обложка (4:3 / 3:4 · 800×600 или 750×1000 px)",
			coverMobileFallbackBadge: "Используется десктопная",
			coverMobileCustomBadge: "Своя для телефона",
			coverUploadBtn: "Загрузить фото",
			coverUrlPlaceholder: "Или вставьте URL для десктопа (https://...)",
			coverMobileUrlPlaceholder: "Или вставьте URL для телефона (https://...)",
			coverResetBtn: "По формату",
			coverMobileResetBtn: "Сбросить",
			coverDefaultBadge: "Стандартная обложка",
			coverCustomBadge: "Своя обложка",
			coverPresetsLabel: "Готовые обложки (десктоп):",
			coverReadError: "Не удалось прочитать файл. Выберите изображение JPG, PNG или WebP.",
			venueSectionLabel: "Место проведения (адрес или точка на карте)",
			venueAddressPlaceholder: "Введите улицу, дом или площадку — либо кликните на карту...",
			venueHint: "Начните вводить адрес или поставьте/перетащите метку на карте — адрес загрузится автоматически.",
			venueClearBtn: "Очистить точку",
			venueCenterCityBtn: "К городу",
			venueLoadingAddress: "Определяем адрес по точке на карте...",
			venueSearchingAddress: "Поиск адреса...",
			venueNoResults: "Адрес не найден — попробуйте уточнить или кликните точку на карте",
			venuePinnedTag: "Точка выбрана",
			paletteTitle: "Типы полей — перетащите в конструктор или нажмите",
			paletteHint: "Перетащите тип поля на нужную позицию в списке вопросов или нажмите для добавления",
			fieldsTitle: "Конструктор формы и сценариев",
			fieldsDragHint: "Нажмите на карточку вопроса для гибкой настройки вариантов, валидации и ветвлений; перетаскивайте за значок слева",
			dropHereHint: "Отпустите сюда, чтобы добавить или переместить вопрос",
			emptyFields: "Вопросов пока нет — перетащите любой тип поля из палитры выше",
			keyLabel: "ключ:",
			condLabel: "сценарий:",
			requiredBadge: "Обязательное",
			optionalBadge: "Опционально",
			moveUpAria: "Переместить вверх",
			moveDownAria: "Переместить вниз",
			editFieldLabel: "Настроить поле и сценарий",
			saveInline: "Сохранить поле",
			cancelInline: "Свернуть",
			deleteField: "Удалить",
			duplicateField: "Дублировать",
			fieldNameLabel: "Текст вопроса / название поля *",
			fieldNamePlaceholder: "Например: Выберите дисциплину",
			fieldTypeLabel: "Тип ответа",
			optionsSectionTitle: "Варианты ответа и сценарии ветвления",
			optionPlaceholder: "Вариант ответа...",
			addOptionBtn: "Добавить вариант",
			removeOptionAria: "Удалить вариант",
			addBranchBtn: "+ Ветка",
			branchTooltip: "Создать зависимый вопрос, который откроется при выборе этого варианта",
			linkedBranchesCount: "веток",
			validationSectionTitle: "Правила проверки (валидация)",
			minPlaceholder: "Мин. значение",
			maxPlaceholder: "Макс. значение",
			regexPlaceholder: "Шаблон (RegExp), опционально",
			dateMinPlaceholder: "Дата от",
			dateMaxPlaceholder: "Дата до",
			plateCountryLabel: "Формат госномера",
			allCountriesOpt: "Все страны (RU / BY / KZ / RS)",
			scenarioSectionTitle: "Сценарий показа вопроса (как в Google Формах)",
			scenarioAlways: "Показывать всегда",
			scenarioConditional: "Показывать только по условию",
			scenarioParentLabel: "Если ответ на вопрос",
			scenarioSelectParent: "Выберите родительский вопрос...",
			scenarioValueLabel: "Равен значению",
			scenarioSelectValue: "Выберите вариант ответа...",
			scenarioValueInputPlaceholder: "Введите ожидаемое значение...",
			scenarioTrueOpt: "Отмечен (Да)",
			scenarioFalseOpt: "Не отмечен (Нет)",
			scenarioBadgeIf: "Если",
			livePreviewTitle: "Предпросмотр формы",
			livePreviewSubtitle: "Интерактивный режим: выберите ответы слева или здесь, чтобы проверить сценарии",
			livePreviewVisibleCount: "Показано {v} из {t}",
			livePreviewResetBtn: "Сбросить ответы",
			livePreviewCheckBtn: "Проверить форму",
			livePreviewValidOk: "Все видимые поля и сценарии заполнены корректно!",
			livePreviewValidErr: "Проверьте ошибки в обязательных полях ниже.",
			livePreviewEmpty: "Добавьте хотя бы один вопрос, чтобы увидеть предпросмотр.",
			livePreviewSelectPlaceholder: "Выберите вариант...",
			livePreviewCheckboxConfirm: "Да, подтверждаю",
			livePreviewTeamLabel: "Команда (если предусмотрена, до {limit} чел.)",
			livePreviewTeamUnlimited: "Команда (если предусмотрена, без ограничений)",
			livePreviewTeamPlaceholder: "Название команды...",
			livePreviewPhonePlaceholder: "+7 (999) 123-45-67",
			livePreviewBranchNote: "Сценарий активен",
			newBranchDefaultLabel: "Уточните категорию / класс",
			requiredCheck: "Обязательный вопрос",
			stagesTitle: "Последовательность этапов",
			stagesEmpty: "Мероприятие проводится как единое событие без этапов. При желании добавьте этап справа — тогда участники смогут регистрироваться на ближайший этап и видеть его расписание в каталоге.",
			stageFormatLockedBanner: "Формат этапов привязан к мероприятию: «{format}». Этапы с другим форматом создавать нельзя.",
			judgesCount: "Судей:",
			statusPublished: "Опубликован",
			statusActive: "Активен",
			statusPending: "Запланирован",
			statusCancelled: "Отменён",
			eventStatusPublished: "Опубликовано",
			eventStatusHidden: "Скрыто",
			eventStatusDraft: "Черновик",
			eventStatusCancelled: "Отменено",
			lifecycleSectionTitle: "Управление статусом и удалением мероприятия",
			lifecyclePermNotice: "Изменять параметры, отменять или удалять мероприятие и его этапы может только организатор этого мероприятия или владелец платформы.",
			eventStartedLockNotice: "Мероприятие уже началось — изменение параметров, отмена и удаление недоступны.",
			stageStartedBadge: "Этап начался",
			cancelEventBtn: "Отменить мероприятие",
			restoreEventBtn: "Возобновить публикацию",
			deleteEventBtn: "Удалить мероприятие",
			cancelStageBtnAction: "Отменить этап",
			cancelEventModalTitle: "Отмена мероприятия",
			cancelEventModalDesc: "Регистрация участников будет остановлена, а уже подавшие заявку участники получат уведомление.",
			cancelStageModalTitle: "Отмена этапа",
			cancelStageModalDesc: "Этап будет помечен как отменённый, а зарегистрированные на него участники получат уведомление.",
			cancelReasonLabel: "Причина отмены (необязательно)",
			cancelReasonPlaceholder: "Например: изменение расписания или площадки",
			confirmCancelBtn: "Подтвердить отмену",
			deleteEventModalTitle: "Удалить мероприятие?",
			deleteEventModalDesc: "Мероприятие, его этапы, форма заявки и команды будут удалены безвозвратно до начала события. Участники получат уведомление.",
			deleteStageModalTitle: "Удалить этап?",
			deleteStageModalDesc: "Этап будет удалён безвозвратно. Заявки участников, выбравших этот этап, сохранятся в мероприятии.",
			confirmDeleteBtn: "Удалить безвозвратно",
			nearestTag: "Ближайший",
			addStageTitle: "Добавить этап",
			stageTitleLabel: "Название этапа *",
			stageTitlePlaceholder: "Например: Финальный заезд",
			stageOrderLabel: "Порядковый номер",
			stageStatusLabel: "Статус этапа",
			stageDescLabel: "Описание и регламент этапа",
			stageDescPlaceholder: "Особенности зачёта, регистрация на площадке, замеры...",
			stageStartDateLabel: "Дата начала этапа",
			stageEndDateLabel: "Дата окончания этапа",
			stageStartTimeLabel: "Время начала",
			stageEndTimeLabel: "Время окончания",
			stageRegStartDateLabel: "Открытие регистрации этапа",
			stageDeadlineLabel: "Закрытие регистрации этапа",
			stageVenueToggle: "Указать отдельную площадку этапа (место и координаты)",
			metricTypeLabel: "Тип метрики (по формату)",
			judgesCountLabel: "Количество судей",
			addStageBtn: "Добавить этап",
			editStageBtn: "Редактировать",
			deleteStageBtn: "Удалить",
			editStageModalTitle: "Редактирование этапа",
			saveStageBtn: "Сохранить этап",
			cancelStageBtn: "Отмена",
			regControlTitle: "Управление регистрацией",
			forceOpenRegBtn: "Открыть регистрацию принудительно",
			forceCloseRegBtn: "Закрыть регистрацию принудительно",
			resetRegAutoBtn: "По расписанию дат",
			forceOpenStageRegBtn: "Открыть рег.",
			forceCloseStageRegBtn: "Закрыть рег.",
			confirmRegTitleOpen: "Открыть регистрацию принудительно?",
			confirmRegTitleClose: "Закрыть регистрацию принудительно?",
			confirmRegTitleAuto: "Перевести регистрацию на расписание?",
			confirmRegDescOpenEvent: "Участники смогут подавать заявки на мероприятие прямо сейчас, независимо от указанных дат открытия и закрытия.",
			confirmRegDescCloseEvent: "Приём новых заявок на мероприятие будет немедленно закрыт до повторного открытия.",
			confirmRegDescOpenStage: "Участники смогут подавать заявки на этот этап прямо сейчас, независимо от указанных дат.",
			confirmRegDescCloseStage: "Приём новых заявок на этот этап будет немедленно закрыт.",
			confirmRegDescAuto: "Доступность регистрации снова будет автоматически определяться по датам открытия и закрытия.",
			confirmRegConfirmOpen: "Открыть регистрацию",
			confirmRegConfirmClose: "Закрыть регистрацию",
			confirmRegConfirmAuto: "Включить расписание",
			msgRegOpened: "Регистрация принудительно открыта",
			msgRegClosed: "Регистрация принудительно закрыта",
			msgRegAuto: "Режим регистрации переведён на автоматическое расписание",
			appsTitle: "Поступившие заявки",
			appsSearchPlaceholder: "Поиск по ФИО, email или команде...",
			exportXlsx: "Excel",
			exportCsv: "CSV",
			exportPdf: "PDF",
			editAppBtn: "Редактировать",
			editAppModalTitle: "Редактирование заявки #",
			editAppStatusLabel: "Статус заявки",
			editAppRejectionLabel: "Причина отклонения (если отклонена)",
			editAppTeamLabel: "Название команды",
			editAppCaptainCheck: "Участник является капитаном команды",
			editAppSaveBtn: "Сохранить изменения",
			editAppCancelBtn: "Отмена",
			statusPrefix: "Статус:",
			teamPrefix: "Команда",
			captainTag: "(Капитан)",
			acceptBtn: "Принять",
			rejectBtn: "Отклонить",
			staffTitle: "Роли в рамках мероприятия",
			revokeBtn: "Отозвать",
			grantTitle: "Выдать доступ по email",
			userEmailLabel: "Email пользователя",
			eventRoleLabel: "Роль на мероприятие",
			roleJudgeOpt: "Судья / секретарь",
			roleOrganizerOpt: "Организатор мероприятия",
			roleAdminOpt: "Администратор мероприятия",
			roleObserverOpt: "Наблюдатель (только просмотр)",
			grantBtn: "Выдать доступ",
			seasonTitle: "Настраиваемые правила подсчёта сезона",
			ruleNameLabel: "Название версии правила",
			ruleModeLabel: "Режим подсчёта",
			modeSum: "Сумма всех этапов",
			modeAvg: "Средний балл по пройденным этапам",
			modeBestN: "Лучшие N этапов",
			modeDropWorst: "Вычет худшего этапа",
			modeFormula: "Пользовательская формула (Sandbox DSL)",
			bestNLabel: "Количество лучших этапов (N)",
			bonusAllLabel: "Бонус за прохождение всех этапов",
			formulaLabel: "Формула (переменные: s1, s2, sum, avg, best_n, drop_worst, count, bonus)",
			previewCalcBtn: "Предпросмотр расчёта",
			saveVersionBtn: "Сохранить версию",
			publishSeasonBtn: "Опубликовать итог сезона",
			previewTitle: "Предпросмотр итоговой таблицы",
			previewEmpty: "Нажмите «Предпросмотр расчёта», чтобы проверить формулу на текущих результатах этапов до публикации.",
			colPlace: "Место",
			colParticipant: "Участник",
			colPoints: "Баллы",
			tieTag: "(Ничья)",
			broadcastTitle: "Рассылка участникам мероприятия",
			mailSubjectLabel: "Тема письма",
			mailSubjectPlaceholder: "Изменение расписания заездов",
			mailBodyLabel: "Текст сообщения",
			sendBroadcastBtn: "Отправить участникам",
			msgCreated: "Мероприятие создано. Вы назначены администратором этого мероприятия.",
			msgSettingsSaved: "Настройки мероприятия сохранены",
			msgEventCancelled: "Мероприятие отменено, участники уведомлены",
			msgEventRestored: "Мероприятие снова опубликовано в каталоге",
			msgEventDeleted: "Мероприятие удалено",
			msgFieldAdded: "Поле добавлено в конструктор заявки",
			msgOrderSaved: "Порядок полей сохранён",
			msgFieldUpdated: "Поле обновлено",
			msgStageAdded: "Этап добавлен",
			msgStageUpdated: "Параметры этапа обновлены",
			msgStageCancelled: "Этап отменён, участники уведомлены",
			msgStageDeleted: "Этап удалён",
			msgAppAccepted: "Заявка принята",
			msgAppRejected: "Заявка отклонена",
			msgAppSaved: "Данные заявки обновлены",
			msgStaffGranted: "Доступ выдан. Пользователю отправлено уведомление.",
			msgSeasonSaved: "Сохранена версия правила сезона v",
			msgSeasonPublished: "Итог сезона опубликован (правило v{v}). Участники уведомлены.",
			msgBroadcastSent: "Рассылка отправлена участникам: {n} писем",
			errCreate: "Ошибка создания мероприятия",
			errSave: "Ошибка сохранения",
			errFieldAdd: "Ошибка добавления поля",
			errOrder: "Ошибка сохранения порядка полей",
			errStage: "Ошибка создания этапа",
			errStageUpdate: "Не удалось обновить этап",
			errStageDelete: "Не удалось удалить этап",
			errLifecyclePerm: "Действие доступно только организатору этого мероприятия или владельцу платформы",
			errReview: "Ошибка модерации заявки",
			errAppSave: "Не удалось сохранить изменения заявки",
			errStaff: "Ошибка выдачи доступа",
			errRule: "Ошибка расчёта правила",
			errPublish: "Ошибка публикации сезона",
			errBroadcast: "Ошибка рассылки",
			errSelectCity: "Выберите город из списка или адресного поиска"
		},
		standings: {
			badge: "PlaceFest · Протоколы",
			title: "Сводные таблицы и итоги",
			subtitle: "Официальные протоколы этапов и итоги сезона доступны для просмотра и экспорта авторизованным пользователям.",
			guestTitle: "Просмотр результатов доступен после входа",
			guestDesc: "Для защиты данных протоколы этапов и сводные таблицы открываются только авторизованным пользователям портала.",
			loginBtn: "Войти в аккаунт",
			selectEvent: "Выберите мероприятие",
			seasonTab: "Итог сезона",
			stagePrefix: "Этап",
			loading: "Загрузка протокола...",
			seasonUnpublished: "Итоговая таблица сезона ещё не опубликована организатором. Переключитесь на вкладку опубликованного этапа.",
			stageUnpublished: "Промежуточные результаты этого этапа ещё не опубликованы организатором.",
			colPlace: "Место",
			colParticipant: "Участник",
			colTeam: "Команда",
			colPoints: "Баллы",
			colStatus: "Статус",
			colValue: "Значение",
			colNote: "Примечание",
			personalEntry: "Личный зачёт",
			rulePrefix: "Правило v",
			tie: "Ничья",
			adjusted: "Скорректировано",
			skipped: "Этап пропущен"
		},
		judging: {
			guestTitle: "Судейская панель",
			guestDesc: "Войдите в учётную запись судьи, секретаря или организатора мероприятия.",
			loginBtn: "Войти",
			title: "Внесение и публикация результатов",
			subtitle: "Автоматический расчёт мест, обработка ничьих, корректировка организатора и аудит всех изменений.",
			publishStageBtn: "Опубликовать этап",
			openTableBtn: "Открыть таблицу",
			noEvents: "У вас нет назначенных мероприятий для судейства или наблюдения.",
			noStagesForEvent: "Это мероприятие проводится без этапов (единое событие). Чтобы вносить оценки по этапам, добавьте этап в кабинете организатора.",
			eventLabel: "Мероприятие",
			stageLabel: "Этап",
			colPlace: "Место",
			colParticipant: "Участник / Команда",
			colCurrentCalc: "Текущий расчёт",
			colJudgeVal: "Значение судьи",
			colComment: "Комментарий",
			colActions: "Действия",
			tie: "Ничья",
			personalEntry: "Личный зачёт",
			judgeRatings: "Оценок судей:",
			skipped: "Пропуск",
			notePlaceholder: "Заметка...",
			saveBtn: "Записать",
			adjustBtn: "Правка",
			adjModalTitle: "Ручная корректировка:",
			adjScoreLabel: "Итоговый балл",
			adjPlaceLabel: "Место вручную",
			adjReasonLabel: "Причина корректировки",
			cancelBtn: "Отмена",
			applyBtn: "Применить",
			errNum: "Введите числовое значение результата",
			msgSaved: "Результат сохранён и зафиксирован в журнале аудита",
			msgPublished: "Таблица этапа опубликована для всех пользователей",
			msgAdjusted: "Ручная корректировка организатора применена",
			errSave: "Ошибка сохранения результата",
			errPublish: "Ошибка публикации",
			errAdjust: "Ошибка корректировки",
			errNoAccess: "Нет доступа к результатам",
			stageCancelledNotice: "Выбранный этап отменён. Внесение оценок, корректировка и публикация результатов для него отключены."
		},
		analytics: {
			guestTitle: "Аналитика мероприятий",
			guestDesc: "Войдите под учётной записью организатора или владельца портала для просмотра отчётов и экспорта.",
			loginBtn: "Войти",
			scopeOwner: "Область видимости: Владелец портала (все мероприятия)",
			scopeOrg: "Область видимости: Организатор (только ваши мероприятия)",
			title: "Аналитика заявок, географии и команд",
			filterAria: "Фильтр по мероприятию",
			allEvents: "Все доступные мероприятия",
			loading: "Сбор аналитических срезов...",
			kpiEvents: "Мероприятий",
			kpiApps: "Всего заявок",
			kpiAccepted: "Принято заявок",
			kpiConv: "Конверсия в принятие",
			kpiTeams: "Команд",
			byCityTitle: "География заявок (по городам)",
			byFormatTitle: "Заявки по форматам мероприятий",
			chartSeries: "Заявок",
			colEvent: "Мероприятие",
			colCity: "Город",
			colTotal: "Всего",
			colAccepted: "Принято",
			colRejected: "Отказов",
			colPending: "Ожидают"
		},
		admin: {
			guestTitle: "Панель владельца портала",
			guestDesc: "Доступно только владельцу портала (управление сотрудниками и ролями, модерация каталога и аудит изменений результатов).",
			claimBtn: "Войти в кабинет владельца",
			title: "Администрирование портала",
			subtitle: "Создание аккаунтов персонала, управление ролями (кроме владельца), модерация каталога и сквозной аудит.",
			tabUsers: "Пользователи и роли",
			tabCatalog: "Модерация каталога",
			tabAudit: "Аудит результатов",
			createTitle: "Создать учётную запись сотрудника",
			createSubtitle: "Быстрое создание аккаунтов для администраторов, организаторов и судей.",
			nameLabel: "Имя и фамилия *",
			namePlaceholder: "Алексей Соколов",
			emailLabel: "Email *",
			passLabel: "Пароль (от 6 символов) *",
			roleLabel: "Роль на портале *",
			eventScopeLabel: "Привязка к мероприятию (опционально)",
			globalOnlyOpt: "Глобально по порталу (без привязки к одному событию)",
			createBtn: "Создать учётную запись",
			creatingBtn: "Создание...",
			roleOptParticipant: "Участник",
			roleOptOrganizer: "Организатор",
			roleOptAdmin: "Администратор мероприятия",
			roleOptJudge: "Судья / секретарь",
			roleOptObserver: "Наблюдатель",
			colUser: "Пользователь",
			colRole: "Роль",
			colTwoFa: "2FA",
			colStatus: "Статус",
			colAction: "Действие",
			twoFaOn: "Вкл",
			twoFaOff: "Выкл",
			ownerProtected: "Владелец портала (защищено)",
			msgUserCreated: "Учётная запись создана:",
			msgRoleUpdated: "Роль пользователя обновлена",
			banned: "Заблокирован",
			active: "Активен",
			unbanBtn: "Разбанить",
			banBtn: "Забанить",
			colEvent: "Мероприятие",
			colFormatCity: "Формат · Город",
			colCatalogStatus: "Статус в каталоге",
			colModeration: "Модерация",
			published: "Опубликовано",
			hidden: "Скрыто",
			cancelled: "Отменено",
			showInCatalog: "Показать в каталоге",
			hideFromCatalog: "Скрыть из каталога",
			cancelEventBtn: "Отменить",
			deleteEventBtn: "Удалить",
			colTime: "Время",
			colActor: "Кто изменил",
			colWhatDone: "Что сделано",
			colDiff: "Было → Стало",
			auditResultCreate: "Внесён результат этапа",
			auditResultUpdate: "Изменён результат этапа",
			auditAdjustCreate: "Назначена ручная корректировка",
			auditAdjustUpdate: "Обновлена ручная корректировка",
			auditRuleCreate: "Создано правило подсчёта сезона",
			auditOtherChange: "Обновление протокола",
			auditEmptyBefore: "Не было",
			auditScoreWord: "Оценка",
			auditPlaceWord: "Место",
			auditNoteWord: "комментарий",
			auditStageWord: "Этап",
			auditParticipantWord: "Участник",
			auditTeamWord: "Команда",
			auditVersionWord: "Версия",
			auditModeSum: "Сумма этапов",
			auditModeAvg: "Средний балл",
			auditModeBestN: "Лучшие N этапов",
			auditModeDropWorst: "Без худшего этапа",
			auditModeFormula: "Формула"
		},
		invite: {
			checking: "Проверка приглашения...",
			invalidLink: "Ссылка недействительна",
			badge: "Приглашение в команду",
			teamPrefix: "Команда",
			eventLabel: "Мероприятие:",
			captainLabel: "Капитан команды:",
			rosterLabel: "Состав:",
			validUntil: "Срок действия до",
			cannotJoin: "Присоединение невозможно:",
			applyToTeam: "Подать заявку в команду",
			acceptDirect: "Принять инвайт сразу",
			acceptError: "Не удалось принять приглашение"
		},
		setup: {
			lockedTitle: "База данных PostgreSQL уже подключена",
			lockedDesc: "Мастер установки автоматически заблокирован для безопасности. Настройки подключения хранятся в файле .env на сервере.",
			backToPortal: "Перейти на портал PlaceFest",
			title: "Установка PlaceFest",
			subtitle: "Укажите параметры базы данных Sprinthost.ru — таблицы и справочники создадутся автоматически.",
			returnPortal: "Вернуться в портал",
			step1Title: "1. Подключение к PostgreSQL 14.15",
			step1Desc: "Возьмите данные из панели Sprinthost → Раздел «Базы данных» → PostgreSQL",
			hostLabel: "Адрес сервера БД (Хост)",
			hostHint: "На Sprinthost при размещении сайта и БД на одном аккаунте обычно используется localhost",
			portLabel: "Порт",
			dbLabel: "Имя базы данных",
			userLabel: "Логин пользователя БД",
			passLabel: "Пароль пользователя БД",
			passPlaceholder: "Пароль от базы PostgreSQL",
			sslLabel: "Использовать SSL (только для внешних серверов БД)",
			testingBtn: "Проверка подключения...",
			testBtn: "Проверить подключение к БД",
			step2Title: "2. Учётная запись владельца портала",
			step2Desc: "Этот аккаунт получит полные права управления мероприятиями, ролями и аналитикой",
			ownerName: "Имя",
			ownerEmail: "Email для входа",
			ownerPass: "Пароль (от 6 символов)",
			includeDemoTitle: "Загрузить демо-мероприятия и тестовые профили",
			includeDemoDesc: "Создаст 5 готовых мероприятий (автозвук, спринт, квест, выставка, квиз) для проверки. Снимите галочку, если нужна полностью чистая база только со справочниками стран и форматов номеров.",
			footerHint: "После нажатия данные сохранятся в .env на сервере, создадутся все таблицы PostgreSQL, а мастер установки автоматически заблокируется.",
			installingBtn: "Создаём таблицы и настраиваем...",
			installBtn: "Установить и запустить PlaceFest"
		},
		pwa: {
			appShort: "Приложение",
			installApp: "Установить приложение",
			iosBtn: "На экран «Домой»",
			iosTitle: "Установка на iPhone / iPad",
			iosStep1: "1. Нажмите кнопку Поделиться в нижней панели Safari.",
			iosStep2: "2. Выберите пункт На экран «Домой».",
			gotIt: "Понятно",
			offlineMsg: "Автономный режим — показаны кэшированные таблицы и каталог"
		},
		dialog: { closeAria: "Закрыть окно" },
		lifecycle: {
			stageUpcoming: "Регистрация скоро начнётся",
			eventUpcoming: "Регистрация скоро начнётся",
			stageRegistration: "Регистрация",
			eventRegistration: "Регистрация",
			stageRegClosed: "Регистрация завершена",
			eventRegClosed: "Регистрация завершена",
			stageInProgress: "Идёт этап",
			eventInProgress: "Идёт мероприятие",
			stageCompleted: "Пройден",
			eventCompleted: "Пройдено",
			stageCancelled: "Отменён",
			eventCancelled: "Отменено",
			regOpensPrefix: "Регистрация с",
			regClosesPrefix: "по",
			regOpenUntilPrefix: "Регистрация до",
			regClosedHint: "Регистрация завершена",
			regNotOpenYetHint: "Регистрация скоро начнётся",
			regForcedOpenBadge: "Открыта вручную",
			regForcedClosedBadge: "Закрыта вручную",
			regAutoScheduleNote: "По расписанию"
		}
	},
	en: {
		metaTitle: "PlaceFest — Event Management, Applications & Results Portal",
		loadingApp: "Loading PlaceFest...",
		nav: {
			catalog: "Catalog",
			standings: "Standings",
			cabinet: "Account",
			organizer: "Studio",
			judging: "Judging",
			analytics: "Analytics",
			admin: "Admin",
			eventsMobile: "Events",
			searchPlaceholder: "Search events...",
			searchAria: "Search portal",
			profile: "Profile",
			profileAuthedAria: "Profile — signed in",
			darkTheme: "Dark theme",
			lightTheme: "Light theme",
			darkShort: "Dark",
			lightShort: "Light",
			switchToLight: "Switch to light theme",
			switchToDark: "Switch to dark theme",
			mobileNavAria: "Mobile navigation",
			swipeBackHint: "Return to previous page"
		},
		footer: {
			legal: "Privacy & Terms",
			owner: "Portal Owner",
			legalTitle: "Personal Data Policy & Portal Terms",
			legalBody: "Notice: the portal is currently in testing mode — features may evolve and test data may be reset. The portal collects only the information required for event registration and participation (full name, email, contact phone, vehicle license plate where applicable). Participation payments occur externally. Personal data deletion or export is handled upon request to the portal owner.",
			close: "Close"
		},
		catalog: {
			eventsStat: "Events",
			citiesStat: "Cities",
			appsStat: "Entries",
			popularUpcoming: "Featured Upcoming",
			appsCount: "Entries",
			applyBtn: "Apply Now",
			standingsBtn: "Standings",
			loadingSpotlight: "Loading featured event...",
			weatherAtVenue: "Venue Weather",
			weatherLoading: "Loading...",
			windUnit: "m/s",
			weatherClear: "Clear",
			weatherCloudy: "Cloudy",
			weatherFog: "Fog",
			weatherPrecip: "Rain / Storm",
			weatherSnow: "Snow",
			weatherVariable: "Partly cloudy",
			quickLinks: "Quick Links",
			allStandingsLink: "Public Standings & Protocols",
			showFeedLink: "Show Event Feed",
			showMapLink: "Open City Map",
			cabinetLink: "My Account & Applications",
			searchPlaceholder: "Search by title, city, or format...",
			countryFilterAria: "Filter by country",
			allCountries: "All countries",
			cityFilterAria: "Filter by city",
			allCities: "All cities",
			citySearchPlaceholder: "City (Russia, Belarus, Kazakhstan, Serbia)...",
			feedTab: "Feed",
			mapTab: "City Map",
			allFormats: "All formats",
			formatAudio: "Car Audio",
			formatSport: "Motorsport",
			formatQuest: "Quests",
			formatExpo: "Exhibitions",
			formatQuiz: "Quizzes",
			resetFilters: "Reset filters",
			loadError: "Failed to load catalog",
			emptyTitle: "No events match your filters",
			emptyDesc: "Try clearing the city filter or picking a different format.",
			mapTitle: "Event Geography",
			mapSubtitle: "Yandex Maps · click a city pin to inspect planned events",
			mapPoints: "Cities",
			mapPlannedPrefix: "Planned competitions:",
			mapScheme: "Map",
			mapHybrid: "Satellite",
			mapFitAll: "Fit all",
			mapOpenEvent: "Open event",
			mapBuildRoute: "Directions",
			deadlineUntil: "Apply by",
			teamUpTo: "Up to",
			teamUnlimited: "Unlimited",
			openAndApply: "Open & Apply",
			tableShort: "Standings",
			nearestStageLabel: "Next Stage",
			stageCountPrefix: "Stages:",
			registerNearestBtn: "Join Stage",
			detailsBtn: "View Details"
		},
		cityPicker: {
			placeholder: "Type city name...",
			searching: "Searching address directory...",
			notFound: "City not found in Russia, Belarus, Kazakhstan, or Serbia",
			clear: "Clear city",
			allCitiesOption: "All cities",
			dbBadge: "Saved",
			geoBadge: "Address lookup",
			hint: "Cities across Russia, Belarus, Kazakhstan, and Serbia"
		},
		detail: {
			backToCatalog: "Back to catalog",
			loadError: "Failed to load event",
			notFound: "Event not found",
			windUnit: "m/s",
			teamsUpTo: "Teams up to",
			teamsUnlimited: "Unlimited team size",
			pplUnit: "ppl",
			datesLabel: "Event Dates",
			regStartLabel: "Registration Opens",
			deadlineLabel: "Registration Closes",
			teamLimitLabel: "Team Limit",
			upTo: "Up to",
			unlimited: "Unlimited",
			autoAcceptLabel: "Approval Mode",
			autoAcceptYes: "Automatic",
			autoAcceptNo: "Organizer Review",
			staffPartLabel: "Staff Participation",
			allowed: "Allowed",
			forbidden: "Restricted",
			organizerLabel: "Organizer",
			staffConflict: "You hold a staff role in this event ({roles}). Submitting an entry is restricted by event settings.",
			applicationNum: "Application #",
			teamPrefix: "Team:",
			applyCta: "Submit Application",
			standingsCta: "Standings & Results",
			judgingCta: "Judging",
			manageCta: "Manage",
			stagesTitle: "Event Stages",
			totalStages: "Total",
			metricPrefix: "Metric",
			judgesPrefix: "Judges",
			stagePublished: "Published",
			stageActive: "In Progress",
			stagePending: "Scheduled",
			stageCancelled: "Cancelled",
			eventCancelledBanner: "Event cancelled by organizer",
			eventCancelReasonLabel: "Cancellation reason:",
			allStagesCancelledHint: "Active stages are cancelled — new registrations are paused.",
			nearestStageBadge: "Nearest Stage",
			nearestStageTitle: "Nearest Stage Registration",
			nearestStageApplyCta: "Register for Nearest Stage",
			noStagesRegHint: "Standalone event — registration is open for the entire event.",
			regNotStartedBanner: "Registration is not open yet. Applications open on {date}.",
			regNotStartedNoDateBanner: "Registration has not opened yet.",
			regClosedBanner: "Registration has ended.",
			eventCompletedBanner: "This event has been completed.",
			eventInProgressBanner: "Event is currently in progress.",
			stageScheduleLabel: "Stage Dates",
			stageTimeLabel: "Stage Time",
			stageDeadlineLabel: "Stage Entries Until",
			stageVenueLabel: "Stage Venue",
			stageRegisteredLabel: "Stage",
			noStagesEmpty: "This is a standalone event without separate stages.",
			teamsTitle: "Teams",
			noTeams: "No teams formed yet. Enter a team name when submitting your application.",
			captainLabel: "Captain",
			venueLabel: "Event Venue",
			venueCityFallback: "City area",
			venueCoordsPrefix: "Map pin:",
			buildRouteBtn: "Get Directions",
			locatingRouteBtn: "Locating you...",
			routeFromUserNote: "Route from your current location to the venue",
			routeCityCenterNote: "Opens device navigator to the venue",
			routeOpenDeviceNav: "Open in Navigator",
			routeOpenYandexNavi: "Yandex Navigator",
			routeOpenYandexMaps: "Yandex Maps",
			routeOpenGoogleMaps: "Google Maps",
			routeOpenAppleMaps: "Apple Maps"
		},
		applicationModal: {
			subtitle: "Event Participation Application",
			inviteInfo: "Team invitation",
			captain: "Captain",
			guestHeader: "Account details (auto-created on submission)",
			alreadyHaveAccount: "Already have an account? Sign in",
			fullName: "Full Name *",
			fullNamePlaceholder: "Alex Smirnov",
			email: "Email *",
			passwordOptional: "Account Password (optional)",
			passwordOptionalPlaceholder: "Leave blank to generate automatically",
			countryCode: "Country code",
			allowedFormats: "Accepted formats:",
			selectPlaceholder: "Select an option...",
			checkboxConfirm: "Yes, confirmed",
			teamOptional: "Team (optional; up to {limit} members)",
			teamOptionalUnlimited: "Team (optional; unlimited members)",
			teamPlaceholder: "Team name, e.g. Apex Racing",
			teamExists: "Team exists · Captain:",
			roster: "Roster:",
			iAmCaptain: "I am the team captain (can generate invite links and manage roster)",
			pdnText: "I consent to the processing of personal data (name, phone, license plate) and agree to the event rules. I acknowledge that the portal is currently in testing mode.",
			saveDraft: "Save Draft",
			submit: "Submit Application",
			submitting: "Submitting...",
			submitError: "Failed to submit application",
			stageSelectLabel: "Registration Stage",
			nearestStageTag: "Nearest",
			applyingForStage: "Registering for stage:",
			regUnavailableEvent: "Registration for this event is currently closed or has not started yet.",
			regUnavailableStage: "Registration for the selected stage is currently unavailable.",
			noOpenStagesBanner: "There are currently no stages open for registration."
		},
		auth: {
			loginTitle: "Unified Portal Sign In",
			unifiedLoginDesc: "Sign in with your email and password — your cabinet will open based on your portal permissions.",
			registerTitle: "Participant Registration",
			resetTitle: "Password Recovery",
			ownerTitle: "Initial Portal Owner Setup",
			tabLogin: "Sign In",
			tabRegister: "Register",
			tabReset: "Reset Password",
			email: "Email",
			password: "Password",
			passwordMin: "Password (6+ chars)",
			fullName: "Full Name",
			pdnConsent: "I agree to the processing of personal data (name, email, phone, license plate) per portal policy and acknowledge that the portal is currently in testing mode.",
			loggingIn: "Signing in...",
			loginBtn: "Sign In",
			registering: "Creating account...",
			registerBtn: "Create Account",
			accountEmail: "Account Email",
			resetCode: "6-digit verification code",
			newPassword: "New Password (6+ chars)",
			confirmPassword: "Confirm New Password",
			sendResetCode: "Send Code to Email",
			verifyResetCodeBtn: "Verify Code",
			verifyingResetCodeBtn: "Verifying...",
			saveNewPassword: "Save New Password",
			resendCodeBtn: "Resend code",
			resendWaitPrefix: "Resend in",
			changeEmailBtn: "Change email",
			resetStepHintRequest: "Step 1 of 3: enter your account email to receive a one-time 6-digit recovery code.",
			resetStepHintVerify: "Step 2 of 3: enter the 6-digit code from your email to verify before changing your password.",
			resetStepHintConfirm: "Step 3 of 3: code verified. Choose your new password below.",
			resetPasswordMismatch: "Passwords do not match",
			resetSuccess: "Password updated. You can now sign in.",
			ownerPasscodeHint: "Enter PORTAL_OWNER_PASSCODE and your account details.",
			ownerInitHint: "Initial portal owner setup: assign the primary admin account with catalog moderation, staff provisioning, and global audit access.",
			ownerName: "Owner Name",
			ownerNamePlaceholder: "Portal Administrator",
			ownerCodeLabel: "Owner Passcode (PORTAL_OWNER_PASSCODE)",
			claimOwnerBtn: "Claim Portal Ownership",
			ownerInitLink: "Initial portal owner setup",
			twoFaTitle: "2FA Verification",
			twoFaDesc: "Enter the 6-digit code from your authenticator app for",
			twoFaCodeLabel: "Verification Code (6 digits)",
			twoFaCodePlaceholder: "000000",
			twoFaSubmit: "Verify & Sign In",
			twoFaBack: "Back to login",
			twoFaError: "Invalid 2FA code",
			demoQuickLogin: "Quick sign in to multi-role demo profiles",
			loginError: "Sign in error",
			registerError: "Registration error",
			resetError: "Password reset error",
			confirmError: "Confirmation error",
			ownerError: "Failed to claim owner permissions",
			demoError: "Demo sign-in failed",
			codeLogPrefix: "Verification code (email log):",
			forgotPasswordLink: "Forgot password?",
			cooldownLockedTitle: "Sign-in temporarily restricted",
			cooldownCountdownPrefix: "Retry available in",
			recoverViaEmailBtn: "Recover password via email",
			resetEmailNotice: "If an account matches this email, a 6-digit recovery code has been sent to your inbox (valid for 30 minutes).",
			accountNotFoundRegisterHint: "No account was found with this email — it looks like you have not registered yet. Complete registration below."
		},
		cabinet: {
			title: "Personal Account",
			guestDesc: "Sign in or register to view your applications, event roles, team rosters, and invites.",
			guestBtn: "Sign In or Register",
			badge: "PlaceFest · Personal Account",
			emailVerified: "Email verified",
			emailNotVerified: "Email unverified",
			appsStat: "Entries",
			teamsStat: "Teams",
			createEventBtn: "Create Event",
			logout: "Sign Out",
			verifyBannerTitle: "Verify email:",
			verifyBannerDesc: "enter the 6-digit code from your email or click the confirmation link.",
			verifyCodePlaceholder: "000000",
			verifyBtn: "Verify",
			verifyResendBtn: "Resend",
			verifyResendCooldown: "Resend in",
			verifyResentOk: "A new email with a 6-digit code and link has been sent",
			verifyResentInbox: "A new 6-digit code and link were saved to your notifications log below",
			verifyLinkModalTitle: "Email Verification",
			verifyLinkChecking: "Checking confirmation link...",
			verifyLinkOk: "Your email has been verified! You can now continue to your account.",
			verifyLinkFailed: "Could not verify your email using this link.",
			rolesTitle: "My Event-Scoped Roles",
			rolesDesc: "Permissions are isolated per event: holding a staff role in one event does not prevent participating or captaining in another.",
			colScope: "Scope",
			colRole: "Role",
			colEvent: "Event",
			colAction: "Action",
			scopePortal: "Portal",
			scopeStaff: "Staff",
			scopePart: "Entry",
			allEvents: "All events",
			global: "Global",
			openOrganizer: "Organizer Studio",
			openJudging: "Judging Panel",
			openAdmin: "Owner Console",
			openAnalytics: "Analytics",
			viewEvent: "View",
			eventCard: "Event Card",
			teamQuote: "team",
			myAppsTitle: "My Applications",
			noApps: "You have no applications yet. Pick an event in the catalog to join.",
			appNum: "Application #",
			stageLabel: "Stage:",
			teamLabel: "Team",
			captainBadge: "Captain",
			eventCancelledBadge: "Event cancelled",
			stageCancelledBadge: "Stage cancelled",
			rejectionReason: "Rejection reason:",
			submitDraftBtn: "Submit",
			teamsSection: "My Teams & Captain Invites",
			youAreCaptain: "You are Team Captain",
			teamMember: "Team Member",
			inviteLimitLabel: "Invite limit:",
			createInviteBtn: "Create Invite Link",
			newTeamPlaceholder: "New team name...",
			switchTeamBtn: "Switch Team",
			leaveTeamBtn: "Leave Team",
			roleCaptain: "Captain",
			roleByInvite: "Via invite",
			roleDirect: "Direct entry",
			kickBtn: "Remove",
			inviteLinksTitle: "Team Invite Links",
			usedCount: "Used:",
			until: "until",
			copyLink: "Copy link",
			emailLogTitle: "Email Notifications Log",
			noNotifications: "No notifications yet.",
			msgDraftSubmitted: "Application submitted successfully",
			msgInviteCreated: "Invite created:",
			msgValidUntil: "valid until",
			msgKicked: "Member removed from team",
			msgSwitched: "Switched to team",
			msgLeft: "You left the team",
			msgEmailOk: "Email verified successfully",
			msgLinkCopied: "Link copied:",
			errProfile: "Failed to load profile",
			errSubmit: "Failed to submit application",
			errInvite: "Failed to create invite",
			errKick: "Failed to remove member",
			errSwitch: "Failed to switch team",
			errVerify: "Invalid verification code",
			passwordCardTitle: "Change Password",
			passwordCardDesc: "Passwords are stored strictly as salted scrypt hashes. Updating your password also clears login cooldowns.",
			passwordDemoHint: "Password changes are disabled for demo accounts. Register a personal account to manage your password.",
			currentPasswordLabel: "Current password",
			newPasswordLabel: "New password (min. 6 chars)",
			confirmPasswordLabel: "Confirm new password",
			changePasswordBtn: "Change Password",
			changingPasswordBtn: "Saving...",
			msgPasswordChanged: "Password updated successfully",
			errPasswordMismatch: "New password and confirmation do not match",
			errPasswordShort: "New password must be at least 6 characters long",
			errPasswordSame: "New password must differ from current password",
			errPasswordChange: "Failed to update password",
			messengerCardTitle: "Messenger Push Notifications",
			messengerCardDesc: "Connect Telegram, MAX, or VK to receive instant push updates on your applications, stage changes, standings, and organizer announcements.",
			messengerTelegram: "Telegram",
			messengerMax: "MAX",
			messengerVk: "VK",
			messengerConnected: "Connected",
			messengerPaused: "Paused",
			messengerNotConnected: "Not linked",
			messengerBotOffline: "Bot token not set on server",
			messengerConnectBtn: "Get link code",
			messengerOpenBotBtn: "Open bot",
			messengerCopyCmdBtn: "Copy",
			messengerCmdCopied: "Link command copied to clipboard",
			messengerTestBtn: "Test push",
			messengerTestSent: "Test push notification sent",
			messengerPauseBtn: "Pause",
			messengerResumeBtn: "Resume",
			messengerDisconnectBtn: "Unlink",
			messengerTokenHint: "Open the bot to send the command automatically, or copy the code (valid 15 min):",
			messengerRefreshBtn: "Refresh status",
			messengerBotCommandsHint: "Bot commands: /myevents — your applications, /stop — pause pushes.",
			ownerIntTitle: "Bot & Email Delivery Settings (Portal Owner)",
			ownerIntDesc: "Settings persist to .env on the server and apply immediately without restarting. Secret keys are never sent back to the browser — leave a secret field blank to keep the existing key.",
			ownerIntTabBots: "Bots (Telegram / MAX / VK)",
			ownerIntTabEmail: "Email (Brevo / Resend / SMTP)",
			ownerIntConfigured: "Configured",
			ownerIntNotConfigured: "Not set",
			ownerIntSecretSavedHint: "Saved (leave blank to keep current)",
			ownerIntEnterTokenPlaceholder: "Paste token or API key...",
			ownerIntClearSecretBtn: "Clear",
			ownerIntTgUsername: "Bot username (without @)",
			ownerIntTgToken: "Bot token (TELEGRAM_BOT_TOKEN)",
			ownerIntWebhookSecret: "Webhook secret (optional)",
			ownerIntMaxUsername: "MAX bot username (without @)",
			ownerIntMaxToken: "Bot token (MAX_BOT_TOKEN)",
			ownerIntVkScreenName: "Community screen name (without @)",
			ownerIntVkGroupId: "Community ID (digits)",
			ownerIntVkToken: "Community token (VK_BOT_TOKEN)",
			ownerIntVkConfirm: "Callback API confirmation string",
			ownerIntVkSecret: "Callback API secret",
			ownerIntSaveBotsBtn: "Save Bot Settings",
			ownerIntSavingBtn: "Saving...",
			ownerIntBotsSaved: "Bot settings saved and applied",
			ownerIntWebhookSyncTitle: "Production Webhook Registration (HTTPS)",
			ownerIntWebhookSyncHint: "Telegram works automatically via getUpdates without a webhook, or you can register a public HTTPS webhook URL below for production.",
			ownerIntSyncWebhooksBtn: "Sync Webhooks",
			ownerIntSyncDone: "Webhook sync result",
			ownerIntEmailProviderLabel: "Email delivery method",
			ownerIntEmailProviderAuto: "Auto-detect (Brevo → Resend → SMTP)",
			ownerIntEmailProviderBrevo: "Brevo API (300/day free)",
			ownerIntEmailProviderResend: "Resend API (3,000/month free)",
			ownerIntEmailProviderSmtp: "Custom SMTP server",
			ownerIntBrevoKey: "Brevo API Key (BREVO_API_KEY)",
			ownerIntResendKey: "Resend API Key (RESEND_API_KEY)",
			ownerIntSmtpHost: "SMTP Host",
			ownerIntSmtpPort: "SMTP Port",
			ownerIntSmtpSecure: "Use SSL/TLS (typically port 465)",
			ownerIntSmtpUser: "SMTP Username",
			ownerIntSmtpPass: "SMTP Password / App Password",
			ownerIntSmtpFrom: "From Address (SMTP_FROM)",
			ownerIntSmtpReplyTo: "Reply-To Address (optional)",
			ownerIntArchiveBcc: "Archive BCC copy (optional)",
			ownerIntArchiveBccHint: "Sends a hidden copy of every outgoing email to these addresses (comma-separated). Works with SMTP, Brevo, and Resend.",
			ownerIntImapSectionTitle: "Save copy to \"Sent\" folder (IMAP)",
			ownerIntImapSectionHint: "SMTP does not write messages to your hosting mailbox Sent folder. Enable IMAP append — when left blank, SMTP credentials and imap.<domain> are reused automatically.",
			ownerIntImapSaveSent: "Save a copy of every outgoing email to IMAP Sent",
			ownerIntImapHost: "IMAP Host (optional)",
			ownerIntImapPort: "IMAP Port",
			ownerIntImapSecure: "SSL/TLS (993)",
			ownerIntImapUser: "IMAP Username (if different from SMTP)",
			ownerIntImapPass: "IMAP Password (if different from SMTP)",
			ownerIntImapFolder: "Folder (blank — auto-detect Sent)",
			ownerIntImapActive: "IMAP active",
			ownerIntImapInactive: "IMAP off",
			ownerIntSaveEmailBtn: "Save Email Settings",
			ownerIntEmailSaved: "Email delivery settings saved",
			ownerIntTestEmailTitle: "Test Email Delivery",
			ownerIntTestEmailBtn: "Send Test Email",
			ownerIntTestEmailSent: "Test email sent successfully to",
			ownerIntTestEmailImapOk: "(copy saved to Sent)",
			ownerIntTestEmailImapWarn: "(delivered, but IMAP copy failed:",
			ownerIntLogsTitle: "Outgoing Email Log (Delivery Control)",
			ownerIntLogsDesc: "Latest 50 outgoing emails. Message bodies and verification codes are hidden for privacy.",
			ownerIntLogsRefresh: "Refresh",
			ownerIntLogsEmpty: "No outgoing emails yet.",
			ownerIntLogColDate: "Date",
			ownerIntLogColTo: "To",
			ownerIntLogColSubject: "Subject",
			ownerIntLogColStatus: "Status",
			ownerIntLogColImap: "IMAP",
			ownerIntLogStatusSent: "Sent",
			ownerIntLogStatusFailed: "Failed",
			ownerIntLogStatusSkipped: "Not configured",
			ownerIntLogStatusQueued: "Queued",
			ownerIntLogImapSaved: "Saved"
		},
		twoFa: {
			cardTitle: "Two-Factor Authentication (2FA)",
			cardDescPrivileged: "2FA is recommended for owners, administrators, organizers, and judges. Keeping it disabled leaves account security on your own responsibility.",
			cardDescUser: "Protect your account with one-time 6-digit codes from Google Authenticator or another TOTP app.",
			enabledStatus: "2FA enabled",
			disabledStatus: "2FA disabled",
			enableBtn: "Enable 2FA",
			disableBtn: "Disable 2FA",
			recommendTitle: "Enable Two-Factor Authentication",
			recommendWarning: "You signed in with elevated permissions (owner, administrator, organizer, or judge) while 2FA is disabled. You can set it up now or proceed without 2FA — declining leaves account protection on your own conscience and responsibility.",
			enableNowBtn: "Enable 2FA Now",
			declineRiskBtn: "Decline & Continue Without 2FA",
			setupTitle: "Set Up Two-Factor Authentication (2FA)",
			scanQrHint: "Scan this QR code in your authenticator app (Google Authenticator, 1Password, Authy) or enter the secret key manually.",
			manualKeyLabel: "Manual setup secret key",
			copyKeyBtn: "Copy",
			keyCopied: "Copied",
			confirmCodeLabel: "Enter the 6-digit code from your app to activate",
			confirmEnableBtn: "Confirm & Enable 2FA",
			disableTitle: "Disable Two-Factor Authentication",
			disableHint: "Enter your current password and a 6-digit code from your authenticator app.",
			currentPasswordLabel: "Current password",
			disableCodeLabel: "6-digit 2FA code",
			confirmDisableBtn: "Disable 2FA",
			msgEnabled: "Two-factor authentication has been enabled",
			msgDisabled: "Two-factor authentication has been disabled",
			errSetup: "Failed to generate 2FA setup key",
			errEnable: "Invalid 6-digit verification code",
			errDisable: "Failed to disable 2FA",
			cancelBtn: "Cancel"
		},
		organizer: {
			title: "Organizer Studio",
			guestDesc: "Sign in to create events, customize application forms via drag-and-drop, manage stages, and grant staff access.",
			loginBtn: "Sign In",
			subtitle: "Event creation, drag-and-drop form builder, stages, staff permissions, season scoring & publishing.",
			backToEvents: "My Events",
			newEventBtn: "New Event",
			newEventTitle: "New Event",
			eventTitleLabel: "Event Title *",
			eventTitlePlaceholder: "e.g. Ural Car Audio Cup",
			descLabel: "Description",
			formatLabel: "Format",
			teamLimitLabel: "Team Size Limit",
			teamLimitHint: "0 — unlimited",
			countryLabel: "Country (RU / BY / KZ / RS)",
			cityLabel: "City (Address Search)",
			startDateLabel: "Start Date",
			endDateLabel: "End Date",
			regStartDateLabel: "Registration Opens",
			deadlineLabel: "Registration Closes",
			autoAcceptCheck: "Auto-accept applications",
			allowStaffCheck: "Allow staff participation",
			inviteOnlyCheck: "Invite-only event",
			createAndPublishBtn: "Create & Publish to Catalog",
			noEventsTitle: "You have no managed events yet",
			noEventsDesc: "Create your first event or ask an organizer to grant you event administrator access.",
			createFirstBtn: "Create Event",
			managedEventLabel: "Managed Event",
			judgingBtn: "Judging Panel",
			standingsBtn: "Public Standings",
			tabSettings: "Settings",
			tabFields: "Form Builder",
			tabStages: "Stages",
			tabApps: "Applications",
			tabStaff: "Access",
			tabSeason: "Season Scoring",
			tabBroadcast: "Broadcast",
			settingsTitle: "Event Settings",
			nameLabel: "Title",
			teamLimitShort: "Team Limit (members)",
			regStartDateShort: "Registration Opens",
			appDeadlineShort: "Registration Closes",
			saveSettingsBtn: "Save Settings",
			coverSectionLabel: "Event Covers (Desktop & Mobile)",
			coverSpecsHint: "Recommended dimensions: Desktop — 1600×900 px (16:9), Mobile — 800×600 or 750×1000 px (4:3 / 3:4). Supported formats: JPG, PNG, WebP.",
			coverDesktopSlotLabel: "Desktop Cover (16:9 · 1600×900 px)",
			coverMobileSlotLabel: "Mobile Cover (4:3 / 3:4 · 800×600 or 750×1000 px)",
			coverMobileFallbackBadge: "Uses desktop cover",
			coverMobileCustomBadge: "Custom mobile cover",
			coverUploadBtn: "Upload photo",
			coverUrlPlaceholder: "Or paste desktop image URL (https://...)",
			coverMobileUrlPlaceholder: "Or paste mobile image URL (https://...)",
			coverResetBtn: "Format default",
			coverMobileResetBtn: "Clear",
			coverDefaultBadge: "Default cover",
			coverCustomBadge: "Custom cover",
			coverPresetsLabel: "Built-in covers (desktop):",
			coverReadError: "Failed to read image file. Please select a JPG, PNG, or WebP file.",
			venueSectionLabel: "Event Venue (address or map point)",
			venueAddressPlaceholder: "Type street/venue address — or click directly on the map...",
			venueHint: "Enter an address to pin it, or click/drag the map marker to load the address automatically.",
			venueClearBtn: "Clear pin",
			venueCenterCityBtn: "Center on city",
			venueLoadingAddress: "Loading address from map point...",
			venueSearchingAddress: "Searching addresses...",
			venueNoResults: "No matching address found — click or drag a pin on the map instead",
			venuePinnedTag: "Pinned",
			paletteTitle: "Field Types — Drag into Builder or Click",
			paletteHint: "Drag any block to an exact slot in the form or click to insert",
			fieldsTitle: "Form & Scenario Builder",
			fieldsDragHint: "Click any question card to configure options, validation & branching scenarios; drag via handle to reorder",
			dropHereHint: "Drop here to insert or move question",
			emptyFields: "No questions yet — drag any field type from the palette above",
			keyLabel: "key:",
			condLabel: "if:",
			requiredBadge: "Required",
			optionalBadge: "Optional",
			moveUpAria: "Move up",
			moveDownAria: "Move down",
			editFieldLabel: "Configure field & scenario",
			saveInline: "Save Field",
			cancelInline: "Collapse",
			deleteField: "Delete",
			duplicateField: "Duplicate",
			fieldNameLabel: "Question Title / Field Label *",
			fieldNamePlaceholder: "e.g. Select Discipline",
			fieldTypeLabel: "Answer Type",
			optionsSectionTitle: "Answer Options & Branching Scenarios",
			optionPlaceholder: "Option label...",
			addOptionBtn: "Add Option",
			removeOptionAria: "Remove option",
			addBranchBtn: "+ Branch",
			branchTooltip: "Create a follow-up question shown when this option is selected",
			linkedBranchesCount: "branches",
			validationSectionTitle: "Validation Rules",
			minPlaceholder: "Min value",
			maxPlaceholder: "Max value",
			regexPlaceholder: "Pattern (RegExp), optional",
			dateMinPlaceholder: "Date from",
			dateMaxPlaceholder: "Date to",
			plateCountryLabel: "License plate country",
			allCountriesOpt: "All countries (RU / BY / KZ / RS)",
			scenarioSectionTitle: "Conditional Display Scenario (Google Forms style)",
			scenarioAlways: "Always visible",
			scenarioConditional: "Show only when condition matches",
			scenarioParentLabel: "When question",
			scenarioSelectParent: "Choose parent question...",
			scenarioValueLabel: "Equals answer",
			scenarioSelectValue: "Choose trigger option...",
			scenarioValueInputPlaceholder: "Enter expected value...",
			scenarioTrueOpt: "Checked (Yes)",
			scenarioFalseOpt: "Unchecked (No)",
			scenarioBadgeIf: "If",
			livePreviewTitle: "Live Form Preview",
			livePreviewSubtitle: "Interactive preview: test choices & conditional branches right here",
			livePreviewVisibleCount: "Showing {v} of {t}",
			livePreviewResetBtn: "Reset answers",
			livePreviewCheckBtn: "Test validation",
			livePreviewValidOk: "All visible fields and scenarios passed validation!",
			livePreviewValidErr: "Please fix highlighted required or invalid fields.",
			livePreviewEmpty: "Add at least one question to preview the form.",
			livePreviewSelectPlaceholder: "Select an option...",
			livePreviewCheckboxConfirm: "Yes, confirmed",
			livePreviewTeamLabel: "Team (optional, up to {limit} members)",
			livePreviewTeamUnlimited: "Team (optional, unlimited members)",
			livePreviewTeamPlaceholder: "Team name...",
			livePreviewPhonePlaceholder: "+7 (999) 123-45-67",
			livePreviewBranchNote: "Scenario active",
			newBranchDefaultLabel: "Specify category / class",
			requiredCheck: "Required question",
			stagesTitle: "Stages Sequence",
			stagesEmpty: "This event runs as a standalone event without stages. Optionally add a stage on the right so participants can register for the nearest stage and see its schedule in the catalog.",
			stageFormatLockedBanner: "Stage format is locked to the parent event: \"{format}\". Stages from other formats cannot be added.",
			judgesCount: "Judges:",
			statusPublished: "Published",
			statusActive: "Active",
			statusPending: "Scheduled",
			statusCancelled: "Cancelled",
			eventStatusPublished: "Published",
			eventStatusHidden: "Hidden",
			eventStatusDraft: "Draft",
			eventStatusCancelled: "Cancelled",
			lifecycleSectionTitle: "Event Status & Lifecycle",
			lifecyclePermNotice: "Only the organizer of this event or the platform owner can modify, cancel, or delete the event or its stages.",
			eventStartedLockNotice: "This event has already started — editing, cancellation, and deletion are locked.",
			stageStartedBadge: "Started",
			cancelEventBtn: "Cancel Event",
			restoreEventBtn: "Restore Event",
			deleteEventBtn: "Delete Event",
			cancelStageBtnAction: "Cancel Stage",
			cancelEventModalTitle: "Cancel Event",
			cancelEventModalDesc: "Registration will close and registered participants will receive a notification.",
			cancelStageModalTitle: "Cancel Stage",
			cancelStageModalDesc: "The stage will be marked as cancelled and participants registered for it will be notified.",
			cancelReasonLabel: "Cancellation reason (optional)",
			cancelReasonPlaceholder: "e.g. schedule or venue change",
			confirmCancelBtn: "Confirm Cancellation",
			deleteEventModalTitle: "Delete Event?",
			deleteEventModalDesc: "This event and all associated stages, forms, and teams will be permanently deleted before start. Participants will be notified.",
			deleteStageModalTitle: "Delete Stage?",
			deleteStageModalDesc: "The stage will be permanently deleted. Participant applications will remain in the event.",
			confirmDeleteBtn: "Delete Permanently",
			nearestTag: "Nearest",
			addStageTitle: "Add Stage",
			stageTitleLabel: "Stage Title *",
			stageTitlePlaceholder: "e.g. Final Heat",
			stageOrderLabel: "Stage Order",
			stageStatusLabel: "Stage Status",
			stageDescLabel: "Description & Notes",
			stageDescPlaceholder: "Schedule, rules, check-in notes...",
			stageStartDateLabel: "Stage Start Date",
			stageEndDateLabel: "Stage End Date",
			stageStartTimeLabel: "Start Time",
			stageEndTimeLabel: "End Time",
			stageRegStartDateLabel: "Stage Registration Opens",
			stageDeadlineLabel: "Stage Registration Closes",
			stageVenueToggle: "Specify custom stage venue (address & map pin)",
			metricTypeLabel: "Metric Type (format-locked)",
			judgesCountLabel: "Judges Count",
			addStageBtn: "Add Stage",
			editStageBtn: "Edit",
			deleteStageBtn: "Delete",
			editStageModalTitle: "Edit Stage",
			saveStageBtn: "Save Stage",
			cancelStageBtn: "Cancel",
			regControlTitle: "Registration Control",
			forceOpenRegBtn: "Force Open Registration",
			forceCloseRegBtn: "Force Close Registration",
			resetRegAutoBtn: "Use Scheduled Dates",
			forceOpenStageRegBtn: "Open Reg",
			forceCloseStageRegBtn: "Close Reg",
			confirmRegTitleOpen: "Force Open Registration?",
			confirmRegTitleClose: "Force Close Registration?",
			confirmRegTitleAuto: "Return to Scheduled Dates?",
			confirmRegDescOpenEvent: "Participants will be able to apply to this event immediately, regardless of scheduled open and close dates.",
			confirmRegDescCloseEvent: "New applications for this event will be blocked immediately until reopened.",
			confirmRegDescOpenStage: "Participants will be able to apply to this stage immediately, regardless of scheduled dates.",
			confirmRegDescCloseStage: "New applications for this stage will be blocked immediately.",
			confirmRegDescAuto: "Registration availability will follow the configured open and close dates again.",
			confirmRegConfirmOpen: "Open Registration",
			confirmRegConfirmClose: "Close Registration",
			confirmRegConfirmAuto: "Use Schedule",
			msgRegOpened: "Registration force-opened",
			msgRegClosed: "Registration force-closed",
			msgRegAuto: "Registration switched to scheduled dates",
			appsTitle: "Submitted Applications",
			appsSearchPlaceholder: "Search by name, email, or team...",
			exportXlsx: "Excel",
			exportCsv: "CSV",
			exportPdf: "PDF",
			editAppBtn: "Edit",
			editAppModalTitle: "Edit Application #",
			editAppStatusLabel: "Application Status",
			editAppRejectionLabel: "Rejection Reason (if rejected)",
			editAppTeamLabel: "Team Name",
			editAppCaptainCheck: "Participant is team captain",
			editAppSaveBtn: "Save Changes",
			editAppCancelBtn: "Cancel",
			statusPrefix: "Status:",
			teamPrefix: "Team",
			captainTag: "(Captain)",
			acceptBtn: "Accept",
			rejectBtn: "Reject",
			staffTitle: "Event Staff Roles",
			revokeBtn: "Revoke",
			grantTitle: "Grant Access by Email",
			userEmailLabel: "User Email",
			eventRoleLabel: "Event Role",
			roleJudgeOpt: "Judge / Secretary",
			roleOrganizerOpt: "Event Organizer",
			roleAdminOpt: "Event Administrator",
			roleObserverOpt: "Observer (Read-only)",
			grantBtn: "Grant Access",
			seasonTitle: "Season Scoring Rules",
			ruleNameLabel: "Rule Version Name",
			ruleModeLabel: "Scoring Mode",
			modeSum: "Sum of all stages",
			modeAvg: "Average of completed stages",
			modeBestN: "Best N stages",
			modeDropWorst: "Drop worst stage",
			modeFormula: "Custom formula (Sandbox DSL)",
			bestNLabel: "Best N stages count",
			bonusAllLabel: "Full attendance bonus",
			formulaLabel: "Formula (vars: s1, s2, sum, avg, best_n, drop_worst, count, bonus)",
			previewCalcBtn: "Preview Calculation",
			saveVersionBtn: "Save Rule Version",
			publishSeasonBtn: "Publish Season Standings",
			previewTitle: "Standings Preview",
			previewEmpty: "Click \"Preview Calculation\" to test the rule on current stage results before publishing.",
			colPlace: "Place",
			colParticipant: "Participant",
			colPoints: "Score",
			tieTag: "(Tie)",
			broadcastTitle: "Broadcast to Participants",
			mailSubjectLabel: "Subject",
			mailSubjectPlaceholder: "Schedule update",
			mailBodyLabel: "Message Body",
			sendBroadcastBtn: "Send to Participants",
			msgCreated: "Event created. You have been assigned as event administrator.",
			msgSettingsSaved: "Event settings saved",
			msgEventCancelled: "Event cancelled and participants notified",
			msgEventRestored: "Event restored to catalog",
			msgEventDeleted: "Event deleted",
			msgFieldAdded: "Field added to application form",
			msgOrderSaved: "Field order saved",
			msgFieldUpdated: "Field updated",
			msgStageAdded: "Stage added",
			msgStageUpdated: "Stage updated",
			msgStageCancelled: "Stage cancelled and participants notified",
			msgStageDeleted: "Stage deleted",
			msgAppAccepted: "Application accepted",
			msgAppRejected: "Application rejected",
			msgAppSaved: "Application updated",
			msgStaffGranted: "Access granted. Notification sent.",
			msgSeasonSaved: "Saved season rule v",
			msgSeasonPublished: "Season standings published (rule v{v}). Participants notified.",
			msgBroadcastSent: "Broadcast queued for {n} participants",
			errCreate: "Failed to create event",
			errSave: "Failed to save",
			errFieldAdd: "Failed to add field",
			errOrder: "Failed to save field order",
			errStage: "Failed to create stage",
			errStageUpdate: "Failed to update stage",
			errStageDelete: "Failed to delete stage",
			errLifecyclePerm: "Only the organizer of this event or the platform owner can perform this action",
			errReview: "Failed to review application",
			errAppSave: "Failed to save application changes",
			errStaff: "Failed to grant access",
			errRule: "Failed to calculate rule",
			errPublish: "Failed to publish season",
			errBroadcast: "Failed to send broadcast",
			errSelectCity: "Select a city from the address list"
		},
		standings: {
			badge: "PlaceFest · Protocols",
			title: "Standings & Final Results",
			subtitle: "Official stage protocols and season standings are available for viewing and export to signed-in users.",
			guestTitle: "Sign in to view results",
			guestDesc: "For security, stage protocols and season standings are accessible only to authenticated portal users.",
			loginBtn: "Sign In",
			selectEvent: "Select Event",
			seasonTab: "Season Standings",
			stagePrefix: "Stage",
			loading: "Loading protocol...",
			seasonUnpublished: "Season standings have not been published by the organizer yet. Switch to a published stage tab.",
			stageUnpublished: "Interim results for this stage have not been published by the organizer yet.",
			colPlace: "Place",
			colParticipant: "Participant",
			colTeam: "Team",
			colPoints: "Score",
			colStatus: "Status",
			colValue: "Value",
			colNote: "Note",
			personalEntry: "Individual",
			rulePrefix: "Rule v",
			tie: "Tie",
			adjusted: "Adjusted",
			skipped: "Skipped"
		},
		judging: {
			guestTitle: "Judging Panel",
			guestDesc: "Sign in with a judge, secretary, or event organizer account.",
			loginBtn: "Sign In",
			title: "Score Entry & Publishing",
			subtitle: "Automatic ranking, tie detection, organizer overrides, and full audit trail.",
			publishStageBtn: "Publish Stage",
			openTableBtn: "Open Standings",
			noEvents: "You have no assigned events for judging or observation.",
			noStagesForEvent: "This is a standalone event without stages. Add a stage in Organizer Studio to enable stage scoring.",
			eventLabel: "Event",
			stageLabel: "Stage",
			colPlace: "Place",
			colParticipant: "Participant / Team",
			colCurrentCalc: "Calculated",
			colJudgeVal: "Judge Score",
			colComment: "Comment",
			colActions: "Actions",
			tie: "Tie",
			personalEntry: "Individual",
			judgeRatings: "Judge entries:",
			skipped: "Skipped",
			notePlaceholder: "Note...",
			saveBtn: "Save",
			adjustBtn: "Adjust",
			adjModalTitle: "Manual Override:",
			adjScoreLabel: "Adjusted Score",
			adjPlaceLabel: "Manual Place",
			adjReasonLabel: "Adjustment Reason",
			cancelBtn: "Cancel",
			applyBtn: "Apply",
			errNum: "Enter a numeric score value",
			msgSaved: "Score saved and logged in audit history",
			msgPublished: "Stage standings published for all users",
			msgAdjusted: "Manual adjustment applied",
			errSave: "Failed to save score",
			errPublish: "Failed to publish stage",
			errAdjust: "Failed to apply adjustment",
			errNoAccess: "No access to stage results",
			stageCancelledNotice: "This stage has been cancelled. Score entry, adjustments, and publishing are disabled."
		},
		analytics: {
			guestTitle: "Event Analytics",
			guestDesc: "Sign in as an event organizer or portal owner to view reports and export data.",
			loginBtn: "Sign In",
			scopeOwner: "Scope: Portal Owner (all events)",
			scopeOrg: "Scope: Organizer (your managed events)",
			title: "Applications, Geography & Teams Analytics",
			filterAria: "Filter by event",
			allEvents: "All accessible events",
			loading: "Aggregating analytics...",
			kpiEvents: "Events",
			kpiApps: "Total Entries",
			kpiAccepted: "Accepted",
			kpiConv: "Acceptance Rate",
			kpiTeams: "Teams",
			byCityTitle: "Entries by City",
			byFormatTitle: "Entries by Event Format",
			chartSeries: "Entries",
			colEvent: "Event",
			colCity: "City",
			colTotal: "Total",
			colAccepted: "Accepted",
			colRejected: "Rejected",
			colPending: "Pending"
		},
		admin: {
			guestTitle: "Portal Owner Console",
			guestDesc: "Restricted to the portal owner (staff provisioning, role management, catalog moderation, and score audit log).",
			claimBtn: "Sign In as Portal Owner",
			title: "Portal Administration",
			subtitle: "Staff account provisioning, role management (except owner), catalog moderation, and cross-event score audit.",
			tabUsers: "Users & Roles",
			tabCatalog: "Catalog Moderation",
			tabAudit: "Score Audit",
			createTitle: "Create Staff Account",
			createSubtitle: "Provision accounts for administrators, organizers, and judges.",
			nameLabel: "Full Name *",
			namePlaceholder: "Alex Sokolov",
			emailLabel: "Email *",
			passLabel: "Password (6+ chars) *",
			roleLabel: "Portal Role *",
			eventScopeLabel: "Assign to Event (optional)",
			globalOnlyOpt: "Portal-wide only (not bound to one event)",
			createBtn: "Create Account",
			creatingBtn: "Creating...",
			roleOptParticipant: "Participant",
			roleOptOrganizer: "Organizer",
			roleOptAdmin: "Event Administrator",
			roleOptJudge: "Judge / Secretary",
			roleOptObserver: "Observer",
			colUser: "User",
			colRole: "Role",
			colTwoFa: "2FA",
			colStatus: "Status",
			colAction: "Action",
			twoFaOn: "On",
			twoFaOff: "Off",
			ownerProtected: "Portal Owner (protected)",
			msgUserCreated: "Account created:",
			msgRoleUpdated: "User role updated",
			banned: "Banned",
			active: "Active",
			unbanBtn: "Unban",
			banBtn: "Ban",
			colEvent: "Event",
			colFormatCity: "Format · City",
			colCatalogStatus: "Catalog Status",
			colModeration: "Moderation",
			published: "Published",
			hidden: "Hidden",
			cancelled: "Cancelled",
			showInCatalog: "Publish",
			hideFromCatalog: "Hide",
			cancelEventBtn: "Cancel",
			deleteEventBtn: "Delete",
			colTime: "Time",
			colActor: "Actor",
			colWhatDone: "What Was Done",
			colDiff: "Before → After",
			auditResultCreate: "Stage score recorded",
			auditResultUpdate: "Stage score updated",
			auditAdjustCreate: "Manual override applied",
			auditAdjustUpdate: "Manual override updated",
			auditRuleCreate: "Season scoring rule saved",
			auditOtherChange: "Protocol update",
			auditEmptyBefore: "None",
			auditScoreWord: "Score",
			auditPlaceWord: "Place",
			auditNoteWord: "note",
			auditStageWord: "Stage",
			auditParticipantWord: "Participant",
			auditTeamWord: "Team",
			auditVersionWord: "Version",
			auditModeSum: "Sum of stages",
			auditModeAvg: "Average score",
			auditModeBestN: "Best N stages",
			auditModeDropWorst: "Drop worst stage",
			auditModeFormula: "Custom formula"
		},
		invite: {
			checking: "Checking invitation...",
			invalidLink: "Invalid invitation link",
			badge: "Team Invitation",
			teamPrefix: "Team",
			eventLabel: "Event:",
			captainLabel: "Team Captain:",
			rosterLabel: "Roster:",
			validUntil: "Valid until",
			cannotJoin: "Cannot join:",
			applyToTeam: "Apply to Join Team",
			acceptDirect: "Accept Invite Now",
			acceptError: "Failed to accept invitation"
		},
		setup: {
			lockedTitle: "PostgreSQL Database Connected",
			lockedDesc: "Setup wizard is locked for security. Connection settings are stored in .env on the server.",
			backToPortal: "Go to PlaceFest Portal",
			title: "PlaceFest Setup",
			subtitle: "Enter your PostgreSQL database credentials — tables and dictionaries will be created automatically.",
			returnPortal: "Return to Portal",
			step1Title: "1. PostgreSQL 14.15 Connection",
			step1Desc: "Find credentials in your hosting panel → Databases → PostgreSQL",
			hostLabel: "Database Host",
			hostHint: "On Sprinthost when app & DB share an account, host is usually localhost",
			portLabel: "Port",
			dbLabel: "Database Name",
			userLabel: "DB Username",
			passLabel: "DB Password",
			passPlaceholder: "PostgreSQL password",
			sslLabel: "Use SSL (for external DB servers only)",
			testingBtn: "Testing connection...",
			testBtn: "Test DB Connection",
			step2Title: "2. Portal Owner Account",
			step2Desc: "This account receives full administrative, moderation, and analytics permissions",
			ownerName: "Name",
			ownerEmail: "Login Email",
			ownerPass: "Password (6+ chars)",
			includeDemoTitle: "Load demo events and test profiles",
			includeDemoDesc: "Creates 5 sample events for testing. Uncheck for a clean database with only country and plate dictionaries.",
			footerHint: "Credentials will be saved to .env, PostgreSQL tables created, and this installer locked automatically.",
			installingBtn: "Creating tables & configuring...",
			installBtn: "Install & Launch PlaceFest"
		},
		pwa: {
			appShort: "App",
			installApp: "Install App",
			iosBtn: "Add to Home Screen",
			iosTitle: "Install on iPhone / iPad",
			iosStep1: "1. Tap the Share button in Safari bottom bar.",
			iosStep2: "2. Choose Add to Home Screen.",
			gotIt: "Got it",
			offlineMsg: "Offline mode — showing cached standings and catalog"
		},
		dialog: { closeAria: "Close dialog" },
		lifecycle: {
			stageUpcoming: "Registration opens soon",
			eventUpcoming: "Registration opens soon",
			stageRegistration: "Registration",
			eventRegistration: "Registration",
			stageRegClosed: "Registration Ended",
			eventRegClosed: "Registration Ended",
			stageInProgress: "In Progress",
			eventInProgress: "In Progress",
			stageCompleted: "Completed",
			eventCompleted: "Completed",
			stageCancelled: "Cancelled",
			eventCancelled: "Cancelled",
			regOpensPrefix: "Registration from",
			regClosesPrefix: "to",
			regOpenUntilPrefix: "Registration until",
			regClosedHint: "Registration ended",
			regNotOpenYetHint: "Registration opens soon",
			regForcedOpenBadge: "Force-opened",
			regForcedClosedBadge: "Force-closed",
			regAutoScheduleNote: "Scheduled"
		}
	}
};
// src/i18n/LanguageContext.tsx
var import_jsx_runtime = require_jsx_runtime();
var STORAGE_KEY$1 = "placefest_lang";
var MANUAL_KEY$1 = "placefest_lang_manual";
var SESSION_GEO_KEY = "placefest_geo_lang";
var LanguageContext = (0, import_react.createContext)(null);
function readInitialLocale() {
	try {
		const manual = localStorage.getItem(MANUAL_KEY$1) === "1";
		const saved = localStorage.getItem(STORAGE_KEY$1);
		if (manual && (saved === "en" || saved === "ru")) return {
			lang: saved,
			needsGeoFetch: false,
			hasFastGuess: true
		};
		const geoCached = sessionStorage.getItem(SESSION_GEO_KEY);
		if (geoCached === "en" || geoCached === "ru") return {
			lang: geoCached,
			needsGeoFetch: true,
			hasFastGuess: true
		};
	} catch {}
	return {
		lang: (typeof navigator !== "undefined" ? navigator.language : "ru").toLowerCase().startsWith("ru") ? "ru" : "en",
		needsGeoFetch: true,
		hasFastGuess: false
	};
}
var LanguageProvider = ({ children }) => {
	const initial = (0, import_react.useMemo)(() => readInitialLocale(), []);
	const [lang, setLangState] = (0, import_react.useState)(initial.lang);
	const [ready, setReady] = (0, import_react.useState)(initial.hasFastGuess || !initial.needsGeoFetch);
	const manualOverrideRef = (0, import_react.useRef)(!initial.needsGeoFetch);
	(0, import_react.useEffect)(() => {
		if (!initial.needsGeoFetch) return;
		let active = true;
		const timer = window.setTimeout(() => {
			if (active) setReady(true);
		}, 1100);
		apiRequest("/geo/locale").then((res) => {
			if (!active || manualOverrideRef.current) return;
			const detected = res.lang === "en" ? "en" : "ru";
			try {
				sessionStorage.setItem(SESSION_GEO_KEY, detected);
			} catch {}
			setLangState(detected);
		}).catch(() => {}).finally(() => {
			window.clearTimeout(timer);
			if (active) setReady(true);
		});
		return () => {
			active = false;
			window.clearTimeout(timer);
		};
	}, [initial.needsGeoFetch]);
	(0, import_react.useEffect)(() => {
		document.documentElement.lang = lang;
		document.title = UI_TRANSLATIONS[lang].metaTitle;
	}, [lang]);
	const setLang = (next) => {
		manualOverrideRef.current = true;
		try {
			localStorage.setItem(STORAGE_KEY$1, next);
			localStorage.setItem(MANUAL_KEY$1, "1");
		} catch {}
		setLangState(next);
	};
	const toggleLang = () => {
		setLang(lang === "ru" ? "en" : "ru");
	};
	const value = (0, import_react.useMemo)(() => {
		const t = UI_TRANSLATIONS[lang];
		return {
			lang,
			setLang,
			toggleLang,
			t,
			formatDate: (dateStr) => {
				if (!dateStr) return "—";
				const parts = dateStr.slice(0, 10).split("-");
				if (parts.length !== 3) return dateStr;
				if (lang === "en") return `${[
					"Jan",
					"Feb",
					"Mar",
					"Apr",
					"May",
					"Jun",
					"Jul",
					"Aug",
					"Sep",
					"Oct",
					"Nov",
					"Dec"
				][Number(parts[1]) - 1] || parts[1]} ${Number(parts[2])}, ${parts[0]}`;
				return `${parts[2]}.${parts[1]}.${parts[0]}`;
			},
			getFormatLabel: (format) => FORMAT_LABELS_BY_LANG[lang][format] || format,
			getMetricLabel: (metric) => METRIC_LABELS_BY_LANG[lang][metric] || metric,
			getAppStatusLabel: (status) => APP_STATUS_LABELS_BY_LANG[lang][status] || status,
			getRoleLabel: (role, fallback) => ROLE_LABELS_BY_LANG[lang][role] || fallback || role,
			getFieldTypeLabel: (type) => FIELD_TYPE_LABELS_BY_LANG[lang][type] || type,
			getCountryName: (country) => {
				const iso = (country.iso || "").toUpperCase();
				if (lang === "en") return country.name_en || iso && COUNTRY_NAMES_BY_ISO.en[iso] || country.name_ru || "";
				return country.name_ru || iso && COUNTRY_NAMES_BY_ISO.ru[iso] || "";
			},
			getCityName: (city) => {
				if (lang === "en") return city.city_name_en || city.name_en || city.city_name || city.name_ru || "";
				return city.city_name || city.name_ru || city.city_name_en || city.name_en || "";
			}
		};
	}, [lang]);
	if (!ready) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "min-h-screen bg-background" });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageContext.Provider, {
		value,
		children
	});
};
function useLanguage() {
	const ctx = (0, import_react.useContext)(LanguageContext);
	if (!ctx) throw new Error("useLanguage must be used within a LanguageProvider");
	return ctx;
}
// node_modules/clsx/dist/clsx.mjs
function r(e) {
	var t, f, n = "";
	if ("string" == typeof e || "number" == typeof e) n += e;
	else if ("object" == typeof e) if (Array.isArray(e)) {
		var o = e.length;
		for (t = 0; t < o; t++) e[t] && (f = r(e[t])) && (n && (n += " "), n += f);
	} else for (f in e) e[f] && (n && (n += " "), n += f);
	return n;
}
function clsx() {
	for (var e, t, f = 0, n = "", o = arguments.length; f < o; f++) (e = arguments[f]) && (t = r(e)) && (n && (n += " "), n += t);
	return n;
}
// node_modules/class-variance-authority/dist/index.mjs
/**
* Copyright 2022 Joe Bell. All rights reserved.
*
* This file is licensed to you under the Apache License, Version 2.0
* (the "License"); you may not use this file except in compliance with the
* License. You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
* WARRANTIES OR REPRESENTATIONS OF ANY KIND, either express or implied. See the
* License for the specific language governing permissions and limitations under
* the License.
*/ var falsyToString = (value) => typeof value === "boolean" ? `${value}` : value === 0 ? "0" : value;
var cx = clsx;
var cva = (base, config) => (props) => {
	var _config_compoundVariants;
	if ((config === null || config === void 0 ? void 0 : config.variants) == null) return cx(base, props === null || props === void 0 ? void 0 : props.class, props === null || props === void 0 ? void 0 : props.className);
	const { variants, defaultVariants } = config;
	const getVariantClassNames = Object.keys(variants).map((variant) => {
		const variantProp = props === null || props === void 0 ? void 0 : props[variant];
		const defaultVariantProp = defaultVariants === null || defaultVariants === void 0 ? void 0 : defaultVariants[variant];
		if (variantProp === null) return null;
		const variantKey = falsyToString(variantProp) || falsyToString(defaultVariantProp);
		return variants[variant][variantKey];
	});
	const propsWithoutUndefined = props && Object.entries(props).reduce((acc, param) => {
		let [key, value] = param;
		if (value === void 0) return acc;
		acc[key] = value;
		return acc;
	}, {});
	return cx(base, getVariantClassNames, config === null || config === void 0 ? void 0 : (_config_compoundVariants = config.compoundVariants) === null || _config_compoundVariants === void 0 ? void 0 : _config_compoundVariants.reduce((acc, param) => {
		let { class: cvClass, className: cvClassName, ...compoundVariantOptions } = param;
		return Object.entries(compoundVariantOptions).every((param) => {
			let [key, value] = param;
			return Array.isArray(value) ? value.includes({
				...defaultVariants,
				...propsWithoutUndefined
			}[key]) : {
				...defaultVariants,
				...propsWithoutUndefined
			}[key] === value;
		}) ? [
			...acc,
			cvClass,
			cvClassName
		] : acc;
	}, []), props === null || props === void 0 ? void 0 : props.class, props === null || props === void 0 ? void 0 : props.className);
};
// node_modules/tailwind-merge/dist/bundle-mjs.mjs
/**
* Concatenates two arrays faster than the array spread operator.
*/
var concatArrays = (array1, array2) => {
	const combinedArray = new Array(array1.length + array2.length);
	for (let i = 0; i < array1.length; i++) combinedArray[i] = array1[i];
	for (let i = 0; i < array2.length; i++) combinedArray[array1.length + i] = array2[i];
	return combinedArray;
};
var createClassValidatorObject = (classGroupId, validator) => ({
	classGroupId,
	validator
});
var createClassPartObject = (nextPart = /* @__PURE__ */ new Map(), validators = null, classGroupId) => ({
	nextPart,
	validators,
	classGroupId
});
var CLASS_PART_SEPARATOR = "-";
var EMPTY_CONFLICTS = [];
var ARBITRARY_PROPERTY_PREFIX = "arbitrary..";
var createClassGroupUtils = (config) => {
	const classMap = createClassMap(config);
	const { conflictingClassGroups, conflictingClassGroupModifiers } = config;
	const getClassGroupId = (className) => {
		if (className.startsWith("[") && className.endsWith("]")) return getGroupIdForArbitraryProperty(className);
		const classParts = className.split(CLASS_PART_SEPARATOR);
		return getGroupRecursive(classParts, classParts[0] === "" && classParts.length > 1 ? 1 : 0, classMap);
	};
	const getConflictingClassGroupIds = (classGroupId, hasPostfixModifier) => {
		if (hasPostfixModifier) {
			const modifierConflicts = conflictingClassGroupModifiers[classGroupId];
			const baseConflicts = conflictingClassGroups[classGroupId];
			if (modifierConflicts) {
				if (baseConflicts) return concatArrays(baseConflicts, modifierConflicts);
				return modifierConflicts;
			}
			return baseConflicts || EMPTY_CONFLICTS;
		}
		return conflictingClassGroups[classGroupId] || EMPTY_CONFLICTS;
	};
	return {
		getClassGroupId,
		getConflictingClassGroupIds
	};
};
var getGroupRecursive = (classParts, startIndex, classPartObject) => {
	if (classParts.length - startIndex === 0) return classPartObject.classGroupId;
	const currentClassPart = classParts[startIndex];
	const nextClassPartObject = classPartObject.nextPart.get(currentClassPart);
	if (nextClassPartObject) {
		const result = getGroupRecursive(classParts, startIndex + 1, nextClassPartObject);
		if (result) return result;
	}
	const validators = classPartObject.validators;
	if (validators === null) return;
	const classRest = startIndex === 0 ? classParts.join(CLASS_PART_SEPARATOR) : classParts.slice(startIndex).join(CLASS_PART_SEPARATOR);
	const validatorsLength = validators.length;
	for (let i = 0; i < validatorsLength; i++) {
		const validatorObj = validators[i];
		if (validatorObj.validator(classRest)) return validatorObj.classGroupId;
	}
};
/**
* Get the class group ID for an arbitrary property.
*
* @param className - The class name to get the group ID for. Is expected to be string starting with `[` and ending with `]`.
*/
var getGroupIdForArbitraryProperty = (className) => className.slice(1, -1).indexOf(":") === -1 ? void 0 : (() => {
	const content = className.slice(1, -1);
	const colonIndex = content.indexOf(":");
	const property = content.slice(0, colonIndex);
	return property ? ARBITRARY_PROPERTY_PREFIX + property : void 0;
})();
/**
* Exported for testing only
*/
var createClassMap = (config) => {
	const { theme, classGroups } = config;
	return processClassGroups(classGroups, theme);
};
var processClassGroups = (classGroups, theme) => {
	const classMap = createClassPartObject();
	for (const classGroupId in classGroups) processClassesRecursively(classGroups[classGroupId], classMap, classGroupId, theme);
	return classMap;
};
var processClassesRecursively = (classGroup, classPartObject, classGroupId, theme) => {
	const len = classGroup.length;
	for (let i = 0; i < len; i++) processClassDefinition(classGroup[i], classPartObject, classGroupId, theme);
};
var processClassDefinition = (classDefinition, classPartObject, classGroupId, theme) => {
	if (typeof classDefinition === "string") {
		processStringDefinition(classDefinition, classPartObject, classGroupId);
		return;
	}
	if (typeof classDefinition === "function") {
		processFunctionDefinition(classDefinition, classPartObject, classGroupId, theme);
		return;
	}
	processObjectDefinition(classDefinition, classPartObject, classGroupId, theme);
};
var processStringDefinition = (classDefinition, classPartObject, classGroupId) => {
	const classPartObjectToEdit = classDefinition === "" ? classPartObject : getPart(classPartObject, classDefinition);
	classPartObjectToEdit.classGroupId = classGroupId;
};
var processFunctionDefinition = (classDefinition, classPartObject, classGroupId, theme) => {
	if (isThemeGetter(classDefinition)) {
		processClassesRecursively(classDefinition(theme), classPartObject, classGroupId, theme);
		return;
	}
	if (classPartObject.validators === null) classPartObject.validators = [];
	classPartObject.validators.push(createClassValidatorObject(classGroupId, classDefinition));
};
var processObjectDefinition = (classDefinition, classPartObject, classGroupId, theme) => {
	const entries = Object.entries(classDefinition);
	const len = entries.length;
	for (let i = 0; i < len; i++) {
		const [key, value] = entries[i];
		processClassesRecursively(value, getPart(classPartObject, key), classGroupId, theme);
	}
};
var getPart = (classPartObject, path) => {
	let current = classPartObject;
	const parts = path.split(CLASS_PART_SEPARATOR);
	const len = parts.length;
	for (let i = 0; i < len; i++) {
		const part = parts[i];
		let next = current.nextPart.get(part);
		if (!next) {
			next = createClassPartObject();
			current.nextPart.set(part, next);
		}
		current = next;
	}
	return current;
};
var isThemeGetter = (func) => "isThemeGetter" in func && func.isThemeGetter === true;
var createLruCache = (maxCacheSize) => {
	if (maxCacheSize < 1) return {
		get: () => void 0,
		set: () => {}
	};
	let cacheSize = 0;
	let cache = Object.create(null);
	let previousCache = Object.create(null);
	const update = (key, value) => {
		cache[key] = value;
		cacheSize++;
		if (cacheSize > maxCacheSize) {
			cacheSize = 0;
			previousCache = cache;
			cache = Object.create(null);
		}
	};
	return {
		get(key) {
			let value = cache[key];
			if (value !== void 0) return value;
			if ((value = previousCache[key]) !== void 0) {
				update(key, value);
				return value;
			}
		},
		set(key, value) {
			if (key in cache) cache[key] = value;
			else update(key, value);
		}
	};
};
var IMPORTANT_MODIFIER = "!";
var MODIFIER_SEPARATOR = ":";
var EMPTY_MODIFIERS = [];
var createResultObject = (modifiers, hasImportantModifier, baseClassName, maybePostfixModifierPosition, isExternal) => ({
	modifiers,
	hasImportantModifier,
	baseClassName,
	maybePostfixModifierPosition,
	isExternal
});
var createParseClassName = (config) => {
	const { prefix, experimentalParseClassName } = config;
	/**
	* Parse class name into parts.
	*
	* Inspired by `splitAtTopLevelOnly` used in Tailwind CSS
	* @see https://github.com/tailwindlabs/tailwindcss/blob/v3.2.2/src/util/splitAtTopLevelOnly.js
	*/
	let parseClassName = (className) => {
		const modifiers = [];
		let bracketDepth = 0;
		let parenDepth = 0;
		let modifierStart = 0;
		let postfixModifierPosition;
		const len = className.length;
		for (let index = 0; index < len; index++) {
			const currentCharacter = className[index];
			if (bracketDepth === 0 && parenDepth === 0) {
				if (currentCharacter === MODIFIER_SEPARATOR) {
					modifiers.push(className.slice(modifierStart, index));
					modifierStart = index + 1;
					continue;
				}
				if (currentCharacter === "/") {
					postfixModifierPosition = index;
					continue;
				}
			}
			if (currentCharacter === "[") bracketDepth++;
			else if (currentCharacter === "]") bracketDepth--;
			else if (currentCharacter === "(") parenDepth++;
			else if (currentCharacter === ")") parenDepth--;
			else if (currentCharacter === "\\") index++;
			else if (currentCharacter === "\"" || currentCharacter === "'") while (++index < len) {
				const quotedCharacter = className[index];
				if (quotedCharacter === "\\") index++;
				else if (quotedCharacter === currentCharacter) break;
			}
		}
		const baseClassNameWithImportantModifier = modifiers.length === 0 ? className : className.slice(modifierStart);
		let baseClassName = baseClassNameWithImportantModifier;
		let hasImportantModifier = false;
		if (baseClassNameWithImportantModifier.endsWith(IMPORTANT_MODIFIER)) {
			baseClassName = baseClassNameWithImportantModifier.slice(0, -1);
			hasImportantModifier = true;
		} else if (baseClassNameWithImportantModifier.startsWith(IMPORTANT_MODIFIER)) {
			baseClassName = baseClassNameWithImportantModifier.slice(1);
			hasImportantModifier = true;
		}
		const importantModifierOffset = hasImportantModifier && baseClassNameWithImportantModifier.startsWith(IMPORTANT_MODIFIER) ? 1 : 0;
		const maybePostfixModifierPosition = postfixModifierPosition && postfixModifierPosition > modifierStart ? postfixModifierPosition - modifierStart - importantModifierOffset : void 0;
		return createResultObject(modifiers, hasImportantModifier, baseClassName, maybePostfixModifierPosition);
	};
	if (prefix) {
		const fullPrefix = prefix + MODIFIER_SEPARATOR;
		const parseClassNameOriginal = parseClassName;
		parseClassName = (className) => className.startsWith(fullPrefix) ? parseClassNameOriginal(className.slice(fullPrefix.length)) : createResultObject(EMPTY_MODIFIERS, false, className, void 0, true);
	}
	if (experimentalParseClassName) {
		const parseClassNameOriginal = parseClassName;
		parseClassName = (className) => experimentalParseClassName({
			className,
			parseClassName: parseClassNameOriginal
		});
	}
	return parseClassName;
};
/**
* Sorts modifiers according to following schema:
* - Predefined modifiers are sorted alphabetically
* - When an arbitrary variant appears, it must be preserved which modifiers are before and after it
*/
var createSortModifiers = (config) => {
	const modifierWeights = /* @__PURE__ */ new Map();
	config.orderSensitiveModifiers.forEach((mod, index) => {
		modifierWeights.set(mod, 1e6 + index);
	});
	return (modifiers) => {
		const result = [];
		let currentSegment = [];
		for (let i = 0; i < modifiers.length; i++) {
			const modifier = modifiers[i];
			const isArbitrary = modifier[0] === "[";
			const isOrderSensitive = modifierWeights.has(modifier);
			if (isArbitrary || isOrderSensitive) {
				if (currentSegment.length > 0) {
					currentSegment.sort();
					result.push(...currentSegment);
					currentSegment = [];
				}
				result.push(modifier);
			} else currentSegment.push(modifier);
		}
		if (currentSegment.length > 0) {
			currentSegment.sort();
			result.push(...currentSegment);
		}
		return result;
	};
};
var createConfigUtils = (config) => ({
	cache: createLruCache(config.cacheSize),
	parseClassName: createParseClassName(config),
	sortModifiers: createSortModifiers(config),
	postfixLookupClassGroupIds: createPostfixLookupClassGroupIds(config),
	...createClassGroupUtils(config)
});
var createPostfixLookupClassGroupIds = (config) => {
	const lookup = Object.create(null);
	const classGroupIds = config.postfixLookupClassGroups;
	if (classGroupIds) for (let i = 0; i < classGroupIds.length; i++) lookup[classGroupIds[i]] = true;
	return lookup;
};
var SPLIT_CLASSES_REGEX = /\s+/;
var mergeClassList = (classList, configUtils) => {
	const { parseClassName, getClassGroupId, getConflictingClassGroupIds, sortModifiers, postfixLookupClassGroupIds } = configUtils;
	/**
	* Set of classGroupIds in following format:
	* `{importantModifier}{variantModifiers}{classGroupId}`
	* @example 'float'
	* @example 'hover:focus:bg-color'
	* @example 'md:!pr'
	*/
	const classGroupsInConflict = [];
	const classNames = classList.trim().split(SPLIT_CLASSES_REGEX);
	let result = "";
	for (let index = classNames.length - 1; index >= 0; index -= 1) {
		const originalClassName = classNames[index];
		const { isExternal, modifiers, hasImportantModifier, baseClassName, maybePostfixModifierPosition } = parseClassName(originalClassName);
		if (isExternal) {
			result = originalClassName + (result.length > 0 ? " " + result : result);
			continue;
		}
		let hasPostfixModifier = !!maybePostfixModifierPosition;
		let classGroupId;
		if (hasPostfixModifier) {
			classGroupId = getClassGroupId(baseClassName.substring(0, maybePostfixModifierPosition));
			const classGroupIdWithPostfix = classGroupId && postfixLookupClassGroupIds[classGroupId] ? getClassGroupId(baseClassName) : void 0;
			if (classGroupIdWithPostfix && classGroupIdWithPostfix !== classGroupId) {
				classGroupId = classGroupIdWithPostfix;
				hasPostfixModifier = false;
			}
		} else classGroupId = getClassGroupId(baseClassName);
		if (!classGroupId) {
			if (!hasPostfixModifier) {
				result = originalClassName + (result.length > 0 ? " " + result : result);
				continue;
			}
			classGroupId = getClassGroupId(baseClassName);
			if (!classGroupId) {
				result = originalClassName + (result.length > 0 ? " " + result : result);
				continue;
			}
			hasPostfixModifier = false;
		}
		const variantModifier = modifiers.length === 0 ? "" : modifiers.length === 1 ? modifiers[0] : sortModifiers(modifiers).join(":");
		const modifierId = hasImportantModifier ? variantModifier + IMPORTANT_MODIFIER : variantModifier;
		const classId = modifierId + classGroupId;
		if (classGroupsInConflict.indexOf(classId) > -1) continue;
		classGroupsInConflict.push(classId);
		const conflictGroups = getConflictingClassGroupIds(classGroupId, hasPostfixModifier);
		for (let i = 0; i < conflictGroups.length; ++i) {
			const group = conflictGroups[i];
			classGroupsInConflict.push(modifierId + group);
		}
		result = originalClassName + (result.length > 0 ? " " + result : result);
	}
	return result;
};
/**
* The code in this file is copied from https://github.com/lukeed/clsx and modified to suit the needs of tailwind-merge better.
*
* Specifically:
* - Runtime code from https://github.com/lukeed/clsx/blob/v1.2.1/src/index.js
* - TypeScript types from https://github.com/lukeed/clsx/blob/v1.2.1/clsx.d.ts
*
* Original code has MIT license: Copyright (c) Luke Edwards <luke.edwards05@gmail.com> (lukeed.com)
*/
var twJoin = (...classLists) => {
	let index = 0;
	let argument;
	let resolvedValue;
	let string = "";
	while (index < classLists.length) if (argument = classLists[index++]) {
		if (resolvedValue = toValue(argument)) {
			string && (string += " ");
			string += resolvedValue;
		}
	}
	return string;
};
var toValue = (mix) => {
	if (typeof mix === "string") return mix;
	let resolvedValue;
	let string = "";
	for (let k = 0; k < mix.length; k++) if (mix[k]) {
		if (resolvedValue = toValue(mix[k])) {
			string && (string += " ");
			string += resolvedValue;
		}
	}
	return string;
};
var createTailwindMerge = (createConfigFirst, ...createConfigRest) => {
	let configUtils;
	let cacheGet;
	let cacheSet;
	let functionToCall;
	const initTailwindMerge = (classList) => {
		configUtils = createConfigUtils(createConfigRest.reduce((previousConfig, createConfigCurrent) => createConfigCurrent(previousConfig), createConfigFirst()));
		cacheGet = configUtils.cache.get;
		cacheSet = configUtils.cache.set;
		functionToCall = tailwindMerge;
		return tailwindMerge(classList);
	};
	const tailwindMerge = (classList) => {
		const cachedResult = cacheGet(classList);
		if (cachedResult) return cachedResult;
		const result = mergeClassList(classList, configUtils);
		cacheSet(classList, result);
		return result;
	};
	functionToCall = initTailwindMerge;
	return (...args) => functionToCall(twJoin(...args));
};
var fallbackThemeArr = [];
var fromTheme = (key) => {
	const themeGetter = (theme) => theme[key] || fallbackThemeArr;
	themeGetter.isThemeGetter = true;
	themeGetter.themeKey = key;
	return themeGetter;
};
var arbitraryValueRegex = /^\[(?:(\w[\w-]*):)?(.+)\]$/i;
var arbitraryVariableRegex = /^\((?:(\w[\w-]*):)?(.+)\)$/i;
var fractionRegex = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/;
var tshirtUnitRegex = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/;
var lengthUnitRegex = /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|Q|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^--spacing\(.+\)|^0$/;
var fontRelativeLengthRegex = /^[+-]?(?:\d*\.)?\d+(?:[eE][+-]?\d+)?(?:r?ic|r(?:cap|ch|ex))$/;
var colorFunctionRegex = /^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix|color|light-dark|contrast-color|device-cmyk|--alpha)\(.+\)$/i;
var maskPositionRegex = /^(?:_*[+-]?(?:\d|\.\d)|[\w-]+\(|_*(?:inherit|initial|revert(?:-layer)?|unset)_*$)/i;
var shadowRegex = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/;
var imageRegex = /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/;
var isFraction = (value) => fractionRegex.test(value);
var isNumber = (value) => !!value && !Number.isNaN(Number(value));
var isInteger = (value) => !!value && Number.isInteger(Number(value));
var isPercent = (value) => value.endsWith("%") && isNumber(value.slice(0, -1));
var isTshirtSize = (value) => tshirtUnitRegex.test(value);
var isAny = () => true;
var isLengthOnly = (value) => (lengthUnitRegex.test(value) || fontRelativeLengthRegex.test(value)) && !colorFunctionRegex.test(value);
var isMaskPosition = (value) => maskPositionRegex.test(value) && !colorFunctionRegex.test(value);
var isNever = () => false;
var isShadow = (value) => shadowRegex.test(value);
var isImage = (value) => imageRegex.test(value);
var isAnyNonArbitrary = (value) => !isArbitraryValue(value) && !isArbitraryVariable(value);
var isNamedContainerQuery = (value) => value.startsWith("@container") && (value[10] === "/" && value[11] !== void 0 || value[11] === "s" && value[16] !== void 0 && value.startsWith("-size/", 10) || value[11] === "n" && value[18] !== void 0 && value.startsWith("-normal/", 10));
var isArbitrarySize = (value) => getIsArbitraryValue(value, isLabelSize, isNever);
var isArbitraryValue = (value) => arbitraryValueRegex.test(value);
var isArbitraryLength = (value) => getIsArbitraryValue(value, isLabelLength, isLengthOnly);
var isArbitraryMaskPosition = (value) => getIsArbitraryValue(value, isLabelMaskPosition, isMaskPosition);
var isArbitraryNumber = (value) => getIsArbitraryValue(value, isLabelNumber, isNumber);
var isArbitraryWeight = (value) => getIsArbitraryValue(value, isLabelWeight, isAny);
var isArbitraryFamilyName = (value) => getIsArbitraryValue(value, isLabelFamilyName, isNever);
var isArbitraryPosition = (value) => getIsArbitraryValue(value, isLabelPosition, isNever);
var isArbitraryImage = (value) => getIsArbitraryValue(value, isLabelImage, isImage);
var isArbitraryShadow = (value) => getIsArbitraryValue(value, isLabelShadow, isShadow);
var isArbitraryVariable = (value) => arbitraryVariableRegex.test(value);
var isArbitraryVariableLength = (value) => getIsArbitraryVariable(value, isLabelLength);
var isArbitraryVariableMaskPosition = (value) => getIsArbitraryVariable(value, isLabelMaskPosition, true);
var isArbitraryVariableFamilyName = (value) => getIsArbitraryVariable(value, isLabelFamilyName);
var isArbitraryVariablePosition = (value) => getIsArbitraryVariable(value, isLabelPosition);
var isArbitraryVariableSize = (value) => getIsArbitraryVariable(value, isLabelSize);
var isArbitraryVariableImage = (value) => getIsArbitraryVariable(value, isLabelImage);
var isArbitraryVariableShadow = (value) => getIsArbitraryVariable(value, isLabelShadow, true);
var isArbitraryVariableWeight = (value) => getIsArbitraryVariable(value, isLabelWeight, true);
var getIsArbitraryValue = (value, testLabel, testValue) => {
	const result = arbitraryValueRegex.exec(value);
	if (result) {
		if (result[1]) return testLabel(result[1]);
		return testValue(result[2]);
	}
	return false;
};
var getIsArbitraryVariable = (value, testLabel, shouldMatchNoLabel = false) => {
	const result = arbitraryVariableRegex.exec(value);
	if (result) {
		if (result[1]) return testLabel(result[1]);
		return shouldMatchNoLabel;
	}
	return false;
};
var isLabelPosition = (label) => label === "position" || label === "percentage";
var isLabelImage = (label) => label === "image" || label === "url";
var isLabelSize = (label) => label === "length" || label === "size" || label === "bg-size";
var isLabelLength = (label) => label === "length";
var isLabelMaskPosition = (label) => label !== "color";
var isLabelNumber = (label) => label === "number";
var isLabelFamilyName = (label) => label === "family-name";
var isLabelWeight = (label) => label === "number" || label === "weight";
var isLabelShadow = (label) => label === "shadow";
var getDefaultConfig = () => {
	/**
	* Theme getters for theme variable namespaces
	* @see https://tailwindcss.com/docs/theme#theme-variable-namespaces
	*/
	const themeColor = fromTheme("color");
	const themeFont = fromTheme("font");
	const themeText = fromTheme("text");
	const themeFontWeight = fromTheme("font-weight");
	const themeTracking = fromTheme("tracking");
	const themeLeading = fromTheme("leading");
	const themeBreakpoint = fromTheme("breakpoint");
	const themeContainer = fromTheme("container");
	const themeSpacing = fromTheme("spacing");
	const themeRadius = fromTheme("radius");
	const themeShadow = fromTheme("shadow");
	const themeInsetShadow = fromTheme("inset-shadow");
	const themeTextShadow = fromTheme("text-shadow");
	const themeDropShadow = fromTheme("drop-shadow");
	const themeBlur = fromTheme("blur");
	const themePerspective = fromTheme("perspective");
	const themeAspect = fromTheme("aspect");
	const themeEase = fromTheme("ease");
	const themeAnimate = fromTheme("animate");
	/**
	* Helpers to avoid repeating the same scales
	*
	* We use functions that create a new array every time they're called instead of static arrays.
	* This ensures that users who modify any scale by mutating the array (e.g. with `array.push(element)`) don't accidentally mutate arrays in other parts of the config.
	*/
	const scaleBreak = () => [
		"auto",
		"avoid",
		"all",
		"avoid-page",
		"page",
		"left",
		"right",
		"column"
	];
	const scalePosition = () => [
		"center",
		"top",
		"bottom",
		"left",
		"right",
		"top-left",
		"left-top",
		"top-right",
		"right-top",
		"bottom-right",
		"right-bottom",
		"bottom-left",
		"left-bottom"
	];
	const scalePositionWithArbitrary = () => [
		...scalePosition(),
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleOverflow = () => [
		"auto",
		"hidden",
		"clip",
		"visible",
		"scroll"
	];
	const scaleOverscroll = () => [
		"auto",
		"contain",
		"none"
	];
	const scaleUnambiguousSpacing = () => [
		isArbitraryVariable,
		isArbitraryValue,
		themeSpacing
	];
	const scaleInset = () => [
		isFraction,
		"full",
		"auto",
		...scaleUnambiguousSpacing()
	];
	const scaleGridTemplateColsRows = () => [
		isInteger,
		"none",
		"subgrid",
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleGridColRowStartAndEnd = () => [
		"auto",
		{ span: [
			"full",
			isInteger,
			isArbitraryVariable,
			isArbitraryValue
		] },
		isInteger,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleGridColRowStartOrEnd = () => [
		isInteger,
		"auto",
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleGridAutoColsRows = () => [
		"auto",
		"min",
		"max",
		"fr",
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleAlignPrimaryAxis = () => [
		"start",
		"end",
		"center",
		"between",
		"around",
		"evenly",
		"stretch",
		"baseline",
		"center-safe",
		"end-safe"
	];
	const scaleAlignSecondaryAxis = () => [
		"start",
		"end",
		"center",
		"stretch",
		"center-safe",
		"end-safe"
	];
	const scaleMargin = () => ["auto", ...scaleUnambiguousSpacing()];
	const scaleSizing = () => [
		isFraction,
		"auto",
		"full",
		"dvw",
		"dvh",
		"lvw",
		"lvh",
		"svw",
		"svh",
		"min",
		"max",
		"fit",
		...scaleUnambiguousSpacing()
	];
	const scaleSizingInline = () => [
		themeContainer,
		isFraction,
		"screen",
		"full",
		"dvw",
		"lvw",
		"svw",
		"min",
		"max",
		"fit",
		...scaleUnambiguousSpacing()
	];
	const scaleSizingBlock = () => [
		isFraction,
		"screen",
		"full",
		"lh",
		"dvh",
		"lvh",
		"svh",
		"min",
		"max",
		"fit",
		...scaleUnambiguousSpacing()
	];
	const scaleColor = () => [
		themeColor,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleBgPosition = () => [
		...scalePosition(),
		isArbitraryVariablePosition,
		isArbitraryPosition,
		{ position: [isArbitraryVariable, isArbitraryValue] }
	];
	const scaleBgRepeat = () => ["no-repeat", { repeat: [
		"",
		"x",
		"y",
		"space",
		"round"
	] }];
	const scaleBgSize = () => [
		"auto",
		"cover",
		"contain",
		isArbitraryVariableSize,
		isArbitrarySize,
		{ size: [isArbitraryVariable, isArbitraryValue] }
	];
	const scaleGradientStopPosition = () => [
		isPercent,
		isArbitraryVariableLength,
		isArbitraryLength
	];
	const scaleRadius = () => [
		"",
		"none",
		"full",
		themeRadius,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleBorderWidth = () => [
		"",
		isNumber,
		isArbitraryVariableLength,
		isArbitraryLength
	];
	const scaleLineStyle = () => [
		"solid",
		"dashed",
		"dotted",
		"double"
	];
	const scaleBlendMode = () => [
		"normal",
		"multiply",
		"screen",
		"overlay",
		"darken",
		"lighten",
		"color-dodge",
		"color-burn",
		"hard-light",
		"soft-light",
		"difference",
		"exclusion",
		"hue",
		"saturation",
		"color",
		"luminosity"
	];
	const scaleMaskImagePosition = () => [
		isNumber,
		isPercent,
		isArbitraryVariableMaskPosition,
		isArbitraryMaskPosition
	];
	const scaleBlur = () => [
		"",
		"none",
		themeBlur,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleRotate = () => [
		"none",
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleScale = () => [
		"none",
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleSkew = () => [
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleTranslate = () => [
		isFraction,
		"full",
		...scaleUnambiguousSpacing()
	];
	return {
		cacheSize: 500,
		theme: {
			animate: [
				"spin",
				"ping",
				"pulse",
				"bounce"
			],
			aspect: ["video"],
			blur: [isTshirtSize],
			breakpoint: [isTshirtSize],
			color: [isAny],
			container: [isTshirtSize],
			"drop-shadow": [isTshirtSize],
			ease: [
				"in",
				"out",
				"in-out"
			],
			font: [isAnyNonArbitrary],
			"font-weight": [
				"thin",
				"extralight",
				"light",
				"normal",
				"medium",
				"semibold",
				"bold",
				"extrabold",
				"black"
			],
			"inset-shadow": [isTshirtSize],
			leading: [
				"none",
				"tight",
				"snug",
				"normal",
				"relaxed",
				"loose"
			],
			perspective: [
				"dramatic",
				"near",
				"normal",
				"midrange",
				"distant",
				"none"
			],
			radius: [isTshirtSize],
			shadow: [isTshirtSize],
			spacing: ["px", isNumber],
			text: [isTshirtSize],
			"text-shadow": [isTshirtSize],
			tracking: [
				"tighter",
				"tight",
				"normal",
				"wide",
				"wider",
				"widest"
			]
		},
		classGroups: {
			/**
			* Aspect Ratio
			* @see https://tailwindcss.com/docs/aspect-ratio
			*/
			aspect: [{ aspect: [
				"auto",
				"square",
				isFraction,
				isArbitraryValue,
				isArbitraryVariable,
				themeAspect
			] }],
			/**
			* Container
			* @see https://tailwindcss.com/docs/container
			* @deprecated since Tailwind CSS v4.0.0
			*/
			container: ["container"],
			/**
			* Container Type
			* @see https://tailwindcss.com/docs/responsive-design#container-queries
			*/
			"container-type": [{ "@container": [
				"",
				"normal",
				"size",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Container Name
			* @see https://tailwindcss.com/docs/responsive-design#named-containers
			*/
			"container-named": [isNamedContainerQuery],
			/**
			* Columns
			* @see https://tailwindcss.com/docs/columns
			*/
			columns: [{ columns: [
				isNumber,
				"auto",
				isArbitraryValue,
				isArbitraryVariable,
				themeContainer
			] }],
			/**
			* Break After
			* @see https://tailwindcss.com/docs/break-after
			*/
			"break-after": [{ "break-after": scaleBreak() }],
			/**
			* Break Before
			* @see https://tailwindcss.com/docs/break-before
			*/
			"break-before": [{ "break-before": scaleBreak() }],
			/**
			* Break Inside
			* @see https://tailwindcss.com/docs/break-inside
			*/
			"break-inside": [{ "break-inside": [
				"auto",
				"avoid",
				"avoid-page",
				"avoid-column"
			] }],
			/**
			* Box Decoration Break
			* @see https://tailwindcss.com/docs/box-decoration-break
			*/
			"box-decoration": [{ "box-decoration": ["slice", "clone"] }],
			/**
			* Box Sizing
			* @see https://tailwindcss.com/docs/box-sizing
			*/
			box: [{ box: ["border", "content"] }],
			/**
			* Display
			* @see https://tailwindcss.com/docs/display
			*/
			display: [
				"block",
				"inline-block",
				"inline",
				"flex",
				"inline-flex",
				"table",
				"inline-table",
				"table-caption",
				"table-cell",
				"table-column",
				"table-column-group",
				"table-footer-group",
				"table-header-group",
				"table-row-group",
				"table-row",
				"flow-root",
				"grid",
				"inline-grid",
				"contents",
				"list-item",
				"hidden"
			],
			/**
			* Screen Reader Only
			* @see https://tailwindcss.com/docs/display#screen-reader-only
			*/
			sr: ["sr-only"],
			/**
			* Not Screen Reader Only
			* @see https://tailwindcss.com/docs/display#screen-reader-only
			*/
			"not-sr": ["not-sr-only"],
			/**
			* Floats
			* @see https://tailwindcss.com/docs/float
			*/
			float: [{ float: [
				"right",
				"left",
				"none",
				"start",
				"end"
			] }],
			/**
			* Clear
			* @see https://tailwindcss.com/docs/clear
			*/
			clear: [{ clear: [
				"left",
				"right",
				"both",
				"none",
				"start",
				"end"
			] }],
			/**
			* Isolation
			* @see https://tailwindcss.com/docs/isolation
			*/
			isolation: ["isolate", "isolation-auto"],
			/**
			* Contain
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			contain: [{ contain: [
				"none",
				"content",
				"strict",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Contain Size
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-size": [{ contain: ["size", "inline-size"] }],
			/**
			* Contain Layout
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-layout": ["contain-layout"],
			/**
			* Contain Paint
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-paint": ["contain-paint"],
			/**
			* Contain Style
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-style": ["contain-style"],
			/**
			* Object Fit
			* @see https://tailwindcss.com/docs/object-fit
			*/
			"object-fit": [{ object: [
				"contain",
				"cover",
				"fill",
				"none",
				"scale-down"
			] }],
			/**
			* Object Position
			* @see https://tailwindcss.com/docs/object-position
			*/
			"object-position": [{ object: scalePositionWithArbitrary() }],
			/**
			* Overflow
			* @see https://tailwindcss.com/docs/overflow
			*/
			overflow: [{ overflow: scaleOverflow() }],
			/**
			* Overflow X
			* @see https://tailwindcss.com/docs/overflow
			*/
			"overflow-x": [{ "overflow-x": scaleOverflow() }],
			/**
			* Overflow Y
			* @see https://tailwindcss.com/docs/overflow
			*/
			"overflow-y": [{ "overflow-y": scaleOverflow() }],
			/**
			* Overscroll Behavior
			* @see https://tailwindcss.com/docs/overscroll-behavior
			*/
			overscroll: [{ overscroll: scaleOverscroll() }],
			/**
			* Overscroll Behavior X
			* @see https://tailwindcss.com/docs/overscroll-behavior
			*/
			"overscroll-x": [{ "overscroll-x": scaleOverscroll() }],
			/**
			* Overscroll Behavior Y
			* @see https://tailwindcss.com/docs/overscroll-behavior
			*/
			"overscroll-y": [{ "overscroll-y": scaleOverscroll() }],
			/**
			* Position
			* @see https://tailwindcss.com/docs/position
			*/
			position: [
				"static",
				"fixed",
				"absolute",
				"relative",
				"sticky"
			],
			/**
			* Inset
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			inset: [{ inset: scaleInset() }],
			/**
			* Inset Inline
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-x": [{ "inset-x": scaleInset() }],
			/**
			* Inset Block
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-y": [{ "inset-y": scaleInset() }],
			/**
			* Inset Inline Start
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			* @todo class group will be renamed to `inset-s` in next major release
			*/
			start: [{
				"inset-s": scaleInset(),
				/**
				* @deprecated since Tailwind CSS v4.2.0 in favor of `inset-s-*` utilities.
				* @see https://github.com/tailwindlabs/tailwindcss/pull/19613
				*/
				start: scaleInset()
			}],
			/**
			* Inset Inline End
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			* @todo class group will be renamed to `inset-e` in next major release
			*/
			end: [{
				"inset-e": scaleInset(),
				/**
				* @deprecated since Tailwind CSS v4.2.0 in favor of `inset-e-*` utilities.
				* @see https://github.com/tailwindlabs/tailwindcss/pull/19613
				*/
				end: scaleInset()
			}],
			/**
			* Inset Block Start
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-bs": [{ "inset-bs": scaleInset() }],
			/**
			* Inset Block End
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-be": [{ "inset-be": scaleInset() }],
			/**
			* Top
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			top: [{ top: scaleInset() }],
			/**
			* Right
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			right: [{ right: scaleInset() }],
			/**
			* Bottom
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			bottom: [{ bottom: scaleInset() }],
			/**
			* Left
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			left: [{ left: scaleInset() }],
			/**
			* Visibility
			* @see https://tailwindcss.com/docs/visibility
			*/
			visibility: [
				"visible",
				"invisible",
				"collapse"
			],
			/**
			* Z-Index
			* @see https://tailwindcss.com/docs/z-index
			*/
			z: [{ z: [
				isInteger,
				"auto",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Flex Basis
			* @see https://tailwindcss.com/docs/flex-basis
			*/
			basis: [{ basis: [
				isFraction,
				"full",
				"auto",
				themeContainer,
				...scaleUnambiguousSpacing()
			] }],
			/**
			* Flex Direction
			* @see https://tailwindcss.com/docs/flex-direction
			*/
			"flex-direction": [{ flex: [
				"row",
				"row-reverse",
				"col",
				"col-reverse"
			] }],
			/**
			* Flex Wrap
			* @see https://tailwindcss.com/docs/flex-wrap
			*/
			"flex-wrap": [{ flex: [
				"nowrap",
				"wrap",
				"wrap-reverse"
			] }],
			/**
			* Flex
			* @see https://tailwindcss.com/docs/flex
			*/
			flex: [{ flex: [
				isNumber,
				isFraction,
				"auto",
				"initial",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Flex Grow
			* @see https://tailwindcss.com/docs/flex-grow
			*/
			grow: [{ grow: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Flex Shrink
			* @see https://tailwindcss.com/docs/flex-shrink
			*/
			shrink: [{ shrink: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Order
			* @see https://tailwindcss.com/docs/order
			*/
			order: [{ order: [
				isInteger,
				"first",
				"last",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Grid Template Columns
			* @see https://tailwindcss.com/docs/grid-template-columns
			*/
			"grid-cols": [{ "grid-cols": scaleGridTemplateColsRows() }],
			/**
			* Grid Column Start / End
			* @see https://tailwindcss.com/docs/grid-column
			*/
			"col-start-end": [{ col: scaleGridColRowStartAndEnd() }],
			/**
			* Grid Column Start
			* @see https://tailwindcss.com/docs/grid-column
			*/
			"col-start": [{ "col-start": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Column End
			* @see https://tailwindcss.com/docs/grid-column
			*/
			"col-end": [{ "col-end": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Template Rows
			* @see https://tailwindcss.com/docs/grid-template-rows
			*/
			"grid-rows": [{ "grid-rows": scaleGridTemplateColsRows() }],
			/**
			* Grid Row Start / End
			* @see https://tailwindcss.com/docs/grid-row
			*/
			"row-start-end": [{ row: scaleGridColRowStartAndEnd() }],
			/**
			* Grid Row Start
			* @see https://tailwindcss.com/docs/grid-row
			*/
			"row-start": [{ "row-start": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Row End
			* @see https://tailwindcss.com/docs/grid-row
			*/
			"row-end": [{ "row-end": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Auto Flow
			* @see https://tailwindcss.com/docs/grid-auto-flow
			*/
			"grid-flow": [{ "grid-flow": [
				"row",
				"col",
				"dense",
				"row-dense",
				"col-dense"
			] }],
			/**
			* Grid Auto Columns
			* @see https://tailwindcss.com/docs/grid-auto-columns
			*/
			"auto-cols": [{ "auto-cols": scaleGridAutoColsRows() }],
			/**
			* Grid Auto Rows
			* @see https://tailwindcss.com/docs/grid-auto-rows
			*/
			"auto-rows": [{ "auto-rows": scaleGridAutoColsRows() }],
			/**
			* Gap
			* @see https://tailwindcss.com/docs/gap
			*/
			gap: [{ gap: scaleUnambiguousSpacing() }],
			/**
			* Gap X
			* @see https://tailwindcss.com/docs/gap
			*/
			"gap-x": [{ "gap-x": scaleUnambiguousSpacing() }],
			/**
			* Gap Y
			* @see https://tailwindcss.com/docs/gap
			*/
			"gap-y": [{ "gap-y": scaleUnambiguousSpacing() }],
			/**
			* Justify Content
			* @see https://tailwindcss.com/docs/justify-content
			*/
			"justify-content": [{ justify: [...scaleAlignPrimaryAxis(), "normal"] }],
			/**
			* Justify Items
			* @see https://tailwindcss.com/docs/justify-items
			*/
			"justify-items": [{ "justify-items": [...scaleAlignSecondaryAxis(), "normal"] }],
			/**
			* Justify Self
			* @see https://tailwindcss.com/docs/justify-self
			*/
			"justify-self": [{ "justify-self": ["auto", ...scaleAlignSecondaryAxis()] }],
			/**
			* Align Content
			* @see https://tailwindcss.com/docs/align-content
			*/
			"align-content": [{ content: ["normal", ...scaleAlignPrimaryAxis()] }],
			/**
			* Align Items
			* @see https://tailwindcss.com/docs/align-items
			*/
			"align-items": [{ items: [...scaleAlignSecondaryAxis(), { baseline: ["", "last"] }] }],
			/**
			* Align Self
			* @see https://tailwindcss.com/docs/align-self
			*/
			"align-self": [{ self: [
				"auto",
				...scaleAlignSecondaryAxis(),
				{ baseline: ["", "last"] }
			] }],
			/**
			* Place Content
			* @see https://tailwindcss.com/docs/place-content
			*/
			"place-content": [{ "place-content": scaleAlignPrimaryAxis() }],
			/**
			* Place Items
			* @see https://tailwindcss.com/docs/place-items
			*/
			"place-items": [{ "place-items": [...scaleAlignSecondaryAxis(), "baseline"] }],
			/**
			* Place Self
			* @see https://tailwindcss.com/docs/place-self
			*/
			"place-self": [{ "place-self": ["auto", ...scaleAlignSecondaryAxis()] }],
			/**
			* Padding
			* @see https://tailwindcss.com/docs/padding
			*/
			p: [{ p: scaleUnambiguousSpacing() }],
			/**
			* Padding Inline
			* @see https://tailwindcss.com/docs/padding
			*/
			px: [{ px: scaleUnambiguousSpacing() }],
			/**
			* Padding Block
			* @see https://tailwindcss.com/docs/padding
			*/
			py: [{ py: scaleUnambiguousSpacing() }],
			/**
			* Padding Inline Start
			* @see https://tailwindcss.com/docs/padding
			*/
			ps: [{ ps: scaleUnambiguousSpacing() }],
			/**
			* Padding Inline End
			* @see https://tailwindcss.com/docs/padding
			*/
			pe: [{ pe: scaleUnambiguousSpacing() }],
			/**
			* Padding Block Start
			* @see https://tailwindcss.com/docs/padding
			*/
			pbs: [{ pbs: scaleUnambiguousSpacing() }],
			/**
			* Padding Block End
			* @see https://tailwindcss.com/docs/padding
			*/
			pbe: [{ pbe: scaleUnambiguousSpacing() }],
			/**
			* Padding Top
			* @see https://tailwindcss.com/docs/padding
			*/
			pt: [{ pt: scaleUnambiguousSpacing() }],
			/**
			* Padding Right
			* @see https://tailwindcss.com/docs/padding
			*/
			pr: [{ pr: scaleUnambiguousSpacing() }],
			/**
			* Padding Bottom
			* @see https://tailwindcss.com/docs/padding
			*/
			pb: [{ pb: scaleUnambiguousSpacing() }],
			/**
			* Padding Left
			* @see https://tailwindcss.com/docs/padding
			*/
			pl: [{ pl: scaleUnambiguousSpacing() }],
			/**
			* Margin
			* @see https://tailwindcss.com/docs/margin
			*/
			m: [{ m: scaleMargin() }],
			/**
			* Margin Inline
			* @see https://tailwindcss.com/docs/margin
			*/
			mx: [{ mx: scaleMargin() }],
			/**
			* Margin Block
			* @see https://tailwindcss.com/docs/margin
			*/
			my: [{ my: scaleMargin() }],
			/**
			* Margin Inline Start
			* @see https://tailwindcss.com/docs/margin
			*/
			ms: [{ ms: scaleMargin() }],
			/**
			* Margin Inline End
			* @see https://tailwindcss.com/docs/margin
			*/
			me: [{ me: scaleMargin() }],
			/**
			* Margin Block Start
			* @see https://tailwindcss.com/docs/margin
			*/
			mbs: [{ mbs: scaleMargin() }],
			/**
			* Margin Block End
			* @see https://tailwindcss.com/docs/margin
			*/
			mbe: [{ mbe: scaleMargin() }],
			/**
			* Margin Top
			* @see https://tailwindcss.com/docs/margin
			*/
			mt: [{ mt: scaleMargin() }],
			/**
			* Margin Right
			* @see https://tailwindcss.com/docs/margin
			*/
			mr: [{ mr: scaleMargin() }],
			/**
			* Margin Bottom
			* @see https://tailwindcss.com/docs/margin
			*/
			mb: [{ mb: scaleMargin() }],
			/**
			* Margin Left
			* @see https://tailwindcss.com/docs/margin
			*/
			ml: [{ ml: scaleMargin() }],
			/**
			* Space Between X
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-x": [{ "space-x": scaleUnambiguousSpacing() }],
			/**
			* Space Between X Reverse
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-x-reverse": ["space-x-reverse"],
			/**
			* Space Between Y
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-y": [{ "space-y": scaleUnambiguousSpacing() }],
			/**
			* Space Between Y Reverse
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-y-reverse": ["space-y-reverse"],
			/**
			* Size
			* @see https://tailwindcss.com/docs/width#setting-both-width-and-height
			*/
			size: [{ size: scaleSizing() }],
			/**
			* Inline Size
			* @see https://tailwindcss.com/docs/inline-size
			*/
			"inline-size": [{ inline: ["auto", ...scaleSizingInline()] }],
			/**
			* Min-Inline Size
			* @see https://tailwindcss.com/docs/min-inline-size
			*/
			"min-inline-size": [{ "min-inline": ["auto", ...scaleSizingInline()] }],
			/**
			* Max-Inline Size
			* @see https://tailwindcss.com/docs/max-inline-size
			*/
			"max-inline-size": [{ "max-inline": ["none", ...scaleSizingInline()] }],
			/**
			* Block Size
			* @see https://tailwindcss.com/docs/block-size
			*/
			"block-size": [{ block: ["auto", ...scaleSizingBlock()] }],
			/**
			* Min-Block Size
			* @see https://tailwindcss.com/docs/min-block-size
			*/
			"min-block-size": [{ "min-block": ["auto", ...scaleSizingBlock()] }],
			/**
			* Max-Block Size
			* @see https://tailwindcss.com/docs/max-block-size
			*/
			"max-block-size": [{ "max-block": ["none", ...scaleSizingBlock()] }],
			/**
			* Width
			* @see https://tailwindcss.com/docs/width
			*/
			w: [{ w: [
				themeContainer,
				"screen",
				...scaleSizing()
			] }],
			/**
			* Min-Width
			* @see https://tailwindcss.com/docs/min-width
			*/
			"min-w": [{ "min-w": [
				themeContainer,
				"screen",
				"none",
				...scaleSizing()
			] }],
			/**
			* Max-Width
			* @see https://tailwindcss.com/docs/max-width
			*/
			"max-w": [{ "max-w": [
				themeContainer,
				"screen",
				"none",
				"prose",
				{ screen: [themeBreakpoint] },
				...scaleSizing()
			] }],
			/**
			* Height
			* @see https://tailwindcss.com/docs/height
			*/
			h: [{ h: [
				"screen",
				"lh",
				...scaleSizing()
			] }],
			/**
			* Min-Height
			* @see https://tailwindcss.com/docs/min-height
			*/
			"min-h": [{ "min-h": [
				"screen",
				"lh",
				"none",
				...scaleSizing()
			] }],
			/**
			* Max-Height
			* @see https://tailwindcss.com/docs/max-height
			*/
			"max-h": [{ "max-h": [
				"screen",
				"lh",
				"none",
				...scaleSizing()
			] }],
			/**
			* Font Size
			* @see https://tailwindcss.com/docs/font-size
			*/
			"font-size": [{ text: [
				"base",
				themeText,
				isArbitraryVariableLength,
				isArbitraryLength
			] }],
			/**
			* Font Smoothing
			* @see https://tailwindcss.com/docs/font-smoothing
			*/
			"font-smoothing": ["antialiased", "subpixel-antialiased"],
			/**
			* Font Style
			* @see https://tailwindcss.com/docs/font-style
			*/
			"font-style": ["italic", "not-italic"],
			/**
			* Font Weight
			* @see https://tailwindcss.com/docs/font-weight
			*/
			"font-weight": [{ font: [
				themeFontWeight,
				isArbitraryVariableWeight,
				isArbitraryWeight
			] }],
			/**
			* Font Stretch
			* @see https://tailwindcss.com/docs/font-stretch
			*/
			"font-stretch": [{ "font-stretch": [
				"ultra-condensed",
				"extra-condensed",
				"condensed",
				"semi-condensed",
				"normal",
				"semi-expanded",
				"expanded",
				"extra-expanded",
				"ultra-expanded",
				isPercent,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Font Family
			* @see https://tailwindcss.com/docs/font-family
			*/
			"font-family": [{ font: [
				isArbitraryVariableFamilyName,
				isArbitraryFamilyName,
				themeFont
			] }],
			/**
			* Font Feature Settings
			* @see https://tailwindcss.com/docs/font-feature-settings
			*/
			"font-features": [{ "font-features": [isArbitraryVariable, isArbitraryValue] }],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-normal": ["normal-nums"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-ordinal": ["ordinal"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-slashed-zero": ["slashed-zero"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-figure": ["lining-nums", "oldstyle-nums"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-spacing": ["proportional-nums", "tabular-nums"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-fraction": ["diagonal-fractions", "stacked-fractions"],
			/**
			* Letter Spacing
			* @see https://tailwindcss.com/docs/letter-spacing
			*/
			tracking: [{ tracking: [
				themeTracking,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Line Clamp
			* @see https://tailwindcss.com/docs/line-clamp
			*/
			"line-clamp": [{ "line-clamp": [
				isNumber,
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Line Height
			* @see https://tailwindcss.com/docs/line-height
			*/
			leading: [{ leading: [
				"none",
				themeLeading,
				...scaleUnambiguousSpacing()
			] }],
			/**
			* List Style Image
			* @see https://tailwindcss.com/docs/list-style-image
			*/
			"list-image": [{ "list-image": [
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* List Style Position
			* @see https://tailwindcss.com/docs/list-style-position
			*/
			"list-style-position": [{ list: ["inside", "outside"] }],
			/**
			* List Style Type
			* @see https://tailwindcss.com/docs/list-style-type
			*/
			"list-style-type": [{ list: [
				"disc",
				"decimal",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Text Alignment
			* @see https://tailwindcss.com/docs/text-align
			*/
			"text-alignment": [{ text: [
				"left",
				"center",
				"right",
				"justify",
				"start",
				"end"
			] }],
			/**
			* Placeholder Color
			* @deprecated since Tailwind CSS v3.0.0
			* @see https://v3.tailwindcss.com/docs/placeholder-color
			*/
			"placeholder-color": [{ placeholder: scaleColor() }],
			/**
			* Text Color
			* @see https://tailwindcss.com/docs/text-color
			*/
			"text-color": [{ text: scaleColor() }],
			/**
			* Text Decoration
			* @see https://tailwindcss.com/docs/text-decoration
			*/
			"text-decoration": [
				"underline",
				"overline",
				"line-through",
				"no-underline"
			],
			/**
			* Text Decoration Style
			* @see https://tailwindcss.com/docs/text-decoration-style
			*/
			"text-decoration-style": [{ decoration: [...scaleLineStyle(), "wavy"] }],
			/**
			* Text Decoration Thickness
			* @see https://tailwindcss.com/docs/text-decoration-thickness
			*/
			"text-decoration-thickness": [{ decoration: [
				isNumber,
				"from-font",
				"auto",
				isArbitraryVariableLength,
				isArbitraryVariablePosition,
				isArbitraryLength
			] }],
			/**
			* Text Decoration Color
			* @see https://tailwindcss.com/docs/text-decoration-color
			*/
			"text-decoration-color": [{ decoration: scaleColor() }],
			/**
			* Text Underline Offset
			* @see https://tailwindcss.com/docs/text-underline-offset
			*/
			"underline-offset": [{ "underline-offset": [
				isNumber,
				"auto",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Text Transform
			* @see https://tailwindcss.com/docs/text-transform
			*/
			"text-transform": [
				"uppercase",
				"lowercase",
				"capitalize",
				"normal-case"
			],
			/**
			* Text Overflow
			* @see https://tailwindcss.com/docs/text-overflow
			*/
			"text-overflow": ["text-ellipsis", "text-clip"],
			/**
			* Truncate
			* @see https://tailwindcss.com/docs/text-overflow
			*/
			truncate: ["truncate"],
			/**
			* Text Wrap
			* @see https://tailwindcss.com/docs/text-wrap
			*/
			"text-wrap": [{ text: [
				"wrap",
				"nowrap",
				"balance",
				"pretty"
			] }],
			/**
			* Text Indent
			* @see https://tailwindcss.com/docs/text-indent
			*/
			indent: [{ indent: scaleUnambiguousSpacing() }],
			/**
			* Tab Size
			* @see https://tailwindcss.com/docs/tab-size
			*/
			"tab-size": [{ tab: [
				isInteger,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Vertical Alignment
			* @see https://tailwindcss.com/docs/vertical-align
			*/
			"vertical-align": [{ align: [
				"baseline",
				"top",
				"middle",
				"bottom",
				"text-top",
				"text-bottom",
				"sub",
				"super",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Whitespace
			* @see https://tailwindcss.com/docs/whitespace
			*/
			whitespace: [{ whitespace: [
				"normal",
				"nowrap",
				"pre",
				"pre-line",
				"pre-wrap",
				"break-spaces"
			] }],
			/**
			* Word Break
			* @see https://tailwindcss.com/docs/word-break
			*/
			break: [{ break: [
				"normal",
				"words",
				"all",
				"keep"
			] }],
			/**
			* Overflow Wrap
			* @see https://tailwindcss.com/docs/overflow-wrap
			*/
			wrap: [{ wrap: [
				"break-word",
				"anywhere",
				"normal"
			] }],
			/**
			* Hyphens
			* @see https://tailwindcss.com/docs/hyphens
			*/
			hyphens: [{ hyphens: [
				"none",
				"manual",
				"auto"
			] }],
			/**
			* Content
			* @see https://tailwindcss.com/docs/content
			*/
			content: [{ content: [
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Background Attachment
			* @see https://tailwindcss.com/docs/background-attachment
			*/
			"bg-attachment": [{ bg: [
				"fixed",
				"local",
				"scroll"
			] }],
			/**
			* Background Clip
			* @see https://tailwindcss.com/docs/background-clip
			*/
			"bg-clip": [{ "bg-clip": [
				"border",
				"padding",
				"content",
				"text"
			] }],
			/**
			* Background Origin
			* @see https://tailwindcss.com/docs/background-origin
			*/
			"bg-origin": [{ "bg-origin": [
				"border",
				"padding",
				"content"
			] }],
			/**
			* Background Position
			* @see https://tailwindcss.com/docs/background-position
			*/
			"bg-position": [{ bg: scaleBgPosition() }],
			/**
			* Background Repeat
			* @see https://tailwindcss.com/docs/background-repeat
			*/
			"bg-repeat": [{ bg: scaleBgRepeat() }],
			/**
			* Background Size
			* @see https://tailwindcss.com/docs/background-size
			*/
			"bg-size": [{ bg: scaleBgSize() }],
			/**
			* Background Image
			* @see https://tailwindcss.com/docs/background-image
			*/
			"bg-image": [{ bg: [
				"none",
				{
					linear: [
						{ to: [
							"t",
							"tr",
							"r",
							"br",
							"b",
							"bl",
							"l",
							"tl"
						] },
						isInteger,
						isArbitraryVariable,
						isArbitraryValue
					],
					radial: [
						"",
						isArbitraryVariable,
						isArbitraryValue
					],
					conic: [
						"",
						isInteger,
						isArbitraryVariable,
						isArbitraryValue
					]
				},
				isArbitraryVariableImage,
				isArbitraryImage
			] }],
			/**
			* Background Color
			* @see https://tailwindcss.com/docs/background-color
			*/
			"bg-color": [{ bg: scaleColor() }],
			/**
			* Gradient Color Stops From Position
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-from-pos": [{ from: scaleGradientStopPosition() }],
			/**
			* Gradient Color Stops Via Position
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-via-pos": [{ via: scaleGradientStopPosition() }],
			/**
			* Gradient Color Stops To Position
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-to-pos": [{ to: scaleGradientStopPosition() }],
			/**
			* Gradient Color Stops From
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-from": [{ from: scaleColor() }],
			/**
			* Gradient Color Stops Via
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-via": [{ via: scaleColor() }],
			/**
			* Gradient Color Stops To
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-to": [{ to: scaleColor() }],
			/**
			* Border Radius
			* @see https://tailwindcss.com/docs/border-radius
			*/
			rounded: [{ rounded: scaleRadius() }],
			/**
			* Border Radius Start
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-s": [{ "rounded-s": scaleRadius() }],
			/**
			* Border Radius End
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-e": [{ "rounded-e": scaleRadius() }],
			/**
			* Border Radius Top
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-t": [{ "rounded-t": scaleRadius() }],
			/**
			* Border Radius Right
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-r": [{ "rounded-r": scaleRadius() }],
			/**
			* Border Radius Bottom
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-b": [{ "rounded-b": scaleRadius() }],
			/**
			* Border Radius Left
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-l": [{ "rounded-l": scaleRadius() }],
			/**
			* Border Radius Start Start
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-ss": [{ "rounded-ss": scaleRadius() }],
			/**
			* Border Radius Start End
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-se": [{ "rounded-se": scaleRadius() }],
			/**
			* Border Radius End End
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-ee": [{ "rounded-ee": scaleRadius() }],
			/**
			* Border Radius End Start
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-es": [{ "rounded-es": scaleRadius() }],
			/**
			* Border Radius Top Left
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-tl": [{ "rounded-tl": scaleRadius() }],
			/**
			* Border Radius Top Right
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-tr": [{ "rounded-tr": scaleRadius() }],
			/**
			* Border Radius Bottom Right
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-br": [{ "rounded-br": scaleRadius() }],
			/**
			* Border Radius Bottom Left
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-bl": [{ "rounded-bl": scaleRadius() }],
			/**
			* Border Width
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w": [{ border: scaleBorderWidth() }],
			/**
			* Border Width Inline
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-x": [{ "border-x": scaleBorderWidth() }],
			/**
			* Border Width Block
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-y": [{ "border-y": scaleBorderWidth() }],
			/**
			* Border Width Inline Start
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-s": [{ "border-s": scaleBorderWidth() }],
			/**
			* Border Width Inline End
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-e": [{ "border-e": scaleBorderWidth() }],
			/**
			* Border Width Block Start
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-bs": [{ "border-bs": scaleBorderWidth() }],
			/**
			* Border Width Block End
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-be": [{ "border-be": scaleBorderWidth() }],
			/**
			* Border Width Top
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-t": [{ "border-t": scaleBorderWidth() }],
			/**
			* Border Width Right
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-r": [{ "border-r": scaleBorderWidth() }],
			/**
			* Border Width Bottom
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-b": [{ "border-b": scaleBorderWidth() }],
			/**
			* Border Width Left
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-l": [{ "border-l": scaleBorderWidth() }],
			/**
			* Divide Width X
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-x": [{ "divide-x": scaleBorderWidth() }],
			/**
			* Divide Width X Reverse
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-x-reverse": ["divide-x-reverse"],
			/**
			* Divide Width Y
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-y": [{ "divide-y": scaleBorderWidth() }],
			/**
			* Divide Width Y Reverse
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-y-reverse": ["divide-y-reverse"],
			/**
			* Border Style
			* @see https://tailwindcss.com/docs/border-style
			*/
			"border-style": [{ border: [
				...scaleLineStyle(),
				"hidden",
				"none"
			] }],
			/**
			* Divide Style
			* @see https://tailwindcss.com/docs/border-style#setting-the-divider-style
			*/
			"divide-style": [{ divide: [
				...scaleLineStyle(),
				"hidden",
				"none"
			] }],
			/**
			* Border Color
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color": [{ border: scaleColor() }],
			/**
			* Border Color Inline
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-x": [{ "border-x": scaleColor() }],
			/**
			* Border Color Block
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-y": [{ "border-y": scaleColor() }],
			/**
			* Border Color Inline Start
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-s": [{ "border-s": scaleColor() }],
			/**
			* Border Color Inline End
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-e": [{ "border-e": scaleColor() }],
			/**
			* Border Color Block Start
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-bs": [{ "border-bs": scaleColor() }],
			/**
			* Border Color Block End
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-be": [{ "border-be": scaleColor() }],
			/**
			* Border Color Top
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-t": [{ "border-t": scaleColor() }],
			/**
			* Border Color Right
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-r": [{ "border-r": scaleColor() }],
			/**
			* Border Color Bottom
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-b": [{ "border-b": scaleColor() }],
			/**
			* Border Color Left
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-l": [{ "border-l": scaleColor() }],
			/**
			* Divide Color
			* @see https://tailwindcss.com/docs/divide-color
			*/
			"divide-color": [{ divide: scaleColor() }],
			/**
			* Outline Style
			* @see https://tailwindcss.com/docs/outline-style
			*/
			"outline-style": [{ outline: [
				...scaleLineStyle(),
				"none",
				"hidden"
			] }],
			/**
			* Outline Offset
			* @see https://tailwindcss.com/docs/outline-offset
			*/
			"outline-offset": [{ "outline-offset": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Outline Width
			* @see https://tailwindcss.com/docs/outline-width
			*/
			"outline-w": [{ outline: [
				"",
				isNumber,
				isArbitraryVariableLength,
				isArbitraryLength
			] }],
			/**
			* Outline Color
			* @see https://tailwindcss.com/docs/outline-color
			*/
			"outline-color": [{ outline: scaleColor() }],
			/**
			* Box Shadow
			* @see https://tailwindcss.com/docs/box-shadow
			*/
			shadow: [{ shadow: [
				"",
				"inner",
				"none",
				themeShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Box Shadow Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-shadow-color
			*/
			"shadow-color": [{ shadow: scaleColor() }],
			/**
			* Inset Box Shadow
			* @see https://tailwindcss.com/docs/box-shadow#adding-an-inset-shadow
			*/
			"inset-shadow": [{ "inset-shadow": [
				"none",
				themeInsetShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Inset Box Shadow Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-inset-shadow-color
			*/
			"inset-shadow-color": [{ "inset-shadow": scaleColor() }],
			/**
			* Ring Width
			* @see https://tailwindcss.com/docs/box-shadow#adding-a-ring
			*/
			"ring-w": [{ ring: scaleBorderWidth() }],
			/**
			* Ring Width Inset
			* @see https://v3.tailwindcss.com/docs/ring-width#inset-rings
			* @deprecated since Tailwind CSS v4.0.0
			* @see https://github.com/tailwindlabs/tailwindcss/blob/v4.0.0/packages/tailwindcss/src/utilities.ts#L4158
			*/
			"ring-w-inset": ["ring-inset"],
			/**
			* Ring Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-ring-color
			*/
			"ring-color": [{ ring: scaleColor() }],
			/**
			* Ring Offset Width
			* @see https://v3.tailwindcss.com/docs/ring-offset-width
			* @deprecated since Tailwind CSS v4.0.0
			* @see https://github.com/tailwindlabs/tailwindcss/blob/v4.0.0/packages/tailwindcss/src/utilities.ts#L4158
			*/
			"ring-offset-w": [{ "ring-offset": [isNumber, isArbitraryLength] }],
			/**
			* Ring Offset Color
			* @see https://v3.tailwindcss.com/docs/ring-offset-color
			* @deprecated since Tailwind CSS v4.0.0
			* @see https://github.com/tailwindlabs/tailwindcss/blob/v4.0.0/packages/tailwindcss/src/utilities.ts#L4158
			*/
			"ring-offset-color": [{ "ring-offset": scaleColor() }],
			/**
			* Inset Ring Width
			* @see https://tailwindcss.com/docs/box-shadow#adding-an-inset-ring
			*/
			"inset-ring-w": [{ "inset-ring": scaleBorderWidth() }],
			/**
			* Inset Ring Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-inset-ring-color
			*/
			"inset-ring-color": [{ "inset-ring": scaleColor() }],
			/**
			* Text Shadow
			* @see https://tailwindcss.com/docs/text-shadow
			*/
			"text-shadow": [{ "text-shadow": [
				"none",
				themeTextShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Text Shadow Color
			* @see https://tailwindcss.com/docs/text-shadow#setting-the-shadow-color
			*/
			"text-shadow-color": [{ "text-shadow": scaleColor() }],
			/**
			* Opacity
			* @see https://tailwindcss.com/docs/opacity
			*/
			opacity: [{ opacity: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Mix Blend Mode
			* @see https://tailwindcss.com/docs/mix-blend-mode
			*/
			"mix-blend": [{ "mix-blend": [
				...scaleBlendMode(),
				"plus-darker",
				"plus-lighter"
			] }],
			/**
			* Background Blend Mode
			* @see https://tailwindcss.com/docs/background-blend-mode
			*/
			"bg-blend": [{ "bg-blend": scaleBlendMode() }],
			/**
			* Mask Clip
			* @see https://tailwindcss.com/docs/mask-clip
			*/
			"mask-clip": [{ "mask-clip": [
				"border",
				"padding",
				"content",
				"fill",
				"stroke",
				"view"
			] }, "mask-no-clip"],
			/**
			* Mask Composite
			* @see https://tailwindcss.com/docs/mask-composite
			*/
			"mask-composite": [{ mask: [
				"add",
				"subtract",
				"intersect",
				"exclude"
			] }],
			/**
			* Mask Image
			* @see https://tailwindcss.com/docs/mask-image
			*/
			"mask-image-linear-pos": [{ "mask-linear": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			"mask-image-linear-from-pos": [{ "mask-linear-from": scaleMaskImagePosition() }],
			"mask-image-linear-to-pos": [{ "mask-linear-to": scaleMaskImagePosition() }],
			"mask-image-linear-from-color": [{ "mask-linear-from": scaleColor() }],
			"mask-image-linear-to-color": [{ "mask-linear-to": scaleColor() }],
			"mask-image-t-from-pos": [{ "mask-t-from": scaleMaskImagePosition() }],
			"mask-image-t-to-pos": [{ "mask-t-to": scaleMaskImagePosition() }],
			"mask-image-t-from-color": [{ "mask-t-from": scaleColor() }],
			"mask-image-t-to-color": [{ "mask-t-to": scaleColor() }],
			"mask-image-r-from-pos": [{ "mask-r-from": scaleMaskImagePosition() }],
			"mask-image-r-to-pos": [{ "mask-r-to": scaleMaskImagePosition() }],
			"mask-image-r-from-color": [{ "mask-r-from": scaleColor() }],
			"mask-image-r-to-color": [{ "mask-r-to": scaleColor() }],
			"mask-image-b-from-pos": [{ "mask-b-from": scaleMaskImagePosition() }],
			"mask-image-b-to-pos": [{ "mask-b-to": scaleMaskImagePosition() }],
			"mask-image-b-from-color": [{ "mask-b-from": scaleColor() }],
			"mask-image-b-to-color": [{ "mask-b-to": scaleColor() }],
			"mask-image-l-from-pos": [{ "mask-l-from": scaleMaskImagePosition() }],
			"mask-image-l-to-pos": [{ "mask-l-to": scaleMaskImagePosition() }],
			"mask-image-l-from-color": [{ "mask-l-from": scaleColor() }],
			"mask-image-l-to-color": [{ "mask-l-to": scaleColor() }],
			"mask-image-x-from-pos": [{ "mask-x-from": scaleMaskImagePosition() }],
			"mask-image-x-to-pos": [{ "mask-x-to": scaleMaskImagePosition() }],
			"mask-image-x-from-color": [{ "mask-x-from": scaleColor() }],
			"mask-image-x-to-color": [{ "mask-x-to": scaleColor() }],
			"mask-image-y-from-pos": [{ "mask-y-from": scaleMaskImagePosition() }],
			"mask-image-y-to-pos": [{ "mask-y-to": scaleMaskImagePosition() }],
			"mask-image-y-from-color": [{ "mask-y-from": scaleColor() }],
			"mask-image-y-to-color": [{ "mask-y-to": scaleColor() }],
			"mask-image-radial": [{ "mask-radial": [isArbitraryVariable, isArbitraryValue] }],
			"mask-image-radial-from-pos": [{ "mask-radial-from": scaleMaskImagePosition() }],
			"mask-image-radial-to-pos": [{ "mask-radial-to": scaleMaskImagePosition() }],
			"mask-image-radial-from-color": [{ "mask-radial-from": scaleColor() }],
			"mask-image-radial-to-color": [{ "mask-radial-to": scaleColor() }],
			"mask-image-radial-shape": [{ mask: ["circle", "ellipse"] }],
			"mask-image-radial-size": [{ "mask-radial": [{
				closest: ["side", "corner"],
				farthest: ["side", "corner"]
			}] }],
			"mask-image-radial-pos": [{ "mask-radial-at": scalePositionWithArbitrary() }],
			"mask-image-conic-pos": [{ "mask-conic": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			"mask-image-conic-from-pos": [{ "mask-conic-from": scaleMaskImagePosition() }],
			"mask-image-conic-to-pos": [{ "mask-conic-to": scaleMaskImagePosition() }],
			"mask-image-conic-from-color": [{ "mask-conic-from": scaleColor() }],
			"mask-image-conic-to-color": [{ "mask-conic-to": scaleColor() }],
			/**
			* Mask Mode
			* @see https://tailwindcss.com/docs/mask-mode
			*/
			"mask-mode": [{ mask: [
				"alpha",
				"luminance",
				"match"
			] }],
			/**
			* Mask Origin
			* @see https://tailwindcss.com/docs/mask-origin
			*/
			"mask-origin": [{ "mask-origin": [
				"border",
				"padding",
				"content",
				"fill",
				"stroke",
				"view"
			] }],
			/**
			* Mask Position
			* @see https://tailwindcss.com/docs/mask-position
			*/
			"mask-position": [{ mask: scaleBgPosition() }],
			/**
			* Mask Repeat
			* @see https://tailwindcss.com/docs/mask-repeat
			*/
			"mask-repeat": [{ mask: scaleBgRepeat() }],
			/**
			* Mask Size
			* @see https://tailwindcss.com/docs/mask-size
			*/
			"mask-size": [{ mask: scaleBgSize() }],
			/**
			* Mask Type
			* @see https://tailwindcss.com/docs/mask-type
			*/
			"mask-type": [{ "mask-type": ["alpha", "luminance"] }],
			/**
			* Mask Image
			* @see https://tailwindcss.com/docs/mask-image
			*/
			"mask-image": [{ mask: [
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Filter
			* @see https://tailwindcss.com/docs/filter
			*/
			filter: [{ filter: [
				"",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Blur
			* @see https://tailwindcss.com/docs/blur
			*/
			blur: [{ blur: scaleBlur() }],
			/**
			* Brightness
			* @see https://tailwindcss.com/docs/brightness
			*/
			brightness: [{ brightness: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Contrast
			* @see https://tailwindcss.com/docs/contrast
			*/
			contrast: [{ contrast: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Drop Shadow
			* @see https://tailwindcss.com/docs/drop-shadow
			*/
			"drop-shadow": [{ "drop-shadow": [
				"",
				"none",
				themeDropShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Drop Shadow Color
			* @see https://tailwindcss.com/docs/filter-drop-shadow#setting-the-shadow-color
			*/
			"drop-shadow-color": [{ "drop-shadow": scaleColor() }],
			/**
			* Grayscale
			* @see https://tailwindcss.com/docs/grayscale
			*/
			grayscale: [{ grayscale: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Hue Rotate
			* @see https://tailwindcss.com/docs/hue-rotate
			*/
			"hue-rotate": [{ "hue-rotate": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Invert
			* @see https://tailwindcss.com/docs/invert
			*/
			invert: [{ invert: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Saturate
			* @see https://tailwindcss.com/docs/saturate
			*/
			saturate: [{ saturate: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Sepia
			* @see https://tailwindcss.com/docs/sepia
			*/
			sepia: [{ sepia: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Filter
			* @see https://tailwindcss.com/docs/backdrop-filter
			*/
			"backdrop-filter": [{ "backdrop-filter": [
				"",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Blur
			* @see https://tailwindcss.com/docs/backdrop-blur
			*/
			"backdrop-blur": [{ "backdrop-blur": scaleBlur() }],
			/**
			* Backdrop Brightness
			* @see https://tailwindcss.com/docs/backdrop-brightness
			*/
			"backdrop-brightness": [{ "backdrop-brightness": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Contrast
			* @see https://tailwindcss.com/docs/backdrop-contrast
			*/
			"backdrop-contrast": [{ "backdrop-contrast": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Grayscale
			* @see https://tailwindcss.com/docs/backdrop-grayscale
			*/
			"backdrop-grayscale": [{ "backdrop-grayscale": [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Hue Rotate
			* @see https://tailwindcss.com/docs/backdrop-hue-rotate
			*/
			"backdrop-hue-rotate": [{ "backdrop-hue-rotate": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Invert
			* @see https://tailwindcss.com/docs/backdrop-invert
			*/
			"backdrop-invert": [{ "backdrop-invert": [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Opacity
			* @see https://tailwindcss.com/docs/backdrop-opacity
			*/
			"backdrop-opacity": [{ "backdrop-opacity": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Saturate
			* @see https://tailwindcss.com/docs/backdrop-saturate
			*/
			"backdrop-saturate": [{ "backdrop-saturate": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Sepia
			* @see https://tailwindcss.com/docs/backdrop-sepia
			*/
			"backdrop-sepia": [{ "backdrop-sepia": [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Border Collapse
			* @see https://tailwindcss.com/docs/border-collapse
			*/
			"border-collapse": [{ border: ["collapse", "separate"] }],
			/**
			* Border Spacing
			* @see https://tailwindcss.com/docs/border-spacing
			*/
			"border-spacing": [{ "border-spacing": scaleUnambiguousSpacing() }],
			/**
			* Border Spacing X
			* @see https://tailwindcss.com/docs/border-spacing
			*/
			"border-spacing-x": [{ "border-spacing-x": scaleUnambiguousSpacing() }],
			/**
			* Border Spacing Y
			* @see https://tailwindcss.com/docs/border-spacing
			*/
			"border-spacing-y": [{ "border-spacing-y": scaleUnambiguousSpacing() }],
			/**
			* Table Layout
			* @see https://tailwindcss.com/docs/table-layout
			*/
			"table-layout": [{ table: ["auto", "fixed"] }],
			/**
			* Caption Side
			* @see https://tailwindcss.com/docs/caption-side
			*/
			caption: [{ caption: ["top", "bottom"] }],
			/**
			* Transition Property
			* @see https://tailwindcss.com/docs/transition-property
			*/
			transition: [{ transition: [
				"",
				"all",
				"colors",
				"opacity",
				"shadow",
				"transform",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Transition Behavior
			* @see https://tailwindcss.com/docs/transition-behavior
			*/
			"transition-behavior": [{ transition: ["normal", "discrete"] }],
			/**
			* Transition Duration
			* @see https://tailwindcss.com/docs/transition-duration
			*/
			duration: [{ duration: [
				isNumber,
				"initial",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Transition Timing Function
			* @see https://tailwindcss.com/docs/transition-timing-function
			*/
			ease: [{ ease: [
				"linear",
				"initial",
				themeEase,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Transition Delay
			* @see https://tailwindcss.com/docs/transition-delay
			*/
			delay: [{ delay: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Animation
			* @see https://tailwindcss.com/docs/animation
			*/
			animate: [{ animate: [
				"none",
				themeAnimate,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backface Visibility
			* @see https://tailwindcss.com/docs/backface-visibility
			*/
			backface: [{ backface: ["hidden", "visible"] }],
			/**
			* Perspective
			* @see https://tailwindcss.com/docs/perspective
			*/
			perspective: [{ perspective: [
				themePerspective,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Perspective Origin
			* @see https://tailwindcss.com/docs/perspective-origin
			*/
			"perspective-origin": [{ "perspective-origin": scalePositionWithArbitrary() }],
			/**
			* Rotate
			* @see https://tailwindcss.com/docs/rotate
			*/
			rotate: [{ rotate: scaleRotate() }],
			/**
			* Rotate X
			* @see https://tailwindcss.com/docs/rotate
			*/
			"rotate-x": [{ "rotate-x": scaleRotate() }],
			/**
			* Rotate Y
			* @see https://tailwindcss.com/docs/rotate
			*/
			"rotate-y": [{ "rotate-y": scaleRotate() }],
			/**
			* Rotate Z
			* @see https://tailwindcss.com/docs/rotate
			*/
			"rotate-z": [{ "rotate-z": scaleRotate() }],
			/**
			* Scale
			* @see https://tailwindcss.com/docs/scale
			*/
			scale: [{ scale: scaleScale() }],
			/**
			* Scale X
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-x": [{ "scale-x": scaleScale() }],
			/**
			* Scale Y
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-y": [{ "scale-y": scaleScale() }],
			/**
			* Scale Z
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-z": [{ "scale-z": scaleScale() }],
			/**
			* Scale 3D
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-3d": ["scale-3d"],
			/**
			* Skew
			* @see https://tailwindcss.com/docs/skew
			*/
			skew: [{ skew: scaleSkew() }],
			/**
			* Skew X
			* @see https://tailwindcss.com/docs/skew
			*/
			"skew-x": [{ "skew-x": scaleSkew() }],
			/**
			* Skew Y
			* @see https://tailwindcss.com/docs/skew
			*/
			"skew-y": [{ "skew-y": scaleSkew() }],
			/**
			* Transform
			* @see https://tailwindcss.com/docs/transform
			*/
			transform: [{ transform: [
				isArbitraryVariable,
				isArbitraryValue,
				"",
				"none",
				"gpu",
				"cpu"
			] }],
			/**
			* Transform Origin
			* @see https://tailwindcss.com/docs/transform-origin
			*/
			"transform-origin": [{ origin: scalePositionWithArbitrary() }],
			/**
			* Transform Style
			* @see https://tailwindcss.com/docs/transform-style
			*/
			"transform-style": [{ transform: ["3d", "flat"] }],
			/**
			* Transform Box
			* @see https://github.com/tailwindlabs/tailwindcss/pull/13248
			*/
			"transform-box": [{ transform: [
				"content",
				"border",
				"fill",
				"stroke",
				"view"
			] }],
			/**
			* Translate
			* @see https://tailwindcss.com/docs/translate
			*/
			translate: [{ translate: scaleTranslate() }],
			/**
			* Translate X
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-x": [{ "translate-x": scaleTranslate() }],
			/**
			* Translate Y
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-y": [{ "translate-y": scaleTranslate() }],
			/**
			* Translate Z
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-z": [{ "translate-z": scaleTranslate() }],
			/**
			* Translate None
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-none": ["translate-none"],
			/**
			* Translate 3D
			* @see https://github.com/tailwindlabs/tailwindcss/pull/13248
			*/
			"translate-3d": ["translate-3d"],
			/**
			* Zoom
			* @see https://tailwindcss.com/docs/zoom
			*/
			zoom: [{ zoom: [
				isInteger,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Accent Color
			* @see https://tailwindcss.com/docs/accent-color
			*/
			accent: [{ accent: scaleColor() }],
			/**
			* Appearance
			* @see https://tailwindcss.com/docs/appearance
			*/
			appearance: [{ appearance: ["none", "auto"] }],
			/**
			* Caret Color
			* @see https://tailwindcss.com/docs/just-in-time-mode#caret-color-utilities
			*/
			"caret-color": [{ caret: scaleColor() }],
			/**
			* Color Scheme
			* @see https://tailwindcss.com/docs/color-scheme
			*/
			"color-scheme": [{ scheme: [
				"normal",
				"dark",
				"light",
				"light-dark",
				"only-dark",
				"only-light"
			] }],
			/**
			* Cursor
			* @see https://tailwindcss.com/docs/cursor
			*/
			cursor: [{ cursor: [
				"auto",
				"default",
				"pointer",
				"wait",
				"text",
				"move",
				"help",
				"not-allowed",
				"none",
				"context-menu",
				"progress",
				"cell",
				"crosshair",
				"vertical-text",
				"alias",
				"copy",
				"no-drop",
				"grab",
				"grabbing",
				"all-scroll",
				"col-resize",
				"row-resize",
				"n-resize",
				"e-resize",
				"s-resize",
				"w-resize",
				"ne-resize",
				"nw-resize",
				"se-resize",
				"sw-resize",
				"ew-resize",
				"ns-resize",
				"nesw-resize",
				"nwse-resize",
				"zoom-in",
				"zoom-out",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Field Sizing
			* @see https://tailwindcss.com/docs/field-sizing
			*/
			"field-sizing": [{ "field-sizing": ["fixed", "content"] }],
			/**
			* Pointer Events
			* @see https://tailwindcss.com/docs/pointer-events
			*/
			"pointer-events": [{ "pointer-events": ["auto", "none"] }],
			/**
			* Resize
			* @see https://tailwindcss.com/docs/resize
			*/
			resize: [{ resize: [
				"none",
				"",
				"y",
				"x"
			] }],
			/**
			* Scroll Behavior
			* @see https://tailwindcss.com/docs/scroll-behavior
			*/
			"scroll-behavior": [{ scroll: ["auto", "smooth"] }],
			/**
			* Scrollbar Thumb Color
			* @see https://tailwindcss.com/docs/scrollbar-color
			*/
			"scrollbar-thumb-color": [{ "scrollbar-thumb": scaleColor() }],
			/**
			* Scrollbar Track Color
			* @see https://tailwindcss.com/docs/scrollbar-color
			*/
			"scrollbar-track-color": [{ "scrollbar-track": scaleColor() }],
			/**
			* Scrollbar Gutter
			* @see https://tailwindcss.com/docs/scrollbar-gutter
			*/
			"scrollbar-gutter": [{ "scrollbar-gutter": [
				"auto",
				"stable",
				"both"
			] }],
			/**
			* Scrollbar Width
			* @see https://tailwindcss.com/docs/scrollbar-width
			*/
			"scrollbar-w": [{ scrollbar: [
				"auto",
				"thin",
				"none"
			] }],
			/**
			* Scroll Margin
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-m": [{ "scroll-m": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Inline
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mx": [{ "scroll-mx": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Block
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-my": [{ "scroll-my": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Inline Start
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-ms": [{ "scroll-ms": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Inline End
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-me": [{ "scroll-me": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Block Start
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mbs": [{ "scroll-mbs": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Block End
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mbe": [{ "scroll-mbe": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Top
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mt": [{ "scroll-mt": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Right
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mr": [{ "scroll-mr": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Bottom
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mb": [{ "scroll-mb": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Left
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-ml": [{ "scroll-ml": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-p": [{ "scroll-p": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Inline
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-px": [{ "scroll-px": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Block
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-py": [{ "scroll-py": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Inline Start
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-ps": [{ "scroll-ps": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Inline End
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pe": [{ "scroll-pe": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Block Start
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pbs": [{ "scroll-pbs": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Block End
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pbe": [{ "scroll-pbe": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Top
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pt": [{ "scroll-pt": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Right
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pr": [{ "scroll-pr": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Bottom
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pb": [{ "scroll-pb": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Left
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pl": [{ "scroll-pl": scaleUnambiguousSpacing() }],
			/**
			* Scroll Snap Align
			* @see https://tailwindcss.com/docs/scroll-snap-align
			*/
			"snap-align": [{ snap: [
				"start",
				"end",
				"center",
				"align-none"
			] }],
			/**
			* Scroll Snap Stop
			* @see https://tailwindcss.com/docs/scroll-snap-stop
			*/
			"snap-stop": [{ snap: ["normal", "always"] }],
			/**
			* Scroll Snap Type
			* @see https://tailwindcss.com/docs/scroll-snap-type
			*/
			"snap-type": [{ snap: [
				"none",
				"x",
				"y",
				"both"
			] }],
			/**
			* Scroll Snap Type Strictness
			* @see https://tailwindcss.com/docs/scroll-snap-type
			*/
			"snap-strictness": [{ snap: ["mandatory", "proximity"] }],
			/**
			* Touch Action
			* @see https://tailwindcss.com/docs/touch-action
			*/
			touch: [{ touch: [
				"auto",
				"none",
				"manipulation"
			] }],
			/**
			* Touch Action X
			* @see https://tailwindcss.com/docs/touch-action
			*/
			"touch-x": [{ "touch-pan": [
				"x",
				"left",
				"right"
			] }],
			/**
			* Touch Action Y
			* @see https://tailwindcss.com/docs/touch-action
			*/
			"touch-y": [{ "touch-pan": [
				"y",
				"up",
				"down"
			] }],
			/**
			* Touch Action Pinch Zoom
			* @see https://tailwindcss.com/docs/touch-action
			*/
			"touch-pz": ["touch-pinch-zoom"],
			/**
			* User Select
			* @see https://tailwindcss.com/docs/user-select
			*/
			select: [{ select: [
				"none",
				"text",
				"all",
				"auto"
			] }],
			/**
			* Will Change
			* @see https://tailwindcss.com/docs/will-change
			*/
			"will-change": [{ "will-change": [
				"auto",
				"scroll",
				"contents",
				"transform",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Fill
			* @see https://tailwindcss.com/docs/fill
			*/
			fill: [{ fill: ["none", ...scaleColor()] }],
			/**
			* Stroke Width
			* @see https://tailwindcss.com/docs/stroke-width
			*/
			"stroke-w": [{ stroke: [
				isNumber,
				isArbitraryVariableLength,
				isArbitraryLength,
				isArbitraryNumber
			] }],
			/**
			* Stroke
			* @see https://tailwindcss.com/docs/stroke
			*/
			stroke: [{ stroke: ["none", ...scaleColor()] }],
			/**
			* Forced Color Adjust
			* @see https://tailwindcss.com/docs/forced-color-adjust
			*/
			"forced-color-adjust": [{ "forced-color-adjust": ["auto", "none"] }]
		},
		conflictingClassGroups: {
			"container-named": ["container-type"],
			overflow: ["overflow-x", "overflow-y"],
			overscroll: ["overscroll-x", "overscroll-y"],
			inset: [
				"inset-x",
				"inset-y",
				"inset-bs",
				"inset-be",
				"start",
				"end",
				"top",
				"right",
				"bottom",
				"left"
			],
			"inset-x": [
				"start",
				"end",
				"right",
				"left"
			],
			"inset-y": [
				"inset-bs",
				"inset-be",
				"top",
				"bottom"
			],
			flex: [
				"basis",
				"grow",
				"shrink"
			],
			gap: ["gap-x", "gap-y"],
			"place-content": ["align-content", "justify-content"],
			"place-items": ["align-items", "justify-items"],
			"place-self": ["align-self", "justify-self"],
			p: [
				"px",
				"py",
				"ps",
				"pe",
				"pbs",
				"pbe",
				"pt",
				"pr",
				"pb",
				"pl"
			],
			px: [
				"ps",
				"pe",
				"pr",
				"pl"
			],
			py: [
				"pbs",
				"pbe",
				"pt",
				"pb"
			],
			m: [
				"mx",
				"my",
				"ms",
				"me",
				"mbs",
				"mbe",
				"mt",
				"mr",
				"mb",
				"ml"
			],
			mx: [
				"ms",
				"me",
				"mr",
				"ml"
			],
			my: [
				"mbs",
				"mbe",
				"mt",
				"mb"
			],
			size: ["w", "h"],
			"font-size": ["leading"],
			"fvn-normal": [
				"fvn-ordinal",
				"fvn-slashed-zero",
				"fvn-figure",
				"fvn-spacing",
				"fvn-fraction"
			],
			"fvn-ordinal": ["fvn-normal"],
			"fvn-slashed-zero": ["fvn-normal"],
			"fvn-figure": ["fvn-normal"],
			"fvn-spacing": ["fvn-normal"],
			"fvn-fraction": ["fvn-normal"],
			"line-clamp": ["display", "overflow"],
			truncate: [
				"text-overflow",
				"overflow",
				"overflow-x",
				"overflow-y",
				"whitespace"
			],
			sr: [
				"not-sr",
				"position",
				"size",
				"w",
				"h",
				"p",
				"px",
				"py",
				"ps",
				"pe",
				"pbs",
				"pbe",
				"pt",
				"pr",
				"pb",
				"pl",
				"m",
				"mx",
				"my",
				"ms",
				"me",
				"mbs",
				"mbe",
				"mt",
				"mr",
				"mb",
				"ml",
				"overflow",
				"overflow-x",
				"overflow-y",
				"whitespace"
			],
			"not-sr": ["sr"],
			rounded: [
				"rounded-s",
				"rounded-e",
				"rounded-t",
				"rounded-r",
				"rounded-b",
				"rounded-l",
				"rounded-ss",
				"rounded-se",
				"rounded-ee",
				"rounded-es",
				"rounded-tl",
				"rounded-tr",
				"rounded-br",
				"rounded-bl"
			],
			"rounded-s": ["rounded-ss", "rounded-es"],
			"rounded-e": ["rounded-se", "rounded-ee"],
			"rounded-t": ["rounded-tl", "rounded-tr"],
			"rounded-r": ["rounded-tr", "rounded-br"],
			"rounded-b": ["rounded-br", "rounded-bl"],
			"rounded-l": ["rounded-tl", "rounded-bl"],
			"border-spacing": ["border-spacing-x", "border-spacing-y"],
			"border-w": [
				"border-w-x",
				"border-w-y",
				"border-w-s",
				"border-w-e",
				"border-w-bs",
				"border-w-be",
				"border-w-t",
				"border-w-r",
				"border-w-b",
				"border-w-l"
			],
			"border-w-x": [
				"border-w-s",
				"border-w-e",
				"border-w-r",
				"border-w-l"
			],
			"border-w-y": [
				"border-w-bs",
				"border-w-be",
				"border-w-t",
				"border-w-b"
			],
			"border-color": [
				"border-color-x",
				"border-color-y",
				"border-color-s",
				"border-color-e",
				"border-color-bs",
				"border-color-be",
				"border-color-t",
				"border-color-r",
				"border-color-b",
				"border-color-l"
			],
			"border-color-x": [
				"border-color-s",
				"border-color-e",
				"border-color-r",
				"border-color-l"
			],
			"border-color-y": [
				"border-color-bs",
				"border-color-be",
				"border-color-t",
				"border-color-b"
			],
			"mask-image-x-from-pos": ["mask-image-r-from-pos", "mask-image-l-from-pos"],
			"mask-image-x-to-pos": ["mask-image-r-to-pos", "mask-image-l-to-pos"],
			"mask-image-x-from-color": ["mask-image-r-from-color", "mask-image-l-from-color"],
			"mask-image-x-to-color": ["mask-image-r-to-color", "mask-image-l-to-color"],
			"mask-image-y-from-pos": ["mask-image-t-from-pos", "mask-image-b-from-pos"],
			"mask-image-y-to-pos": ["mask-image-t-to-pos", "mask-image-b-to-pos"],
			"mask-image-y-from-color": ["mask-image-t-from-color", "mask-image-b-from-color"],
			"mask-image-y-to-color": ["mask-image-t-to-color", "mask-image-b-to-color"],
			translate: [
				"translate-x",
				"translate-y",
				"translate-none"
			],
			"translate-none": [
				"translate",
				"translate-x",
				"translate-y",
				"translate-z",
				"translate-3d"
			],
			"translate-x": ["translate-none"],
			"translate-y": ["translate-none"],
			"translate-z": ["translate-none"],
			"translate-3d": ["translate-none"],
			"scroll-m": [
				"scroll-mx",
				"scroll-my",
				"scroll-ms",
				"scroll-me",
				"scroll-mbs",
				"scroll-mbe",
				"scroll-mt",
				"scroll-mr",
				"scroll-mb",
				"scroll-ml"
			],
			"scroll-mx": [
				"scroll-ms",
				"scroll-me",
				"scroll-mr",
				"scroll-ml"
			],
			"scroll-my": [
				"scroll-mbs",
				"scroll-mbe",
				"scroll-mt",
				"scroll-mb"
			],
			"scroll-p": [
				"scroll-px",
				"scroll-py",
				"scroll-ps",
				"scroll-pe",
				"scroll-pbs",
				"scroll-pbe",
				"scroll-pt",
				"scroll-pr",
				"scroll-pb",
				"scroll-pl"
			],
			"scroll-px": [
				"scroll-ps",
				"scroll-pe",
				"scroll-pr",
				"scroll-pl"
			],
			"scroll-py": [
				"scroll-pbs",
				"scroll-pbe",
				"scroll-pt",
				"scroll-pb"
			],
			contain: [
				"contain-size",
				"contain-layout",
				"contain-paint",
				"contain-style"
			],
			"contain-size": ["contain"],
			"contain-layout": ["contain"],
			"contain-paint": ["contain"],
			"contain-style": ["contain"],
			touch: [
				"touch-x",
				"touch-y",
				"touch-pz"
			],
			"touch-x": ["touch"],
			"touch-y": ["touch"],
			"touch-pz": ["touch"]
		},
		conflictingClassGroupModifiers: { "font-size": ["leading"] },
		postfixLookupClassGroups: ["container-type"],
		orderSensitiveModifiers: [
			"*",
			"**",
			"after",
			"backdrop",
			"before",
			"details-content",
			"file",
			"first-letter",
			"first-line",
			"marker",
			"placeholder",
			"selection"
		]
	};
};
var twMerge = /*#__PURE__*/ createTailwindMerge(getDefaultConfig);
// src/lib/utils.ts
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
// src/components/ui/alert.tsx
var alertVariants = cva("flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm backdrop-blur-xl", {
	variants: { variant: {
		default: "border-white/60 dark:border-white/25 bg-white/55 dark:bg-white/12 text-foreground",
		destructive: "border-red-500/40 bg-red-500/15 text-red-900 dark:text-red-200",
		success: "border-emerald-500/40 bg-emerald-500/15 text-emerald-950 dark:text-emerald-200",
		warning: "border-amber-500/45 bg-amber-500/15 text-foreground",
		info: "border-primary/40 bg-primary/15 text-foreground"
	} },
	defaultVariants: { variant: "default" }
});
var Alert = import_react.forwardRef(({ className, variant, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	ref,
	role: "alert",
	className: cn(alertVariants({ variant }), className),
	...props
}));
Alert.displayName = "Alert";
var AlertDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	ref,
	className: cn("leading-relaxed", className),
	...props
}));
AlertDescription.displayName = "AlertDescription";
// src/components/ui/button.tsx
var buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", {
	variants: {
		variant: {
			default: "bg-primary text-primary-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_10px_24px_-8px_rgba(255,95,0,0.42)] hover:bg-[#FF731F]",
			secondary: "bg-slate-900/10 dark:bg-white/20 text-foreground border border-white/50 dark:border-white/25 backdrop-blur-xl hover:bg-slate-900/15 dark:hover:bg-white/25",
			outline: "border border-white/65 dark:border-white/30 bg-white/55 dark:bg-white/12 text-foreground backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] hover:bg-white/80 dark:hover:bg-white/20 hover:border-white/85 dark:hover:border-white/50",
			ghost: "text-muted-foreground hover:bg-white/50 dark:hover:bg-white/12 hover:text-foreground",
			destructive: "border border-red-500/35 bg-red-500/15 text-red-700 dark:text-red-300 backdrop-blur-xl hover:bg-red-500/25",
			success: "bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] hover:brightness-105"
		},
		size: {
			default: "min-h-[40px] px-4 py-2",
			sm: "min-h-[34px] px-3.5 py-1.5 text-xs",
			lg: "min-h-[44px] px-5 py-2.5 text-sm",
			icon: "h-9 w-9"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Button = import_react.forwardRef(({ className, variant, size, type = "button", ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
	ref,
	type,
	className: cn(buttonVariants({
		variant,
		size,
		className
	})),
	...props
}));
Button.displayName = "Button";
// src/components/ui/dialog.tsx
var Dialog = Dialog$1;
var DialogPortal = DialogPortal$1;
var DialogOverlay = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay$1, {
	ref,
	className: cn("fixed inset-0 z-50 bg-black/55 backdrop-blur-md animate-ios-overlay", className),
	...props
}));
DialogOverlay.displayName = DialogOverlay$1.displayName;
var DialogContent = import_react.forwardRef(({ className, children, ...props }, ref) => {
	const { t } = useLanguage();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center overflow-hidden pt-[var(--app-top-inset)] pb-[var(--app-bottom-inset)] md:pb-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent$1, {
			ref,
			className: cn("relative w-full max-w-lg rounded-[28px] border border-white/70 dark:border-white/28 bg-white/85 dark:bg-[#242528]/85 backdrop-blur-2xl liquid-glass p-5 sm:p-8 text-card-foreground max-h-full overflow-y-auto overflow-x-hidden overscroll-contain focus:outline-none animate-ios-dialog", className),
			...props,
			children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
				"aria-label": t.dialog.closeAria,
				className: "absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-black/10 dark:hover:bg-white/15 hover:text-foreground transition-colors cursor-pointer",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
			})]
		})
	})] });
});
DialogContent.displayName = DialogContent$1.displayName;
var DialogHeader = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col space-y-1.5 pr-8", className),
	...props
});
DialogHeader.displayName = "DialogHeader";
var DialogTitle = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle$1, {
	ref,
	className: cn("text-xl font-bold tracking-tight text-foreground", className),
	...props
}));
DialogTitle.displayName = DialogTitle$1.displayName;
var DialogDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription$1, {
	ref,
	className: cn("text-xs leading-relaxed text-muted-foreground", className),
	...props
}));
DialogDescription.displayName = DialogDescription$1.displayName;
// src/components/ui/input.tsx
var inputBaseClass = "flex w-full min-w-0 max-w-full rounded-2xl border border-slate-900/15 dark:border-white/25 bg-white/70 dark:bg-white/12 backdrop-blur-xl px-4 py-2 text-base lg:text-sm text-foreground placeholder:text-muted-foreground/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all duration-200 focus:border-primary focus:bg-white/85 dark:focus:bg-white/18 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60";
var Input = import_react.forwardRef(({ className, type, ...props }, ref) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		type,
		className: cn(inputBaseClass, "min-h-[40px]", (type === "date" || type === "time" || type === "datetime-local") && "block box-border appearance-none px-3 sm:px-4 overflow-hidden", className),
		ref,
		...props
	});
});
Input.displayName = "Input";
var Textarea = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
	className: cn(inputBaseClass, "min-h-[84px]", className),
	ref,
	...props
}));
Textarea.displayName = "Textarea";
var Select = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
	className: cn(inputBaseClass, "liquid-select min-h-[40px] pr-9 cursor-pointer", className),
	ref,
	...props,
	children
}));
Select.displayName = "Select";
// src/components/ui/tabs.tsx
var TabsList = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	ref,
	role: "tablist",
	className: cn("flex w-full max-w-full flex-wrap items-center gap-1.5 rounded-[22px] sm:rounded-[26px] border border-white/60 dark:border-white/30 bg-white/50 dark:bg-white/12 backdrop-blur-2xl p-1.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] overflow-hidden", className),
	...props
}));
TabsList.displayName = "TabsList";
var TabsTrigger = import_react.forwardRef(({ className, active = false, type = "button", ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
	ref,
	type,
	role: "tab",
	"aria-selected": active,
	"data-state": active ? "active" : "inactive",
	className: cn("inline-flex min-h-[38px] max-w-full min-w-0 items-center justify-center gap-1.5 rounded-[16px] sm:rounded-full px-3 sm:px-4 py-1.5 text-xs font-semibold text-center whitespace-normal break-words leading-snug transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] cursor-pointer [&_svg]:shrink-0", active ? "bg-primary text-primary-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_-4px_rgba(255,95,0,0.4)]" : "text-muted-foreground hover:text-foreground hover:bg-white/45 dark:hover:bg-white/12", className),
	...props
}));
TabsTrigger.displayName = "TabsTrigger";
// src/components/AuthModal.tsx
var AuthModal = ({ open, onClose, onAuthenticated, initialMode = "login" }) => {
	const { t, getRoleLabel } = useLanguage();
	const [mode, setMode] = (0, import_react.useState)(initialMode === "owner" ? "login" : initialMode);
	const [showResetTab, setShowResetTab] = (0, import_react.useState)(initialMode === "reset");
	const [email, setEmail] = (0, import_react.useState)("");
	const [fullName, setFullName] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [pdnConsent, setPdnConsent] = (0, import_react.useState)(true);
	const [resetCode, setResetCode] = (0, import_react.useState)("");
	const [resetProofToken, setResetProofToken] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [resetStep, setResetStep] = (0, import_react.useState)("request");
	const [resetResendCooldown, setResetResendCooldown] = (0, import_react.useState)(0);
	const [ownerPasscode, setOwnerPasscode] = (0, import_react.useState)("");
	const [ownerStatus, setOwnerStatus] = (0, import_react.useState)({
		ownerClaimed: true,
		envPasscodeConfigured: false
	});
	const [twoFaChallenge, setTwoFaChallenge] = (0, import_react.useState)(null);
	const [twoFaCode, setTwoFaCode] = (0, import_react.useState)("");
	const [demoAccounts, setDemoAccounts] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [info, setInfo] = (0, import_react.useState)(null);
	const [cooldownSeconds, setCooldownSeconds] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		if (cooldownSeconds <= 0) return;
		const timer = window.setInterval(() => {
			setCooldownSeconds((prev) => prev <= 1 ? 0 : prev - 1);
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [cooldownSeconds]);
	(0, import_react.useEffect)(() => {
		if (resetResendCooldown <= 0) return;
		const timer = window.setInterval(() => {
			setResetResendCooldown((prev) => prev <= 1 ? 0 : prev - 1);
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [resetResendCooldown]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setError(null);
		setInfo(null);
		setTwoFaChallenge(null);
		setTwoFaCode("");
		setCooldownSeconds(0);
		setResetResendCooldown(0);
		setResetStep("request");
		setResetCode("");
		setResetProofToken("");
		setConfirmPassword("");
		setShowResetTab(initialMode === "reset");
		setMode(initialMode === "owner" ? "login" : initialMode);
		apiRequest("/auth/demo-accounts").then((res) => setDemoAccounts(res.items)).catch(() => {});
		apiRequest("/auth/owner-status").then((res) => {
			setOwnerStatus(res);
			if (initialMode === "owner" && !res.ownerClaimed) setMode("owner");
		}).catch(() => {});
	}, [initialMode, open]);
	const formatCountdown = (sec) => {
		const mins = Math.floor(sec / 60);
		const rem = sec % 60;
		return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
	};
	const checkAccountExists = async (rawEmail) => {
		const cleanEmail = rawEmail.trim().toLowerCase();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) return null;
		try {
			const res = await apiRequest("/auth/check-email", {
				method: "POST",
				body: JSON.stringify({ email: cleanEmail })
			});
			return Boolean(res.exists);
		} catch {
			return null;
		}
	};
	const redirectToRegisterWithHint = () => {
		setTwoFaChallenge(null);
		setTwoFaCode("");
		setShowResetTab(false);
		setMode("register");
		setResetStep("request");
		setResetCode("");
		setResetProofToken("");
		setPassword("");
		setConfirmPassword("");
		setError(null);
		setInfo(t.auth.accountNotFoundRegisterHint);
	};
	const switchToPasswordReset = async () => {
		setError(null);
		setInfo(null);
		const cleanEmail = email.trim();
		if (cleanEmail) {
			setLoading(true);
			const exists = await checkAccountExists(cleanEmail);
			setLoading(false);
			if (exists === false) {
				redirectToRegisterWithHint();
				return;
			}
		}
		setTwoFaChallenge(null);
		setTwoFaCode("");
		setShowResetTab(true);
		setMode("reset");
		setResetStep("request");
		setResetCode("");
		setResetProofToken("");
		setPassword("");
		setConfirmPassword("");
	};
	const handleLogin = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const res = await apiRequest("/auth/login", {
				method: "POST",
				body: JSON.stringify({
					email,
					password
				})
			});
			if ("requires2fa" in res && res.requires2fa) {
				setCooldownSeconds(0);
				setTwoFaChallenge({
					tempToken: res.tempToken,
					userPreview: res.userPreview
				});
				setTwoFaCode("");
				return;
			}
			if ("token" in res) {
				setCooldownSeconds(0);
				onAuthenticated(res.token, res.user, {
					roles: res.roles,
					fromLogin: true
				});
				onClose();
			}
		} catch (err) {
			if (err instanceof ApiError) {
				setError(err.message);
				if (err.code === "ACCOUNT_LOCKED_COOLDOWN") {
					const secs = Number(err.data?.retryAfterSeconds || 300);
					setCooldownSeconds(Math.max(1, Math.round(secs)));
				}
			} else setError(t.auth.loginError);
		} finally {
			setLoading(false);
		}
	};
	const handleVerifyTwoFa = async (e) => {
		e.preventDefault();
		if (!twoFaChallenge) return;
		setLoading(true);
		setError(null);
		try {
			const res = await apiRequest("/auth/login/2fa", {
				method: "POST",
				body: JSON.stringify({
					tempToken: twoFaChallenge.tempToken,
					code: twoFaCode
				})
			});
			setCooldownSeconds(0);
			onAuthenticated(res.token, res.user, {
				roles: res.roles,
				fromLogin: true
			});
			onClose();
		} catch (err) {
			if (err instanceof ApiError) {
				setError(err.message);
				if (err.code === "ACCOUNT_LOCKED_COOLDOWN") {
					const secs = Number(err.data?.retryAfterSeconds || 300);
					setCooldownSeconds(Math.max(1, Math.round(secs)));
				}
			} else setError(t.auth.twoFaError);
		} finally {
			setLoading(false);
		}
	};
	const handleRegister = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const res = await apiRequest("/auth/register", {
				method: "POST",
				body: JSON.stringify({
					email,
					fullName,
					password,
					pdnConsent
				})
			});
			onAuthenticated(res.token, res.user, {
				roles: res.roles,
				fromLogin: true
			});
			onClose();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.auth.registerError);
		} finally {
			setLoading(false);
		}
	};
	const handleResetRequest = async (e) => {
		if (e) e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			if (resetStep === "request") {
				if (await checkAccountExists(email) === false) {
					redirectToRegisterWithHint();
					return;
				}
			}
			const res = await apiRequest("/auth/password-reset", {
				method: "POST",
				body: JSON.stringify({ email })
			});
			setInfo(res.message || t.auth.resetEmailNotice);
			setResetResendCooldown(Number(res.cooldownSeconds || 45));
			setResetStep("verify");
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.auth.resetError);
		} finally {
			setLoading(false);
		}
	};
	const handleResetVerify = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const res = await apiRequest("/auth/password-reset/verify", {
				method: "POST",
				body: JSON.stringify({
					email,
					code: resetCode
				})
			});
			setResetProofToken(res.resetProofToken);
			setInfo(res.message || t.auth.resetStepHintConfirm);
			setResetStep("confirm");
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.auth.confirmError);
		} finally {
			setLoading(false);
		}
	};
	const handleResetConfirm = async (e) => {
		e.preventDefault();
		if (password !== confirmPassword) {
			setError(t.auth.resetPasswordMismatch);
			return;
		}
		setLoading(true);
		setError(null);
		try {
			await apiRequest("/auth/password-reset/confirm", {
				method: "POST",
				body: JSON.stringify({
					email,
					code: resetCode,
					resetProofToken,
					newPassword: password
				})
			});
			setCooldownSeconds(0);
			setResetResendCooldown(0);
			setInfo(t.auth.resetSuccess);
			setShowResetTab(false);
			setMode("login");
			setResetStep("request");
			setResetCode("");
			setResetProofToken("");
			setPassword("");
			setConfirmPassword("");
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.auth.confirmError);
		} finally {
			setLoading(false);
		}
	};
	const handleClaimOwner = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const res = await apiRequest("/auth/claim-owner", {
				method: "POST",
				body: JSON.stringify({
					email,
					fullName: fullName || t.auth.ownerNamePlaceholder,
					password,
					passcode: ownerPasscode
				})
			});
			onAuthenticated(res.token, res.user, {
				roles: res.roles,
				fromLogin: true
			});
			onClose();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.auth.ownerError);
		} finally {
			setLoading(false);
		}
	};
	const handleDemoLogin = async (userId) => {
		setLoading(true);
		setError(null);
		try {
			const res = await apiRequest("/auth/demo-login", {
				method: "POST",
				body: JSON.stringify({ userId })
			});
			if ("requires2fa" in res && res.requires2fa) {
				setTwoFaChallenge({
					tempToken: res.tempToken,
					userPreview: res.userPreview
				});
				setTwoFaCode("");
				return;
			}
			if ("token" in res) {
				onAuthenticated(res.token, res.user, {
					roles: res.roles,
					fromLogin: true
				});
				onClose();
			}
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.auth.demoError);
		} finally {
			setLoading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (isOpen) => !isOpen && onClose(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-w-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: !twoFaChallenge && mode === "login" ? "sr-only" : void 0,
					children: twoFaChallenge ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-5 w-5 text-brand" }), t.auth.twoFaTitle]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						mode === "login" && t.auth.loginTitle,
						mode === "register" && t.auth.registerTitle,
						mode === "reset" && t.auth.resetTitle,
						mode === "owner" && t.auth.ownerTitle
					] })
				}) }),
				!twoFaChallenge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsList, {
					className: `w-full justify-center ${mode === "login" ? "mt-8" : "mt-4"}`,
					children: [
						{
							id: "login",
							label: t.auth.tabLogin
						},
						{
							id: "register",
							label: t.auth.tabRegister
						},
						...showResetTab || mode === "reset" ? [{
							id: "reset",
							label: t.auth.tabReset
						}] : []
					].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
						active: mode === tab.id,
						className: "flex-1",
						onClick: () => {
							const nextMode = tab.id;
							setMode(nextMode);
							if (nextMode !== "reset") setShowResetTab(false);
							setError(null);
							setInfo(null);
						},
						children: tab.label
					}, tab.id))
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
					variant: "destructive",
					className: "mt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })]
				}),
				info && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					variant: "info",
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: info })
				}),
				cooldownSeconds > 0 && mode === "login" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 font-semibold text-amber-700 dark:text-amber-300",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-4 w-4 shrink-0" }), t.auth.cooldownLockedTitle]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono tabular-nums",
							children: [
								t.auth.cooldownCountdownPrefix,
								": ",
								formatCountdown(cooldownSeconds)
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: loading,
						onClick: () => void switchToPasswordReset(),
						className: "inline-flex items-center gap-1.5 font-semibold text-brand hover:underline cursor-pointer disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailCheck, { className: "h-3.5 w-3.5" }), t.auth.recoverViaEmailBtn]
					})]
				}),
				twoFaChallenge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleVerifyTwoFa,
					className: "mt-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs leading-relaxed text-muted-foreground",
							children: [
								t.auth.twoFaDesc,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: "text-foreground",
									children: [
										twoFaChallenge.userPreview.full_name,
										" (",
										twoFaChallenge.userPreview.email,
										")"
									]
								}),
								"."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.twoFaCodeLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "text",
							inputMode: "numeric",
							autoComplete: "one-time-code",
							maxLength: 6,
							required: true,
							autoFocus: true,
							value: twoFaCode,
							onChange: (e) => setTwoFaCode(e.target.value.replace(/\D/g, "").slice(0, 6)),
							placeholder: t.auth.twoFaCodePlaceholder,
							className: "text-center font-mono text-base tracking-[0.35em]"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								size: "lg",
								disabled: loading || cooldownSeconds > 0 || twoFaCode.length < 6,
								className: "flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4" }), loading ? t.auth.loggingIn : t.auth.twoFaSubmit]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								size: "lg",
								onClick: () => {
									setTwoFaChallenge(null);
									setTwoFaCode("");
									setError(null);
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), t.auth.twoFaBack]
							})]
						})
					]
				}),
				!twoFaChallenge && mode === "login" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleLogin,
					className: "mt-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted-foreground",
							children: t.auth.unifiedLoginDesc
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.email
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "email",
							required: true,
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "name@example.ru"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 mb-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-foreground/85",
								children: t.auth.password
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: loading,
								onClick: () => void switchToPasswordReset(),
								className: "text-xs font-medium text-brand hover:underline cursor-pointer disabled:opacity-50",
								children: t.auth.forgotPasswordLink
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							required: true,
							value: password,
							onChange: (e) => setPassword(e.target.value),
							placeholder: "••••••••"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							size: "lg",
							disabled: loading || cooldownSeconds > 0,
							className: "w-full",
							children: cooldownSeconds > 0 ? `${t.auth.cooldownCountdownPrefix} ${formatCountdown(cooldownSeconds)}` : loading ? t.auth.loggingIn : t.auth.loginBtn
						}),
						!ownerStatus.ownerClaimed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-center pt-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setMode("owner");
									setError(null);
								},
								className: "text-xs font-medium text-brand hover:underline cursor-pointer",
								children: t.auth.ownerInitLink
							})
						})
					]
				}),
				!twoFaChallenge && mode === "register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleRegister,
					className: "mt-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.fullName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "text",
							required: true,
							value: fullName,
							onChange: (e) => setFullName(e.target.value),
							placeholder: "Ivan Petrov"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.email
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "email",
							required: true,
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "ivan@example.ru"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.passwordMin
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							required: true,
							minLength: 6,
							value: password,
							onChange: (e) => setPassword(e.target.value)
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: pdnConsent,
								onChange: (e) => setPdnConsent(e.target.checked),
								className: "mt-0.5 h-4 w-4 rounded border-border accent-primary"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.auth.pdnConsent })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							size: "lg",
							disabled: loading,
							className: "w-full",
							children: loading ? t.auth.registering : t.auth.registerBtn
						})
					]
				}),
				!twoFaChallenge && mode === "reset" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: resetStep === "request" ? handleResetRequest : resetStep === "verify" ? handleResetVerify : handleResetConfirm,
					className: "mt-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted-foreground",
							children: resetStep === "request" ? t.auth.resetStepHintRequest : resetStep === "verify" ? t.auth.resetStepHintVerify : t.auth.resetStepHintConfirm
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 mb-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-foreground/85",
								children: t.auth.accountEmail
							}), resetStep !== "request" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setResetStep("request");
									setResetCode("");
									setResetProofToken("");
									setError(null);
								},
								className: "text-xs font-medium text-brand hover:underline cursor-pointer",
								children: t.auth.changeEmailBtn
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "email",
							required: true,
							readOnly: resetStep !== "request",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "name@example.ru"
						})] }),
						resetStep === "verify" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 mb-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-foreground/85",
								children: t.auth.resetCode
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: loading || resetResendCooldown > 0,
								onClick: () => handleResetRequest(),
								className: "text-xs font-medium text-brand hover:underline disabled:opacity-50 cursor-pointer",
								children: resetResendCooldown > 0 ? `${t.auth.resendWaitPrefix} ${resetResendCooldown}s` : t.auth.resendCodeBtn
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "text",
							inputMode: "numeric",
							autoComplete: "one-time-code",
							maxLength: 12,
							required: true,
							autoFocus: true,
							value: resetCode,
							onChange: (e) => setResetCode(e.target.value.trim().toUpperCase()),
							placeholder: "000000",
							className: "text-center font-mono text-base tracking-[0.25em] uppercase"
						})] }),
						resetStep === "confirm" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.newPassword
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							required: true,
							minLength: 6,
							autoFocus: true,
							value: password,
							onChange: (e) => setPassword(e.target.value)
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.confirmPassword
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							required: true,
							minLength: 6,
							value: confirmPassword,
							onChange: (e) => setConfirmPassword(e.target.value)
						})] })] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							size: "lg",
							disabled: loading,
							className: "w-full",
							children: resetStep === "request" ? t.auth.sendResetCode : resetStep === "verify" ? loading ? t.auth.verifyingResetCodeBtn : t.auth.verifyResetCodeBtn : t.auth.saveNewPassword
						})
					]
				}),
				!twoFaChallenge && mode === "owner" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleClaimOwner,
					className: "mt-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted-foreground",
							children: ownerStatus.envPasscodeConfigured ? t.auth.ownerPasscodeHint : t.auth.ownerInitHint
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.ownerName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "text",
							value: fullName,
							onChange: (e) => setFullName(e.target.value),
							placeholder: t.auth.ownerNamePlaceholder
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.email
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "email",
							required: true,
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "owner@placefest.ru"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.passwordMin
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							required: true,
							minLength: 6,
							value: password,
							onChange: (e) => setPassword(e.target.value)
						})] }),
						ownerStatus.envPasscodeConfigured && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.auth.ownerCodeLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							required: true,
							value: ownerPasscode,
							onChange: (e) => setOwnerPasscode(e.target.value)
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "submit",
							size: "lg",
							disabled: loading,
							className: "w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-4 w-4" }), t.auth.claimOwnerBtn]
						})
					]
				}),
				!twoFaChallenge && demoAccounts.length > 0 && mode === "login" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 border-t border-border pt-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs font-semibold text-muted-foreground mb-3",
						children: t.auth.demoQuickLogin
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
						children: demoAccounts.slice(0, 4).map((acc) => {
							const roleSummary = [...acc.eventRoles.map((r) => `${getRoleLabel(r.role_code, r.name_ru)}: ${r.event_title.slice(0, 18)}`), ...acc.participationRoles.map((p) => `${getRoleLabel(p.role_code, p.name_ru)}: ${p.event_title.slice(0, 18)}`)].slice(0, 2).join(" · ");
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: loading,
								onClick: () => handleDemoLogin(acc.id),
								className: "text-left rounded-lg border border-border bg-muted/50 p-3 hover:border-primary transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-semibold text-foreground truncate",
									children: acc.full_name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-0.5 text-[11px] text-muted-foreground truncate",
									children: roleSummary || acc.email
								})]
							}, acc.id);
						})
					})]
				})
			]
		})
	});
};
// src/lib/stageHelpers.ts
var ALLOWED_STAGE_METRICS_BY_FORMAT = {
	car_audio: [
		"db",
		"points",
		"vote"
	],
	tuning_expo: ["vote", "points"],
	sport: ["time", "points"],
	city_quest: ["points", "time"],
	quiz: ["points", "vote"]
};
var ALL_METRICS = [
	"points",
	"db",
	"time",
	"vote"
];
function getAllowedMetricsForFormat(format) {
	if (format && format in ALLOWED_STAGE_METRICS_BY_FORMAT) return ALLOWED_STAGE_METRICS_BY_FORMAT[format];
	return ALL_METRICS;
}
function getDefaultMetricForFormat(format) {
	return getAllowedMetricsForFormat(format)[0] ?? "points";
}
function getLocalDateIso(now = /* @__PURE__ */ new Date()) {
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function getLocalTimeHm(now) {
	return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}
function normalizeDateStr(val) {
	if (typeof val !== "string") return null;
	const trimmed = val.trim();
	return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}
function normalizeOverride(val) {
	if (val === "open" || val === "closed") return val;
	return null;
}
function resolveEventRegistrationState(event, now = /* @__PURE__ */ new Date()) {
	const today = getLocalDateIso(now);
	const effectiveStartDate = normalizeDateStr(event?.start_date);
	const effectiveEndDate = normalizeDateStr(event?.end_date) || effectiveStartDate;
	const effectiveRegStart = normalizeDateStr(event?.registration_start_date);
	const effectiveDeadline = normalizeDateStr(event?.application_deadline) || effectiveStartDate;
	const override = normalizeOverride(event?.registration_override ?? null);
	if (event?.status === "cancelled") return {
		isOpen: false,
		reason: "cancelled",
		isManualOverride: false,
		override,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (event?.status && event.status !== "published") return {
		isOpen: false,
		reason: "not_published",
		isManualOverride: false,
		override,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (effectiveEndDate && today > effectiveEndDate) return {
		isOpen: false,
		reason: "ended",
		isManualOverride: false,
		override,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (override === "closed") return {
		isOpen: false,
		reason: "forced_closed",
		isManualOverride: true,
		override,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (override === "open") return {
		isOpen: true,
		reason: "forced_open",
		isManualOverride: true,
		override,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (effectiveRegStart && today < effectiveRegStart) return {
		isOpen: false,
		reason: "not_started_yet",
		isManualOverride: false,
		override: null,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (effectiveDeadline && today > effectiveDeadline) return {
		isOpen: false,
		reason: "deadline_passed",
		isManualOverride: false,
		override: null,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	return {
		isOpen: true,
		reason: "scheduled_open",
		isManualOverride: false,
		override: null,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
}
function resolveStageRegistrationState(stage, event, now = /* @__PURE__ */ new Date()) {
	const today = getLocalDateIso(now);
	const effectiveStartDate = normalizeDateStr(stage?.start_date) || normalizeDateStr(event?.start_date);
	const effectiveEndDate = normalizeDateStr(stage?.end_date) || normalizeDateStr(stage?.start_date) || normalizeDateStr(event?.end_date) || normalizeDateStr(event?.start_date);
	const stageRegStart = normalizeDateStr(stage?.registration_start_date);
	const eventRegStart = normalizeDateStr(event?.registration_start_date);
	const effectiveRegStart = stageRegStart || eventRegStart;
	const effectiveDeadline = normalizeDateStr(stage?.application_deadline) || normalizeDateStr(event?.application_deadline) || effectiveStartDate;
	const stageOverride = normalizeOverride(stage?.registration_override ?? null);
	const eventOverride = normalizeOverride(event?.registration_override ?? null);
	const effectiveOverride = stageOverride !== null ? stageOverride : stageRegStart ? null : eventOverride;
	if (stage?.status === "cancelled" || event?.status === "cancelled") return {
		isOpen: false,
		reason: "cancelled",
		isManualOverride: false,
		override: stageOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (event?.status && event.status !== "published") return {
		isOpen: false,
		reason: "not_published",
		isManualOverride: false,
		override: stageOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (effectiveEndDate && today > effectiveEndDate) return {
		isOpen: false,
		reason: "ended",
		isManualOverride: false,
		override: stageOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (stageOverride === "closed" || stageOverride === null && eventOverride === "closed") return {
		isOpen: false,
		reason: "forced_closed",
		isManualOverride: true,
		override: stageOverride ?? eventOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (stageOverride === "open" || stageOverride === null && !stageRegStart && eventOverride === "open") return {
		isOpen: true,
		reason: "forced_open",
		isManualOverride: true,
		override: stageOverride ?? eventOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (effectiveRegStart && today < effectiveRegStart) return {
		isOpen: false,
		reason: "not_started_yet",
		isManualOverride: false,
		override: effectiveOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	if (effectiveDeadline && today > effectiveDeadline) return {
		isOpen: false,
		reason: "deadline_passed",
		isManualOverride: false,
		override: effectiveOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
	return {
		isOpen: true,
		reason: "scheduled_open",
		isManualOverride: false,
		override: effectiveOverride,
		effectiveRegStart,
		effectiveDeadline,
		effectiveStartDate,
		effectiveEndDate
	};
}
function getStageLifecycleState(stage, event, now = /* @__PURE__ */ new Date()) {
	const today = getLocalDateIso(now);
	const registration = resolveStageRegistrationState(stage, event, now);
	if (stage?.status === "cancelled" || event?.status === "cancelled") return {
		phase: "cancelled",
		registration
	};
	if (registration.effectiveEndDate && today > registration.effectiveEndDate) return {
		phase: "completed",
		registration
	};
	if (registration.effectiveStartDate && today >= registration.effectiveStartDate && (!registration.effectiveEndDate || today <= registration.effectiveEndDate)) return {
		phase: "in_progress",
		registration
	};
	if (registration.isOpen) return {
		phase: "registration",
		registration
	};
	if (registration.reason === "deadline_passed" || registration.reason === "forced_closed") return {
		phase: "registration_closed",
		registration
	};
	return {
		phase: "upcoming",
		registration
	};
}
function getEventLifecycleState(event, stages, now = /* @__PURE__ */ new Date()) {
	const today = getLocalDateIso(now);
	const eventReg = resolveEventRegistrationState(event, now);
	if (event?.status === "cancelled") return {
		phase: "cancelled",
		registration: eventReg
	};
	const stageList = stages || [];
	const activeStages = stageList.filter((st) => st.status !== "cancelled");
	if (stageList.length > 0 && activeStages.length === 0) return {
		phase: "cancelled",
		registration: {
			...eventReg,
			isOpen: false,
			reason: "cancelled"
		}
	};
	if (eventReg.effectiveEndDate && today > eventReg.effectiveEndDate) return {
		phase: "completed",
		registration: eventReg
	};
	if (activeStages.length > 0) {
		const stageStates = activeStages.map((st) => getStageLifecycleState(st, event, now));
		if (stageStates.every((s) => s.phase === "completed")) return {
			phase: "completed",
			registration: {
				...eventReg,
				isOpen: false,
				reason: "ended"
			}
		};
		if (eventReg.effectiveStartDate && today >= eventReg.effectiveStartDate && (!eventReg.effectiveEndDate || today <= eventReg.effectiveEndDate) || stageStates.some((s) => s.phase === "in_progress")) return {
			phase: "in_progress",
			registration: eventReg
		};
		const openStageState = stageStates.find((s) => s.registration.isOpen);
		if (openStageState) return {
			phase: "registration",
			registration: openStageState.registration
		};
		if (stageStates.every((s) => s.phase === "registration_closed" || s.phase === "completed" || s.registration.reason === "deadline_passed" || s.registration.reason === "forced_closed")) return {
			phase: "registration_closed",
			registration: stageStates.find((s) => s.phase === "registration_closed")?.registration || {
				...eventReg,
				isOpen: false
			}
		};
		return {
			phase: "upcoming",
			registration: stageStates.find((s) => s.phase === "upcoming")?.registration || eventReg
		};
	}
	if (eventReg.effectiveStartDate && today >= eventReg.effectiveStartDate && (!eventReg.effectiveEndDate || today <= eventReg.effectiveEndDate)) return {
		phase: "in_progress",
		registration: eventReg
	};
	if (eventReg.isOpen) return {
		phase: "registration",
		registration: eventReg
	};
	if (eventReg.reason === "deadline_passed" || eventReg.reason === "forced_closed") return {
		phase: "registration_closed",
		registration: eventReg
	};
	return {
		phase: "upcoming",
		registration: eventReg
	};
}
function compareStagesBySchedule(a, b) {
	const dateA = a.start_date || "9999-12-31";
	const dateB = b.start_date || "9999-12-31";
	if (dateA !== dateB) return dateA.localeCompare(dateB);
	const timeA = a.start_time || "23:59";
	const timeB = b.start_time || "23:59";
	if (timeA !== timeB) return timeA.localeCompare(timeB);
	if (Number(a.stage_order) !== Number(b.stage_order)) return Number(a.stage_order) - Number(b.stage_order);
	return Number(a.id) - Number(b.id);
}
function pickNearestStage(stages, event, now = /* @__PURE__ */ new Date()) {
	if (!stages || stages.length === 0) return null;
	const activeStages = stages.filter((st) => st.status !== "cancelled");
	if (activeStages.length === 0) return null;
	const today = getLocalDateIso(now);
	const sorted = [...activeStages].sort(compareStagesBySchedule);
	const regOpenStages = sorted.filter((st) => {
		const lc = getStageLifecycleState(st, event, now);
		return lc.phase !== "completed" && lc.registration.isOpen;
	});
	if (regOpenStages.length > 0) return regOpenStages[0];
	const openAndUpcoming = sorted.filter((st) => {
		if (st.status === "published") return false;
		const effectiveEnd = st.end_date || st.start_date || event?.end_date || event?.start_date;
		return !effectiveEnd || effectiveEnd >= today;
	});
	if (openAndUpcoming.length > 0) return openAndUpcoming[0];
	const upcomingAny = sorted.filter((st) => {
		const effectiveEnd = st.end_date || st.start_date || event?.end_date || event?.start_date;
		return !effectiveEnd || effectiveEnd >= today;
	});
	if (upcomingAny.length > 0) return upcomingAny[0];
	const openAny = sorted.filter((st) => st.status !== "published");
	if (openAny.length > 0) return openAny[0];
	return [...activeStages].sort((a, b) => Number(a.stage_order) - Number(b.stage_order) || Number(a.id) - Number(b.id))[0] ?? null;
}
function hasEventEnded(event, now = /* @__PURE__ */ new Date()) {
	const endDate = normalizeDateStr(event?.end_date) || normalizeDateStr(event?.start_date);
	if (!endDate) return false;
	return getLocalDateIso(now) > endDate;
}
function hasStageEnded(stage, event, now = /* @__PURE__ */ new Date()) {
	const endDate = normalizeDateStr(stage?.end_date) || normalizeDateStr(stage?.start_date) || normalizeDateStr(event?.end_date) || normalizeDateStr(event?.start_date);
	if (!endDate) return false;
	return getLocalDateIso(now) > endDate;
}
function hasEventStarted(event, now = /* @__PURE__ */ new Date()) {
	const startDate = typeof event?.start_date === "string" ? event.start_date.trim() : "";
	if (!startDate) return false;
	return startDate <= getLocalDateIso(now);
}
function hasStageStarted(stage, event, now = /* @__PURE__ */ new Date()) {
	if (!stage) return false;
	if (stage.status === "published") return true;
	const effectiveDate = typeof stage.start_date === "string" && stage.start_date.trim() || typeof event?.start_date === "string" && event.start_date.trim() || "";
	if (!effectiveDate) return false;
	const today = getLocalDateIso(now);
	if (effectiveDate < today) return true;
	if (effectiveDate > today) return false;
	const startTime = typeof stage.start_time === "string" ? stage.start_time.trim() : "";
	if (startTime && /^\d{2}:\d{2}$/.test(startTime)) return getLocalTimeHm(now) >= startTime;
	return true;
}
function formatStageTimeWindow(startTime, endTime) {
	const s = typeof startTime === "string" ? startTime.trim() : "";
	const e = typeof endTime === "string" ? endTime.trim() : "";
	if (s && e) return `${s} – ${e}`;
	if (s) return s;
	if (e) return e;
	return null;
}
// src/components/CityAutocomplete.tsx
var CityAutocomplete = ({ mode, countryId, selectedCityId, cities, placeholder, onSelectCity, onFilterChange, className = "" }) => {
	const { lang, t, getCountryName } = useLanguage();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [query, setQuery] = (0, import_react.useState)("");
	const [items, setItems] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [resolving, setResolving] = (0, import_react.useState)(false);
	const containerRef = (0, import_react.useRef)(null);
	const selectedCityObj = selectedCityId ? cities.find((c) => String(c.id) === String(selectedCityId)) || null : null;
	(0, import_react.useEffect)(() => {
		if (selectedCityObj && !open) {
			const displayName = lang === "en" ? selectedCityObj.name_en || selectedCityObj.name_ru : selectedCityObj.name_ru;
			setQuery(displayName);
		} else if (!selectedCityId && mode === "picker" && !open) setQuery("");
	}, [
		selectedCityId,
		selectedCityObj,
		lang,
		open,
		mode
	]);
	(0, import_react.useEffect)(() => {
		const handleOutside = (e) => {
			if (containerRef.current && !containerRef.current.contains(e.target)) {
				setOpen(false);
				if (mode === "picker" && selectedCityObj) setQuery(lang === "en" ? selectedCityObj.name_en || selectedCityObj.name_ru : selectedCityObj.name_ru);
			}
		};
		document.addEventListener("mousedown", handleOutside);
		return () => document.removeEventListener("mousedown", handleOutside);
	}, [
		mode,
		selectedCityObj,
		lang
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		let cancelled = false;
		const timer = setTimeout(() => {
			setLoading(true);
			const params = new URLSearchParams();
			if (query.trim()) params.set("q", query.trim());
			if (countryId) params.set("country_id", String(countryId));
			params.set("lang", lang);
			apiRequest(`/dictionaries/cities/search?${params.toString()}`).then((res) => {
				if (!cancelled) setItems(res.items);
			}).catch(() => {
				if (!cancelled) setItems([]);
			}).finally(() => {
				if (!cancelled) setLoading(false);
			});
		}, 220);
		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	}, [
		query,
		countryId,
		lang,
		open
	]);
	const handleChoose = async (cand) => {
		const displayName = lang === "en" ? cand.nameEn : cand.nameRu;
		if (mode === "filter") {
			setQuery(displayName);
			setOpen(false);
			if (cand.existingCityId) onFilterChange?.({
				cityId: String(cand.existingCityId),
				label: displayName
			});
			else onFilterChange?.({
				cityId: "",
				queryFallback: cand.nameRu,
				label: displayName
			});
			return;
		}
		if (cand.existingCityId) {
			const existing = cities.find((c) => c.id === cand.existingCityId) || {
				id: cand.existingCityId,
				country_id: cand.countryId,
				name_ru: cand.nameRu,
				name_en: cand.nameEn,
				lat: cand.lat,
				lng: cand.lng,
				country_iso: cand.countryIso,
				country_name: cand.countryNameRu,
				country_name_en: cand.countryNameEn
			};
			setQuery(displayName);
			setOpen(false);
			onSelectCity?.(existing);
			return;
		}
		setResolving(true);
		try {
			const res = await apiRequest("/dictionaries/cities/resolve", {
				method: "POST",
				body: JSON.stringify({
					countryId: cand.countryId,
					nameRu: cand.nameRu,
					nameEn: cand.nameEn,
					lat: cand.lat,
					lng: cand.lng
				})
			});
			setQuery(displayName);
			setOpen(false);
			onSelectCity?.(res.item);
		} catch {} finally {
			setResolving(false);
		}
	};
	const handleClear = () => {
		setQuery("");
		if (mode === "filter") onFilterChange?.({
			cityId: "",
			queryFallback: ""
		});
		else setOpen(true);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: containerRef,
		className: `relative ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					type: "text",
					value: query,
					onFocus: () => setOpen(true),
					onChange: (e) => {
						setQuery(e.target.value);
						if (!open) setOpen(true);
						if (mode === "filter" && e.target.value === "") onFilterChange?.({
							cityId: "",
							queryFallback: ""
						});
					},
					placeholder: placeholder || t.cityPicker.placeholder,
					className: "pl-9 pr-9 min-h-[42px]",
					autoComplete: "off"
				}),
				loading || resolving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand" }) : query ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: handleClear,
					"aria-label": t.cityPicker.clear,
					className: "absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
				}) : null
			]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-64 overflow-y-auto rounded-[20px] border border-white/65 dark:border-white/25 bg-white/92 dark:bg-[#181a1f]/95 p-1.5 backdrop-blur-2xl shadow-[0_16px_40px_rgba(0,0,0,0.28)]",
			children: [mode === "filter" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => {
					setQuery("");
					setOpen(false);
					onFilterChange?.({
						cityId: "",
						queryFallback: ""
					});
				},
				className: "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-slate-900/6 dark:hover:bg-white/10 cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.cityPicker.allCitiesOption }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] text-muted-foreground",
					children: "RU / BY / KZ / RS"
				})]
			}), loading && items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-3 text-xs text-muted-foreground",
				children: t.cityPicker.searching
			}) : items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-3 text-xs text-muted-foreground",
				children: t.cityPicker.notFound
			}) : items.map((cand, i) => {
				const cityLabel = lang === "en" ? cand.nameEn : cand.nameRu;
				const countryLabel = getCountryName({
					iso: cand.countryIso,
					name_ru: cand.countryNameRu,
					name_en: cand.countryNameEn
				});
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => handleChoose(cand),
					className: "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-slate-900/6 dark:hover:bg-white/10 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "font-semibold text-foreground truncate",
							children: [cityLabel, cand.region ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-normal text-muted-foreground",
								children: [
									" ",
									"· ",
									cand.region
								]
							}) : null]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-[11px] text-muted-foreground truncate",
							children: [
								countryLabel,
								" (",
								cand.countryIso,
								")"
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${cand.source === "db" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-[#FF5F00]/15 text-brand"}`,
						children: cand.source === "db" ? t.cityPicker.dbBadge : t.cityPicker.geoBadge
					})]
				}, `${cand.countryIso}-${cand.nameRu}-${i}`);
			})]
		})]
	});
};
// src/components/LifecycleBadge.tsx
function getLifecycleLabel(t, phase, kind) {
	const isStage = kind === "stage";
	switch (phase) {
		case "upcoming": return isStage ? t.lifecycle.stageUpcoming : t.lifecycle.eventUpcoming;
		case "registration": return isStage ? t.lifecycle.stageRegistration : t.lifecycle.eventRegistration;
		case "registration_closed": return isStage ? t.lifecycle.stageRegClosed : t.lifecycle.eventRegClosed;
		case "in_progress": return isStage ? t.lifecycle.stageInProgress : t.lifecycle.eventInProgress;
		case "completed": return isStage ? t.lifecycle.stageCompleted : t.lifecycle.eventCompleted;
		case "cancelled": return isStage ? t.lifecycle.stageCancelled : t.lifecycle.eventCancelled;
	}
}
var LifecycleBadge = ({ phase, kind, onDark = false, className = "" }) => {
	const { t } = useLanguage();
	const label = getLifecycleLabel(t, phase, kind);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-tight ${onDark ? phase === "registration" ? "bg-emerald-500/25 border-emerald-400/50 text-emerald-100" : phase === "in_progress" ? "bg-[#FF5F00]/30 border-[#FF5F00]/60 text-white" : phase === "registration_closed" ? "bg-amber-500/25 border-amber-400/50 text-amber-100" : phase === "cancelled" ? "bg-red-500/25 border-red-400/50 text-red-100" : phase === "completed" ? "bg-white/15 border-white/25 text-slate-200" : "bg-white/15 border-white/30 text-slate-100" : phase === "registration" ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300" : phase === "in_progress" ? "bg-[#FF5F00]/15 border-[#FF5F00]/35 text-[#CC4B00] dark:text-[#FF8533]" : phase === "registration_closed" ? "bg-amber-500/15 border-amber-500/35 text-amber-800 dark:text-amber-300" : phase === "cancelled" ? "bg-red-500/15 border-red-500/35 text-red-700 dark:text-red-400" : phase === "completed" ? "bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-300" : "bg-muted border-border text-muted-foreground"} ${className}`,
		children: [phase === "in_progress" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "h-1.5 w-1.5 rounded-full bg-current shrink-0",
			"aria-hidden": "true"
		}), label]
	});
};
// src/components/ui/card.tsx
var Card = import_react.forwardRef(({ className, variant = "default", interactive = false, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	ref,
	className: cn("isolate rounded-[28px] border border-white/65 dark:border-white/28 backdrop-blur-2xl liquid-glass text-card-foreground", variant === "matte" ? "bg-white/74 dark:bg-[#1C1F24]/70" : variant === "framed" ? "bg-white/65 dark:bg-white/15" : "bg-white/60 dark:bg-white/12", interactive && "liquid-glass-hover", className),
	...props
}));
Card.displayName = "Card";
// src/components/CatalogView.tsx
var YandexCityMap = (0, import_react.lazy)(() => __vitePreload(() => import("./YandexCityMap-BLCNbrWN.js").then((m) => ({ default: m.YandexCityMap })), __vite__mapDeps([0,1,2,3,4,5,6,7])));
function getWeatherKind(code) {
	if (code === 0 || code === 1) return "sun";
	if (code === 2 || code === 3) return "cloud";
	if (code === 45 || code === 48) return "fog";
	if (code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95) return "rain";
	if (code >= 71 && code <= 77 || code === 85 || code === 86) return "snow";
	return "variable";
}
var CatalogView = ({ onSelectEvent, onOpenStandings, onOpenCabinet, searchQuery, onSearchChange, isDark = true }) => {
	const { t, formatDate, getFormatLabel, getCountryName, getCityName } = useLanguage();
	const [events, setEvents] = (0, import_react.useState)([]);
	const [allEvents, setAllEvents] = (0, import_react.useState)([]);
	const [countries, setCountries] = (0, import_react.useState)([]);
	const [cities, setCities] = (0, import_react.useState)([]);
	const [weather, setWeather] = (0, import_react.useState)(null);
	const [selectedWeatherEvent, setSelectedWeatherEvent] = (0, import_react.useState)(null);
	const weatherLocalCache = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [countryId, setCountryId] = (0, import_react.useState)("");
	const [cityId, setCityId] = (0, import_react.useState)("");
	const [format, setFormat] = (0, import_react.useState)("all");
	const [displayMode, setDisplayMode] = (0, import_react.useState)("list");
	const [hoveredMapEventId, setHoveredMapEventId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		Promise.all([apiRequest("/dictionaries/countries"), apiRequest("/dictionaries/cities")]).then(([co, ci]) => {
			setCountries(co.items);
			setCities(ci.items);
		}).catch(() => {});
	}, []);
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)(searchQuery);
	(0, import_react.useEffect)(() => {
		const trimmed = searchQuery.trim();
		if (!trimmed) {
			setDebouncedSearch("");
			return;
		}
		const timer = window.setTimeout(() => setDebouncedSearch(trimmed), 180);
		return () => window.clearTimeout(timer);
	}, [searchQuery]);
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		const params = new URLSearchParams();
		if (countryId) params.set("country_id", countryId);
		if (cityId) params.set("city_id", cityId);
		if (format && format !== "all") params.set("format", format);
		if (debouncedSearch) params.set("q", debouncedSearch);
		const qs = params.toString();
		apiRequest(qs ? `/events?${qs}` : "/events").then((res) => {
			if (cancelled) return;
			setEvents(res.items);
			if (!qs) setAllEvents(res.items);
		}).catch((err) => {
			if (!cancelled) setError(err.message || t.catalog.loadError);
		}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		return () => {
			cancelled = true;
		};
	}, [
		countryId,
		cityId,
		format,
		debouncedSearch,
		t.catalog.loadError
	]);
	const liveMetrics = (0, import_react.useMemo)(() => {
		const uniqueCities = new Set(events.map((e) => e.city_name)).size;
		const totalApps = events.reduce((acc, e) => acc + (e.applications_count ?? 0), 0);
		return {
			eventsCount: events.length,
			citiesCount: uniqueCities,
			appsCount: totalApps
		};
	}, [events]);
	const spotlight = (0, import_react.useMemo)(() => {
		const source = allEvents.length > 0 ? allEvents : events;
		if (source.length === 0) return null;
		const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
		const upcoming = source.filter((ev) => ev.start_date >= today || ev.end_date >= today);
		const pool = upcoming.length > 0 ? [...upcoming] : [...source];
		pool.sort((a, b) => {
			const diff = (b.applications_count ?? 0) - (a.applications_count ?? 0);
			if (diff !== 0) return diff;
			return a.start_date.localeCompare(b.start_date);
		});
		return pool[0] || null;
	}, [allEvents, events]);
	const activeWeatherEvent = selectedWeatherEvent || spotlight;
	(0, import_react.useEffect)(() => {
		if (!activeWeatherEvent) return;
		const lat = activeWeatherEvent.lat;
		const lng = activeWeatherEvent.lng;
		const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
		const cached = weatherLocalCache.current.get(key);
		if (cached) {
			setWeather(cached);
			return;
		}
		let cancelled = false;
		apiRequest(`/widgets/live?lat=${lat}&lng=${lng}`).then((res) => {
			if (cancelled || !res.weather) return;
			weatherLocalCache.current.set(key, res.weather);
			setWeather(res.weather);
		}).catch(() => {});
		return () => {
			cancelled = true;
		};
	}, [activeWeatherEvent]);
	const formatButtons = [
		{
			id: "all",
			label: t.catalog.allFormats
		},
		{
			id: "car_audio",
			label: t.catalog.formatAudio
		},
		{
			id: "sport",
			label: t.catalog.formatSport
		},
		{
			id: "city_quest",
			label: t.catalog.formatQuest
		},
		{
			id: "tuning_expo",
			label: t.catalog.formatExpo
		},
		{
			id: "quiz",
			label: t.catalog.formatQuiz
		}
	];
	const weatherKind = weather ? getWeatherKind(weather.weatherCode) : null;
	const weatherLabel = weatherKind === "sun" ? t.catalog.weatherClear : weatherKind === "cloud" ? t.catalog.weatherCloudy : weatherKind === "fog" ? t.catalog.weatherFog : weatherKind === "rain" ? t.catalog.weatherPrecip : weatherKind === "snow" ? t.catalog.weatherSnow : weatherKind === "variable" ? t.catalog.weatherVariable : t.catalog.weatherLoading;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					variant: "matte",
					interactive: true,
					className: "lg:col-span-8 flex flex-col justify-between gap-5 p-6 sm:p-7",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-end justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
							className: "font-display text-[clamp(2.5rem,4.5vw,3.75rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-foreground",
							children: ["Place", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-brand",
								children: "Fest"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-4 sm:gap-5 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted-foreground",
									children: t.catalog.eventsStat
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono text-lg font-bold text-foreground tabular-nums",
									children: loading ? "—" : liveMetrics.eventsCount
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-l border-slate-900/12 dark:border-white/20 pl-4 sm:pl-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-muted-foreground",
										children: t.catalog.citiesStat
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-mono text-lg font-bold text-foreground tabular-nums",
										children: loading ? "—" : liveMetrics.citiesCount
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-l border-slate-900/12 dark:border-white/20 pl-4 sm:pl-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-muted-foreground",
										children: t.catalog.appsStat
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-mono text-lg font-bold text-brand tabular-nums",
										children: loading ? "—" : liveMetrics.appsCount
									})]
								})
							]
						})]
					}), spotlight ? (() => {
						const spotlightStages = spotlight.nearest_stage ? [spotlight.nearest_stage] : [];
						const spotlightLifecycle = getEventLifecycleState(spotlight, spotlightStages);
						const ns = spotlight.nearest_stage;
						const nsLifecycle = ns ? getStageLifecycleState(ns, spotlight) : null;
						const timeWin = ns ? formatStageTimeWindow(ns.start_time, ns.end_time) : null;
						const canRegisterSpotlight = ns ? Boolean(nsLifecycle?.registration.isOpen) : spotlightLifecycle.registration.isOpen;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "link",
							tabIndex: 0,
							onMouseEnter: () => setSelectedWeatherEvent(spotlight),
							onClick: (e) => {
								if (e.target.closest("button, a, input, select, textarea")) return;
								onSelectEvent(spotlight.id);
							},
							onKeyDown: (e) => {
								if (e.key !== "Enter" && e.key !== " ") return;
								if (e.target.closest("button, a, input, select, textarea")) return;
								e.preventDefault();
								onSelectEvent(spotlight.id);
							},
							className: "relative overflow-hidden rounded-[20px] border border-white/40 dark:border-white/22 bg-[#141517] min-h-[260px] sm:min-h-[300px] flex flex-col justify-end cursor-pointer",
							children: [(spotlight.image_url || spotlight.image_mobile_url) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("picture", {
								className: "contents",
								children: [spotlight.image_mobile_url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("source", {
									media: "(max-width: 639px)",
									srcSet: spotlight.image_mobile_url
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: spotlight.image_url || spotlight.image_mobile_url || "",
									alt: spotlight.title,
									decoding: "async",
									referrerPolicy: "no-referrer",
									className: "absolute inset-0 h-full w-full object-cover"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/92 via-[#121316]/45 to-[#121316]/15" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative z-10 p-5 sm:p-6 flex flex-col gap-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
												phase: nsLifecycle ? nsLifecycle.phase : spotlightLifecycle.phase,
												kind: nsLifecycle ? "stage" : "event",
												onDark: true
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-medium",
												children: [
													getFormatLabel(spotlight.format),
													" · ",
													getCityName(spotlight)
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-semibold text-[#FF6E1A] tabular-nums",
											children: [formatDate(ns?.start_date || spotlight.start_date), timeWin ? ` · ${timeWin}` : ""]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-xl sm:text-2xl font-bold leading-snug text-white [text-wrap:balance]",
										children: spotlight.title
									}),
									(ns || spotlight.venue_address) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-slate-200/90 truncate",
										children: [
											ns ? `${t.catalog.nearestStageLabel}: ${ns.title}` : "",
											ns && (ns.venue_address || spotlight.venue_address) ? " · " : "",
											ns?.venue_address || spotlight.venue_address || ""
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2.5 pt-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "default",
											onClick: () => onSelectEvent(spotlight.id),
											children: [canRegisterSpotlight ? ns ? `${t.catalog.applyBtn} (${t.catalog.registerNearestBtn})` : t.catalog.applyBtn : t.catalog.detailsBtn, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "h-3.5 w-3.5" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "outline",
											onClick: () => onOpenStandings(spotlight.id),
											className: "border-white/35 bg-white/15 text-white hover:bg-white/25 hover:border-white/60",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-3.5 w-3.5 text-[#FF5F00]" }), t.catalog.standingsBtn]
										})]
									})
								]
							})]
						});
					})() : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-[20px] border border-white/40 dark:border-white/20 bg-white/30 dark:bg-white/8 p-8 text-sm text-muted-foreground",
						children: t.catalog.loadingSpotlight
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-4 flex flex-col gap-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						interactive: true,
						className: "p-6 flex flex-col justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-medium text-muted-foreground",
										children: t.catalog.weatherAtVenue
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-1 font-display text-lg font-bold text-foreground truncate",
										children: activeWeatherEvent ? getCityName(activeWeatherEvent) : "—"
									}),
									activeWeatherEvent && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-0.5 text-xs text-muted-foreground truncate",
										children: activeWeatherEvent.title
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/60 dark:border-white/25 bg-white/55 dark:bg-white/12",
								children: weatherKind === "sun" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-6 w-6 text-[#FF5F00]" }) : weatherKind === "rain" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudRain, { className: "h-6 w-6 text-brand" }) : weatherKind === "snow" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSnow, { className: "h-6 w-6 text-foreground" }) : weatherKind === "fog" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudFog, { className: "h-6 w-6 text-muted-foreground" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cloud, { className: "h-6 w-6 text-brand" })
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-end justify-between gap-3 border-t border-slate-900/10 dark:border-white/15 pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-baseline gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-4xl font-extrabold text-foreground tabular-nums",
									children: weather ? `${weather.temp > 0 ? "+" : ""}${weather.temp}°` : "—"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-muted-foreground",
									children: weatherLabel
								})]
							}), weather && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wind, { className: "h-3.5 w-3.5 text-brand" }),
									weather.windSpeed,
									" ",
									t.catalog.windUnit
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						interactive: true,
						className: "p-6 flex-1 flex flex-col justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-semibold text-foreground",
							children: t.catalog.quickLinks
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => onOpenStandings(spotlight?.id || 1),
									className: "flex items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex min-w-0 items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-4 w-4 shrink-0 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: t.catalog.allStandingsLink
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "h-3.5 w-3.5 shrink-0 text-muted-foreground" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setDisplayMode(displayMode === "map" ? "list" : "map"),
									className: "flex items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex min-w-0 items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "h-4 w-4 shrink-0 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: displayMode === "map" ? t.catalog.showFeedLink : t.catalog.showMapLink
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "h-3.5 w-3.5 shrink-0 text-muted-foreground" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: onOpenCabinet,
									className: "flex items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex min-w-0 items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "h-4 w-4 shrink-0 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: t.catalog.cabinetLink
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "h-3.5 w-3.5 shrink-0 text-muted-foreground" })]
								})
							]
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "p-4 sm:p-5 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-12 gap-3 flex-1 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-12 lg:col-span-5 relative min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "text",
									value: searchQuery,
									onChange: (e) => onSearchChange(e.target.value),
									placeholder: t.catalog.searchPlaceholder,
									className: "min-h-[42px] pl-10"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-6 lg:col-span-3 relative min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									"aria-label": t.catalog.countryFilterAria,
									value: countryId,
									onChange: (e) => {
										setCountryId(e.target.value);
										setCityId("");
									},
									className: "min-h-[42px] pl-10",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: t.catalog.allCountries
									}), countries.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: c.id,
										children: getCountryName(c)
									}, c.id))]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:col-span-6 lg:col-span-4 min-w-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CityAutocomplete, {
									mode: "filter",
									countryId,
									selectedCityId: cityId,
									cities,
									placeholder: t.catalog.citySearchPlaceholder,
									onFilterChange: ({ cityId: nextCityId, queryFallback }) => {
										setCityId(nextCityId);
										if (queryFallback !== void 0) onSearchChange(queryFallback);
									}
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, {
						className: "w-full sm:w-auto grid grid-cols-2 sm:inline-flex self-start lg:self-auto shrink-0 rounded-full",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							active: displayMode === "list",
							onClick: () => setDisplayMode("list"),
							className: "rounded-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(List, { className: "h-4 w-4" }), t.catalog.feedTab]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							active: displayMode === "map",
							onClick: () => setDisplayMode("map"),
							className: "rounded-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map$1, { className: "h-4 w-4" }), t.catalog.mapTab]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/10 dark:border-white/15 pt-3.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: formatButtons.map((btn) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							size: "sm",
							variant: format === btn.id ? "default" : "outline",
							onClick: () => setFormat(btn.id),
							children: btn.label
						}, btn.id))
					}), (countryId || cityId || format !== "all" || searchQuery) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setCountryId("");
							setCityId("");
							setFormat("all");
							onSearchChange("");
						},
						className: "text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap",
						children: t.catalog.resetFilters
					})]
				})]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
				children: [
					1,
					2,
					3
				].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "h-96 p-5 animate-pulse",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-44 rounded-[20px] bg-slate-900/10 dark:bg-white/10" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-4 h-5 w-3/4 rounded bg-slate-900/10 dark:bg-white/10" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-2 h-4 w-1/2 rounded bg-slate-900/10 dark:bg-white/10" })
					]
				}, n))
			}) : error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				variant: "destructive",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })
			}) : events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "p-12 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-base font-semibold text-foreground",
						children: t.catalog.emptyTitle
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted-foreground",
						children: t.catalog.emptyDesc
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						className: "mt-4",
						onClick: () => {
							setCountryId("");
							setCityId("");
							setFormat("all");
							onSearchChange("");
						},
						children: t.catalog.resetFilters
					})
				]
			}) : displayMode === "map" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "lg:col-span-8 p-5 sm:p-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 mb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold text-foreground",
								children: t.catalog.mapTitle
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: t.catalog.mapSubtitle
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs font-mono text-brand tabular-nums shrink-0",
							children: [
								t.catalog.mapPoints,
								": ",
								liveMetrics.citiesCount
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
						fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-[520px] items-center justify-center rounded-2xl border border-border/60 text-sm text-muted-foreground",
							children: t.loadingApp
						}),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(YandexCityMap, {
							events,
							hoveredEventId: hoveredMapEventId,
							onHoverEvent: (ev) => {
								setHoveredMapEventId(ev ? ev.id : null);
								if (ev) setSelectedWeatherEvent(ev);
							},
							onSelectEvent,
							isDark
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lg:col-span-4 space-y-3 lg:max-h-[600px] lg:overflow-y-auto lg:pr-1",
					children: events.map((ev) => {
						const active = hoveredMapEventId === ev.id;
						const evLifecycle = getEventLifecycleState(ev, ev.nearest_stage ? [ev.nearest_stage] : []);
						const ns = ev.nearest_stage;
						const nsLifecycle = ns ? getStageLifecycleState(ns, ev) : null;
						const displayPhase = nsLifecycle ? nsLifecycle.phase : evLifecycle.phase;
						const displayKind = nsLifecycle ? "stage" : "event";
						const displayDate = ns?.start_date || ev.start_date;
						const displayVenue = ns?.venue_address || ev.venue_address;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onMouseEnter: () => {
								setHoveredMapEventId(ev.id);
								setSelectedWeatherEvent(ev);
							},
							onMouseLeave: () => setHoveredMapEventId(null),
							onClick: () => onSelectEvent(ev.id),
							className: `w-full text-left rounded-[24px] border p-4 backdrop-blur-2xl liquid-glass transition-all duration-200 cursor-pointer ${active ? "scale-[1.01] border-primary bg-white/80 dark:bg-white/22" : "border-white/60 dark:border-white/28 bg-white/55 dark:bg-white/12 hover:scale-[1.01]"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										getCityName(ev),
										" · ",
										getFormatLabel(ev.format)
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
										phase: displayPhase,
										kind: displayKind
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1.5 text-sm font-bold text-foreground line-clamp-2",
									children: ev.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-1 text-xs text-muted-foreground truncate",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono tabular-nums text-foreground/85",
											children: formatDate(displayDate)
										}),
										ns ? ` · ${ns.title}` : "",
										displayVenue ? ` · ${displayVenue}` : ""
									]
								})
							]
						}, ev.id);
					})
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
				children: events.map((ev, idx) => {
					const evLifecycle = getEventLifecycleState(ev, ev.nearest_stage ? [ev.nearest_stage] : []);
					const ns = ev.nearest_stage;
					const nsLifecycle = ns ? getStageLifecycleState(ns, ev) : null;
					const canApplyCard = ns ? Boolean(nsLifecycle?.registration.isOpen) : evLifecycle.registration.isOpen;
					const displayPhase = nsLifecycle ? nsLifecycle.phase : evLifecycle.phase;
					const displayKind = nsLifecycle ? "stage" : "event";
					const displayDate = ns?.start_date || ev.start_date;
					const displayTime = ns ? formatStageTimeWindow(ns.start_time, ns.end_time) : null;
					const displayVenue = ns?.venue_address || ev.venue_address;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "feed-card-item h-full animate-ios-card",
						style: { animationDelay: `${Math.min(idx, 8) * 32}ms` },
						onMouseEnter: () => setSelectedWeatherEvent(ev),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
							interactive: true,
							role: "link",
							tabIndex: 0,
							onClick: (e) => {
								if (e.target.closest("button, a, input, select, textarea")) return;
								onSelectEvent(ev.id);
							},
							onKeyDown: (e) => {
								if (e.key !== "Enter" && e.key !== " ") return;
								if (e.target.closest("button, a, input, select, textarea")) return;
								e.preventDefault();
								onSelectEvent(ev.id);
							},
							className: "group relative flex h-full flex-col overflow-hidden cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `relative w-full bg-[#141517] overflow-hidden ${ev.image_mobile_url ? "aspect-[4/3] sm:aspect-[16/9]" : "aspect-[16/9]"}`,
								children: ev.image_url || ev.image_mobile_url ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("picture", {
									className: "contents",
									children: [ev.image_mobile_url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("source", {
										media: "(max-width: 639px)",
										srcSet: ev.image_mobile_url
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: ev.image_url || ev.image_mobile_url || "",
										alt: ev.title,
										loading: "lazy",
										decoding: "async",
										referrerPolicy: "no-referrer",
										className: "h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]",
										onError: (e) => {
											e.currentTarget.style.display = "none";
										}
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/80 via-[#121316]/20 to-transparent" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-full w-full items-center justify-center text-xs font-mono text-slate-300",
									children: getFormatLabel(ev.format)
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-1 flex-col p-5 sm:p-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: getFormatLabel(ev.format) }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													children: "·"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 text-foreground truncate",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3 w-3 shrink-0 text-brand" }), getCityName(ev)]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
											phase: displayPhase,
											kind: displayKind
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-2 font-display text-lg font-bold leading-snug text-foreground line-clamp-2",
										children: ev.title
									}),
									ns ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1.5 text-xs font-medium text-brand truncate",
										children: [
											t.catalog.nearestStageLabel,
											": ",
											ns.title,
											typeof ev.stages_count === "number" && ev.stages_count > 1 ? ` (${t.catalog.stageCountPrefix} ${ev.stages_count})` : ""
										]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 line-clamp-2 text-xs text-muted-foreground leading-relaxed",
										children: ev.description
									}),
									displayVenue && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-1 text-xs text-muted-foreground truncate",
										children: displayVenue
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-auto pt-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 dark:border-white/15 pt-3 text-xs text-muted-foreground tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5 font-mono",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3.5 w-3.5 text-muted-foreground" }),
													formatDate(displayDate),
													displayTime ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "ml-1 h-3 w-3 text-muted-foreground" }), displayTime] }) : null
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-3.5 w-3.5 text-muted-foreground" }),
													t.catalog.appsCount,
													": ",
													ev.applications_count ?? 0
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-3.5 flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: canApplyCard ? "default" : "secondary",
												onClick: () => onSelectEvent(ev.id),
												className: "flex-1 min-h-[40px]",
												children: canApplyCard ? ns ? `${t.catalog.applyBtn} (${t.catalog.registerNearestBtn})` : t.catalog.openAndApply : t.catalog.detailsBtn
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "outline",
												onClick: () => onOpenStandings(ev.id),
												className: "min-h-[40px]",
												children: t.catalog.tableShort
											})]
										})]
									})
								]
							})]
						})
					}, ev.id);
				})
			})
		]
	});
};
// src/components/Navigation.tsx
var TopBar = ({ currentView, onNavigate, user, isOwner, hasOrganizerAccess, hasJudgingAccess, hasAnalyticsAccess, onOpenAuth, theme, onToggleTheme, searchQuery, onSearchChange }) => {
	const { lang, toggleLang, t } = useLanguage();
	const navItems = [
		{
			id: "catalog",
			label: t.nav.catalog
		},
		{
			id: "standings",
			label: t.nav.standings
		},
		{
			id: "cabinet",
			label: t.nav.cabinet
		},
		...hasOrganizerAccess ? [{
			id: "organizer",
			label: t.nav.organizer
		}] : [],
		...hasJudgingAccess && !isOwner ? [{
			id: "judging",
			label: t.nav.judging
		}] : [],
		...hasAnalyticsAccess ? [{
			id: "analytics",
			label: t.nav.analytics
		}] : [],
		...isOwner ? [{
			id: "admin",
			label: t.nav.admin
		}] : []
	].slice(0, 6);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
		className: "pointer-events-none fixed top-0 inset-x-0 z-40 mx-auto w-full max-w-6xl box-border pt-[var(--app-top-inset)] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "pointer-events-auto liquid-glass flex h-14 w-full max-w-full min-w-0 items-center justify-between gap-1.5 sm:gap-3 lg:gap-4 overflow-hidden rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 px-2.5 sm:px-4 backdrop-blur-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onNavigate("catalog"),
					className: "inline-flex min-w-0 items-center gap-1.5 sm:gap-2.5 text-sm sm:text-lg font-bold tracking-tight text-foreground whitespace-nowrap shrink cursor-pointer hover:text-brand transition-colors pl-0.5 sm:pl-1 ios-press",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: "/logo.png",
						alt: "PlaceFest",
						className: "h-6 w-6 sm:h-7 sm:w-7 rounded-full object-cover shrink-0 bg-white ring-1 ring-black/10"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: "PlaceFest"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					className: "hidden md:flex flex-1 min-w-0 items-center justify-start lg:justify-center gap-2.5 lg:gap-3.5 xl:gap-4 text-[11px] lg:text-xs xl:text-[13px] font-medium text-muted-foreground overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-1",
					children: navItems.map((item) => {
						const active = currentView === item.id || item.id === "catalog" && currentView === "event_detail" || item.id === "organizer" && currentView === "judging" && !navItems.some((n) => n.id === "judging");
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onNavigate(item.id),
							className: `py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${active ? "border-primary text-foreground font-semibold" : "border-transparent hover:text-foreground"}`,
							children: item.label
						}, item.id);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 sm:gap-2 shrink-0 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative hidden sm:flex md:hidden xl:flex items-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								value: searchQuery,
								onChange: (e) => {
									onSearchChange(e.target.value);
									if (currentView !== "catalog") onNavigate("catalog");
								},
								placeholder: t.nav.searchPlaceholder,
								"aria-label": t.nav.searchAria,
								className: "h-9 w-32 xl:w-40 rounded-full border border-slate-900/12 dark:border-white/25 bg-white/60 dark:bg-white/12 pl-8 pr-3 text-base md:text-xs text-foreground placeholder:text-muted-foreground/80 backdrop-blur-xl transition-all xl:focus:w-48 focus:border-primary focus:bg-white/85 dark:focus:bg-white/20 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "outline",
							size: "sm",
							onClick: toggleLang,
							"aria-label": lang === "ru" ? "Switch to English" : "Переключить на русский",
							title: lang === "ru" ? "Switch to English (EN)" : "Переключить на русский (RU)",
							className: "h-8 sm:h-9 min-h-[32px] sm:min-h-[36px] gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 shrink-0 font-mono text-[11px] font-bold uppercase tracking-wider",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-3.5 w-3.5 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: lang.toUpperCase() })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "outline",
							size: "icon",
							onClick: onToggleTheme,
							"aria-label": theme === "dark" ? t.nav.switchToLight : t.nav.switchToDark,
							title: theme === "dark" ? t.nav.lightTheme : t.nav.darkTheme,
							className: "h-8 w-8 sm:h-9 sm:w-9 shrink-0",
							children: theme === "dark" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-4 w-4 text-primary" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "h-4 w-4 text-foreground" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "default",
							onClick: user ? () => onNavigate("cabinet") : onOpenAuth,
							"aria-label": user ? t.nav.profileAuthedAria : t.nav.profile,
							"data-authenticated": user ? "true" : "false",
							className: `h-8 sm:h-9 min-h-[32px] sm:min-h-[36px] gap-1 sm:gap-1.5 px-2 sm:px-3.5 shrink-0 ${user ? "ring-2 ring-[#FF5F00]/55 ring-offset-1 ring-offset-white/80 dark:ring-offset-[#141517] shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),0_0_20px_rgba(255,95,0,0.55)]" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "h-3.5 w-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "whitespace-nowrap",
								children: t.nav.profile
							})]
						})
					]
				})
			]
		})
	});
};
var MobileBottomNav = ({ currentView, onNavigate, isOwner, hasOrganizerAccess, hasJudgingAccess }) => {
	const { t } = useLanguage();
	const roleTab = isOwner ? {
		id: "admin",
		label: t.nav.admin,
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4" })
	} : hasOrganizerAccess ? {
		id: "organizer",
		label: t.nav.organizer,
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "h-4 w-4" })
	} : hasJudgingAccess ? {
		id: "judging",
		label: t.nav.judging,
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, { className: "h-4 w-4" })
	} : null;
	const tabs = [
		{
			id: "catalog",
			label: t.nav.catalog,
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "h-4 w-4" })
		},
		{
			id: "standings",
			label: t.nav.standings,
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-4 w-4" })
		},
		{
			id: "cabinet",
			label: t.nav.cabinet,
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "h-4 w-4" })
		},
		...roleTab ? [roleTab] : []
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-none fixed bottom-0 inset-x-0 z-40 mx-auto w-full max-w-6xl box-border pb-[var(--app-bottom-inset)] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] md:hidden",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
			"aria-label": t.nav.mobileNavAria,
			className: `pointer-events-auto liquid-glass grid h-14 w-full max-w-full min-w-0 overflow-hidden ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-3"} gap-1 rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-1 backdrop-blur-2xl`,
			children: tabs.map((tab) => {
				const active = currentView === tab.id || tab.id === "catalog" && currentView === "event_detail";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onNavigate(tab.id),
					className: `flex h-full min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] sm:text-[11px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ios-press cursor-pointer ${active ? "bg-primary text-primary-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_-4px_rgba(255,95,0,0.4)]" : "text-muted-foreground hover:text-foreground hover:bg-white/45 dark:hover:bg-white/12"}`,
					children: [tab.icon, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "max-w-full truncate",
						children: tab.label
					})]
				}, tab.id);
			})
		})
	});
};
// src/hooks/usePWAInstall.ts
function usePWAInstall() {
	const [deferredPrompt, setDeferredPrompt] = (0, import_react.useState)(null);
	const [isInstalled, setIsInstalled] = (0, import_react.useState)(false);
	const [isIOS, setIsIOS] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
		setIsInstalled(isStandalone);
		const ua = window.navigator.userAgent.toLowerCase();
		setIsIOS(/iphone|ipad|ipod/.test(ua));
		const handleBeforeInstallPrompt = (e) => {
			e.preventDefault();
			setDeferredPrompt(e);
		};
		const handleAppInstalled = () => {
			setIsInstalled(true);
			setDeferredPrompt(null);
		};
		window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
		window.addEventListener("appinstalled", handleAppInstalled);
		return () => {
			window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
			window.removeEventListener("appinstalled", handleAppInstalled);
		};
	}, []);
	const install = async () => {
		if (!deferredPrompt) return false;
		await deferredPrompt.prompt();
		const { outcome } = await deferredPrompt.userChoice;
		if (outcome === "accepted") {
			setIsInstalled(true);
			setDeferredPrompt(null);
			return true;
		}
		return false;
	};
	return {
		isInstallable: !!deferredPrompt,
		isInstalled,
		isIOS,
		install
	};
}
function useOnlineStatus() {
	const [isOnline, setIsOnline] = (0, import_react.useState)(typeof navigator !== "undefined" ? navigator.onLine : true);
	(0, import_react.useEffect)(() => {
		const on = () => setIsOnline(true);
		const off = () => setIsOnline(false);
		window.addEventListener("online", on);
		window.addEventListener("offline", off);
		return () => {
			window.removeEventListener("online", on);
			window.removeEventListener("offline", off);
		};
	}, []);
	return isOnline;
}
// src/components/PWAControls.tsx
var PWAInstallButton = ({ compact = false }) => {
	const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
	const [showIOSGuide, setShowIOSGuide] = (0, import_react.useState)(false);
	const { t } = useLanguage();
	if (isInstalled) return null;
	if (isInstallable) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
		type: "button",
		variant: "outline",
		size: "sm",
		onClick: install,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5 text-brand" }), compact ? t.pwa.appShort : t.pwa.installApp]
	});
	if (isIOS) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
		type: "button",
		variant: "outline",
		size: "sm",
		onClick: () => setShowIOSGuide(true),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "h-3.5 w-3.5 text-brand" }), t.pwa.iosBtn]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open: showIOSGuide,
		onOpenChange: setShowIOSGuide,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-w-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
				className: "text-base",
				children: t.pwa.iosTitle
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, {
				className: "pt-2 text-sm leading-relaxed",
				children: [
					t.pwa.iosStep1,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
					t.pwa.iosStep2
				]
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				variant: "default",
				className: "mt-4 w-full",
				onClick: () => setShowIOSGuide(false),
				children: t.pwa.gotIt
			})]
		})
	})] });
	return null;
};
var OfflineIndicator = () => {
	const isOnline = useOnlineStatus();
	const { t } = useLanguage();
	if (isOnline) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		className: "fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-4 right-4 md:bottom-4 md:left-auto md:right-4 z-50 flex items-center gap-2.5 rounded-lg border border-primary/50 bg-card px-4 py-2.5 text-xs font-medium text-foreground shadow-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "h-4 w-4 shrink-0 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.pwa.offlineMsg })]
	});
};
// src/components/TwoFactorSetupModal.tsx
var TwoFactorSetupModal = ({ open, mode, onClose, onStatusChanged }) => {
	const { t } = useLanguage();
	const [step, setStep] = (0, import_react.useState)(mode);
	const [secret, setSecret] = (0, import_react.useState)("");
	const [qrDataUrl, setQrDataUrl] = (0, import_react.useState)("");
	const [code, setCode] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const loadSetupSecret = async () => {
		setLoading(true);
		setError(null);
		try {
			const res = await apiRequest("/auth/2fa/setup", { method: "POST" });
			setSecret(res.secret);
			setQrDataUrl(res.qrDataUrl);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.twoFa.errSetup);
		} finally {
			setLoading(false);
		}
	};
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setStep(mode);
		setCode("");
		setPassword("");
		setError(null);
		setCopied(false);
		if (mode === "setup") loadSetupSecret();
		else {
			setSecret("");
			setQrDataUrl("");
		}
	}, [open, mode]);
	const handleStartSetupFromPrompt = () => {
		setStep("setup");
		setCode("");
		setError(null);
		loadSetupSecret();
	};
	const handleConfirmEnable = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			await apiRequest("/auth/2fa/enable", {
				method: "POST",
				body: JSON.stringify({ code })
			});
			onStatusChanged(true);
			onClose();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.twoFa.errEnable);
		} finally {
			setLoading(false);
		}
	};
	const handleDisable = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			await apiRequest("/auth/2fa/disable", {
				method: "POST",
				body: JSON.stringify({
					password,
					code
				})
			});
			onStatusChanged(false);
			onClose();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.twoFa.errDisable);
		} finally {
			setLoading(false);
		}
	};
	const handleCopySecret = () => {
		if (!secret) return;
		navigator.clipboard?.writeText(secret);
		setCopied(true);
		setTimeout(() => setCopied(false), 2e3);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (isOpen) => !isOpen && onClose(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-w-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, {
					className: "flex items-center gap-2",
					children: [step === "warn_prompt" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5 text-brand shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-5 w-5 text-brand shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						step === "warn_prompt" && t.twoFa.recommendTitle,
						step === "setup" && t.twoFa.setupTitle,
						step === "disable" && t.twoFa.disableTitle
					] })]
				}) }),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					variant: "destructive",
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })
				}),
				step === "warn_prompt" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						variant: "info",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, {
							className: "text-xs leading-relaxed",
							children: t.twoFa.recommendWarning
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							size: "lg",
							onClick: handleStartSetupFromPrompt,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-4 w-4" }), t.twoFa.enableNowBtn]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "outline",
							onClick: onClose,
							children: t.twoFa.declineRiskBtn
						})]
					})]
				}),
				step === "setup" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmEnable,
					className: "mt-4 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted-foreground",
							children: t.twoFa.scanQrHint
						}),
						qrDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-border bg-white p-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: qrDataUrl,
									alt: "2FA QR",
									className: "h-44 w-44"
								})
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-48 flex items-center justify-center rounded-xl border border-border bg-muted/40 text-xs text-muted-foreground",
							children: t.loadingApp
						}),
						secret && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[11px] font-semibold text-foreground/85 mb-1",
							children: t.twoFa.manualKeyLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
								className: "flex-1 break-all font-mono text-xs text-foreground",
								children: secret
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								size: "sm",
								onClick: handleCopySecret,
								className: "shrink-0 h-7 px-2.5 text-xs",
								children: copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3 text-emerald-600" }),
									" ",
									t.twoFa.keyCopied
								] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3 w-3" }),
									" ",
									t.twoFa.copyKeyBtn
								] })
							})]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.twoFa.confirmCodeLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "text",
							inputMode: "numeric",
							autoComplete: "one-time-code",
							maxLength: 6,
							required: true,
							value: code,
							onChange: (e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6)),
							placeholder: "000000",
							className: "text-center font-mono text-base tracking-[0.35em]"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								size: "lg",
								disabled: loading || code.length < 6,
								className: "flex-1",
								children: t.twoFa.confirmEnableBtn
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								size: "lg",
								onClick: onClose,
								children: t.twoFa.cancelBtn
							})]
						})
					]
				}),
				step === "disable" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleDisable,
					className: "mt-4 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted-foreground",
							children: t.twoFa.disableHint
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.twoFa.currentPasswordLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "password",
							required: true,
							value: password,
							onChange: (e) => setPassword(e.target.value),
							placeholder: "••••••••"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-foreground/85 mb-1.5",
							children: t.twoFa.disableCodeLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "text",
							inputMode: "numeric",
							autoComplete: "one-time-code",
							maxLength: 6,
							required: true,
							value: code,
							onChange: (e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6)),
							placeholder: "000000",
							className: "text-center font-mono text-base tracking-[0.35em]"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								variant: "destructive",
								size: "lg",
								disabled: loading || !password || code.length < 6,
								className: "flex-1",
								children: t.twoFa.confirmDisableBtn
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								size: "lg",
								onClick: onClose,
								children: t.twoFa.cancelBtn
							})]
						})
					]
				})
			]
		})
	});
};
// src/hooks/useSwipeBack.ts
function isInteractiveOrScrollableTarget(target, startX) {
	if (!(target instanceof Element)) return false;
	if (target.closest(".leaflet-container, [data-no-swipe], [role=\"dialog\"], input, textarea, select, [draggable=\"true\"]")) return true;
	if (startX > 40) {
		let el = target;
		while (el && el !== document.body) {
			if (el.scrollWidth > el.clientWidth + 6) {
				const style = window.getComputedStyle(el);
				if (style.overflowX === "auto" || style.overflowX === "scroll") return true;
			}
			el = el.parentElement;
		}
	}
	return false;
}
function useSwipeBack({ enabled, onBack }) {
	const [state, setState] = (0, import_react.useState)({
		swipeOffset: 0,
		isSwiping: false,
		readyToTrigger: false
	});
	const onBackRef = (0, import_react.useRef)(onBack);
	onBackRef.current = onBack;
	const gestureRef = (0, import_react.useRef)({
		active: false,
		mode: null,
		pointerId: null,
		locked: false,
		startX: 0,
		startY: 0,
		startTime: 0,
		lastDx: 0
	});
	(0, import_react.useEffect)(() => {
		if (!enabled) {
			gestureRef.current.active = false;
			gestureRef.current.mode = null;
			gestureRef.current.pointerId = null;
			setState({
				swipeOffset: 0,
				isSwiping: false,
				readyToTrigger: false
			});
			return;
		}
		const isMobileOrTablet = () => window.innerWidth <= 1180 || "ontouchstart" in window || navigator.maxTouchPoints > 0;
		const reset = () => {
			gestureRef.current.active = false;
			gestureRef.current.mode = null;
			gestureRef.current.pointerId = null;
			gestureRef.current.locked = false;
			gestureRef.current.lastDx = 0;
			setState({
				swipeOffset: 0,
				isSwiping: false,
				readyToTrigger: false
			});
		};
		const beginGesture = (mode, target, clientX, clientY, pointerId) => {
			if (!isMobileOrTablet()) {
				reset();
				return;
			}
			if (isInteractiveOrScrollableTarget(target, clientX)) return;
			gestureRef.current = {
				active: true,
				mode,
				pointerId,
				locked: false,
				startX: clientX,
				startY: clientY,
				startTime: performance.now(),
				lastDx: 0
			};
		};
		const moveGesture = (clientX, clientY) => {
			const g = gestureRef.current;
			if (!g.active) return;
			const dx = clientX - g.startX;
			const dy = clientY - g.startY;
			const absDy = Math.abs(dy);
			if (!g.locked) {
				if (dx < -10 || absDy > 24 && absDy > Math.max(0, dx)) {
					reset();
					return;
				}
				const fromBezel = g.startX <= 48;
				if (dx >= (fromBezel ? 12 : 26) && dx > absDy * (fromBezel ? 1.2 : 1.7)) g.locked = true;
				else return;
			}
			if (dx <= 0) {
				g.lastDx = 0;
				setState({
					swipeOffset: 0,
					isSwiping: false,
					readyToTrigger: false
				});
				return;
			}
			g.lastDx = dx;
			const damped = Math.min(120, dx * .65);
			setState({
				swipeOffset: damped,
				isSwiping: true,
				readyToTrigger: dx >= 72
			});
		};
		const endGesture = () => {
			const g = gestureRef.current;
			if (!g.active || !g.locked) {
				reset();
				return;
			}
			const elapsed = Math.max(16, performance.now() - g.startTime);
			const velocity = g.lastDx / elapsed;
			const shouldGoBack = g.lastDx >= 72 || g.lastDx >= 40 && velocity >= .42;
			reset();
			if (shouldGoBack) onBackRef.current();
		};
		const handleTouchStart = (e) => {
			if (e.touches.length !== 1) {
				reset();
				return;
			}
			const touch = e.touches[0];
			beginGesture("touch", e.target, touch.clientX, touch.clientY, null);
		};
		const handleTouchMove = (e) => {
			const g = gestureRef.current;
			if (!g.active || g.mode !== "touch" || e.touches.length !== 1) return;
			const touch = e.touches[0];
			moveGesture(touch.clientX, touch.clientY);
		};
		const handleTouchEnd = () => {
			if (gestureRef.current.mode === "touch") endGesture();
		};
		const handlePointerDown = (e) => {
			if (!e.isPrimary) return;
			if (gestureRef.current.active && gestureRef.current.mode === "touch") return;
			const isTouchOrPen = e.pointerType === "touch" || e.pointerType === "pen";
			const isTabletLeftBezel = window.innerWidth <= 1180 && e.clientX <= 40;
			if (!isTouchOrPen && !isTabletLeftBezel) return;
			beginGesture("pointer", e.target, e.clientX, e.clientY, e.pointerId);
		};
		const handlePointerMove = (e) => {
			const g = gestureRef.current;
			if (!g.active || g.mode !== "pointer" || g.pointerId !== e.pointerId) return;
			moveGesture(e.clientX, e.clientY);
		};
		const handlePointerUp = (e) => {
			const g = gestureRef.current;
			if (g.mode === "pointer" && g.pointerId === e.pointerId) endGesture();
		};
		window.addEventListener("touchstart", handleTouchStart, { passive: true });
		window.addEventListener("touchmove", handleTouchMove, { passive: true });
		window.addEventListener("touchend", handleTouchEnd, { passive: true });
		window.addEventListener("touchcancel", reset, { passive: true });
		window.addEventListener("pointerdown", handlePointerDown, { passive: true });
		window.addEventListener("pointermove", handlePointerMove, { passive: true });
		window.addEventListener("pointerup", handlePointerUp, { passive: true });
		window.addEventListener("pointercancel", reset, { passive: true });
		return () => {
			window.removeEventListener("touchstart", handleTouchStart);
			window.removeEventListener("touchmove", handleTouchMove);
			window.removeEventListener("touchend", handleTouchEnd);
			window.removeEventListener("touchcancel", reset);
			window.removeEventListener("pointerdown", handlePointerDown);
			window.removeEventListener("pointermove", handlePointerMove);
			window.removeEventListener("pointerup", handlePointerUp);
			window.removeEventListener("pointercancel", reset);
		};
	}, [enabled]);
	return state;
}
// src/hooks/useTheme.ts
var STORAGE_KEY = "placefest_theme";
var MANUAL_KEY = "placefest_theme_manual";
function getTimeBasedTheme(date = /* @__PURE__ */ new Date()) {
	const hour = date.getHours();
	return hour >= 6 && hour < 18 ? "light" : "dark";
}
function hasManualOverride() {
	if (typeof window === "undefined") return false;
	try {
		return window.localStorage.getItem(MANUAL_KEY) === "1";
	} catch {
		return false;
	}
}
function getInitialTheme() {
	if (typeof window === "undefined") return "dark";
	try {
		if (window.localStorage.getItem(MANUAL_KEY) === "1") {
			const saved = window.localStorage.getItem(STORAGE_KEY);
			if (saved === "light" || saved === "dark") return saved;
		}
	} catch {}
	return getTimeBasedTheme();
}
function useTheme() {
	const [theme, setThemeState] = (0, import_react.useState)(getInitialTheme);
	const isManualRef = (0, import_react.useRef)(hasManualOverride());
	(0, import_react.useEffect)(() => {
		const root = document.documentElement;
		if (theme === "dark") root.classList.add("dark");
		else root.classList.remove("dark");
		const themeColorMeta = document.querySelector("meta[name=\"theme-color\"]");
		if (themeColorMeta) themeColorMeta.setAttribute("content", theme === "dark" ? "#1C1F24" : "#E2E5E9");
	}, [theme]);
	(0, import_react.useEffect)(() => {
		if (isManualRef.current) return;
		const intervalId = window.setInterval(() => {
			if (isManualRef.current) return;
			const next = getTimeBasedTheme();
			setThemeState((prev) => prev === next ? prev : next);
		}, 6e4);
		return () => window.clearInterval(intervalId);
	}, []);
	const persistManualTheme = (0, import_react.useCallback)((nextTheme) => {
		isManualRef.current = true;
		try {
			window.localStorage.setItem(STORAGE_KEY, nextTheme);
			window.localStorage.setItem(MANUAL_KEY, "1");
		} catch {}
	}, []);
	const setTheme = (0, import_react.useCallback)((nextOrUpdater) => {
		setThemeState((prev) => {
			const resolved = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
			persistManualTheme(resolved);
			return resolved;
		});
	}, [persistManualTheme]);
	const toggleTheme = (0, import_react.useCallback)(() => {
		setTheme((prev) => prev === "dark" ? "light" : "dark");
	}, [setTheme]);
	return {
		theme,
		isDark: theme === "dark",
		setTheme,
		toggleTheme
	};
}
// src/App.tsx
var AnalyticsView = (0, import_react.lazy)(() => __vitePreload(() => import("./AnalyticsView-CwP2398G.js").then((m) => ({ default: m.AnalyticsView })), __vite__mapDeps([8,1,4,5,6,9])));
var CabinetView = (0, import_react.lazy)(() => __vitePreload(() => import("./CabinetView-DLV4tQD-.js").then((m) => ({ default: m.CabinetView })), __vite__mapDeps([10,1,4,5,6,9])));
var EventDetailView = (0, import_react.lazy)(() => __vitePreload(() => import("./EventDetailView-DXwQIEs-.js").then((m) => ({ default: m.EventDetailView })), __vite__mapDeps([11,1,4,5,6,7,12,13])));
var InviteLandingView = (0, import_react.lazy)(() => __vitePreload(() => import("./InviteLandingView-Dde6Jvng.js").then((m) => ({ default: m.InviteLandingView })), __vite__mapDeps([14,1,4,5,6,12,13])));
var JudgingView = (0, import_react.lazy)(() => __vitePreload(() => import("./JudgingView-Dy9cCmYQ.js").then((m) => ({ default: m.JudgingView })), __vite__mapDeps([15,1,4,5,6,9])));
var OrganizerStudioView = (0, import_react.lazy)(() => __vitePreload(() => import("./OrganizerStudioView-DIxusMrr.js").then((m) => ({ default: m.OrganizerStudioView })), __vite__mapDeps([16,1,4,5,6,17,13,2,3,9])));
var OwnerAdminView = (0, import_react.lazy)(() => __vitePreload(() => import("./OwnerAdminView-BTC0z1Az.js").then((m) => ({ default: m.OwnerAdminView })), __vite__mapDeps([18,1,4,5,6,9])));
var SetupWizardView = (0, import_react.lazy)(() => __vitePreload(() => import("./SetupWizardView-CRFEmKKm.js").then((m) => ({ default: m.SetupWizardView })), __vite__mapDeps([19,1,4,5,6])));
var StandingsView = (0, import_react.lazy)(() => __vitePreload(() => import("./StandingsView-DWdGv-G9.js").then((m) => ({ default: m.StandingsView })), __vite__mapDeps([20,1,4,5,6,9])));
var MeshBackdrop = ({ isDark, className }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
	"aria-hidden": "true",
	className,
	children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute inset-0 transition-opacity duration-300",
			style: { background: isDark ? "radial-gradient(120% 100% at 15% 0%, #242830 0%, #121316 58%, #181B20 100%)" : "radial-gradient(120% 100% at 15% 0%, #E7EAEE 0%, #D5D9DF 58%, #E2E5E9 100%)" }
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `mesh-orb mesh-orb-1 absolute -top-28 -left-24 h-[30rem] w-[30rem] rounded-full ${isDark ? "bg-[#4B515A]/45" : "bg-white/80"}` }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `mesh-orb mesh-orb-2 absolute top-12 -right-24 h-[28rem] w-[28rem] rounded-full ${isDark ? "bg-[#FF5F00]/26" : "bg-[#FF5F00]/22"}` }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `mesh-orb mesh-orb-3 absolute bottom-[-8rem] left-[16%] h-[32rem] w-[32rem] rounded-full ${isDark ? "bg-[#3A4049]/50" : "bg-[#9CA4B0]/45"}` }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `mesh-orb mesh-orb-1 absolute bottom-[10%] right-[12%] h-[22rem] w-[22rem] rounded-full ${isDark ? "bg-[#FF6E1A]/20" : "bg-[#FF7A2E]/18"}` })
	]
});
function App() {
	const [navState, setNavState] = (0, import_react.useState)({
		view: "catalog",
		eventId: null,
		direction: "push"
	});
	const view = navState.view;
	const selectedEventId = navState.eventId;
	const navDirection = navState.direction;
	const [navHistory, setNavHistory] = (0, import_react.useState)([]);
	const navStateRef = (0, import_react.useRef)(navState);
	navStateRef.current = navState;
	const navHistoryRef = (0, import_react.useRef)(navHistory);
	navHistoryRef.current = navHistory;
	const scrollToTop = (0, import_react.useCallback)(() => {
		window.scrollTo({
			top: 0,
			behavior: "auto"
		});
	}, []);
	const setView = (0, import_react.useCallback)((nextView, nextEventId, direction = "push") => {
		setNavState((prev) => ({
			view: nextView,
			eventId: nextEventId !== void 0 ? nextEventId : prev.eventId,
			direction
		}));
	}, []);
	const [organizerStartCreate, setOrganizerStartCreate] = (0, import_react.useState)(false);
	const [inviteToken, setInviteToken] = (0, import_react.useState)(null);
	const [user, setUser] = (0, import_react.useState)(null);
	const [roles, setRoles] = (0, import_react.useState)(null);
	const [authModalOpen, setAuthModalOpen] = (0, import_react.useState)(false);
	const [authModalMode, setAuthModalMode] = (0, import_react.useState)("login");
	const [twoFaModalOpen, setTwoFaModalOpen] = (0, import_react.useState)(false);
	const [twoFaModalMode, setTwoFaModalMode] = (0, import_react.useState)("warn_prompt");
	const [showLegalModal, setShowLegalModal] = (0, import_react.useState)(false);
	const [verifyLinkState, setVerifyLinkState] = (0, import_react.useState)({
		open: false,
		loading: false,
		ok: false,
		message: ""
	});
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const { theme, isDark, setTheme, toggleTheme } = useTheme();
	const { lang, setLang, t } = useLanguage();
	const [setupStatus, setSetupStatus] = (0, import_react.useState)(null);
	const [setupChecked, setSetupChecked] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const params = new URLSearchParams(window.location.search);
		const wantsSetup = params.get("setup") === "1" || window.location.pathname === "/setup";
		apiRequest("/setup/status").then((res) => {
			setSetupStatus(res);
			if (res.setupRequired || wantsSetup) setView("setup");
			else refreshRoles();
		}).catch(() => {
			refreshRoles();
		}).finally(() => {
			setSetupChecked(true);
		});
		const qInvite = params.get("invite");
		if (qInvite) {
			setInviteToken(qInvite);
			setView("invite");
			return;
		}
		const pathMatch = window.location.pathname.match(/^\/invite\/([^/]+)/);
		if (pathMatch) {
			setInviteToken(pathMatch[1]);
			setView("invite");
		}
		const qVerifyToken = params.get("verify_email") || (window.location.pathname === "/verify-email" ? params.get("token") : null);
		if (qVerifyToken) {
			setVerifyLinkState({
				open: true,
				loading: true,
				ok: false,
				message: ""
			});
			try {
				const cleanUrl = window.location.pathname === "/verify-email" ? "/" : window.location.pathname;
				window.history.replaceState({}, "", cleanUrl);
			} catch {}
			apiRequest("/auth/verify-email/link", {
				method: "POST",
				body: JSON.stringify({ token: qVerifyToken })
			}).then(() => {
				setVerifyLinkState({
					open: true,
					loading: false,
					ok: true,
					message: ""
				});
				setUser((prev) => prev ? {
					...prev,
					email_verified: 1
				} : prev);
				refreshRoles();
			}).catch((err) => {
				setVerifyLinkState({
					open: true,
					loading: false,
					ok: false,
					message: err instanceof ApiError ? err.message : ""
				});
			});
		}
	}, []);
	const refreshRoles = async () => {
		try {
			const res = await apiRequest("/users/me");
			setUser(res.user);
			const nextRoles = {
				globalRoles: res.globalRoles,
				eventRoles: res.eventRoles,
				participationRoles: res.participationRoles
			};
			setRoles(nextRoles);
			return nextRoles;
		} catch (err) {
			if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
				setAuthToken(null);
				setUser(null);
				setRoles(null);
			}
			return null;
		}
	};
	const resolveRoleSummary = (r) => {
		const hasGlobal = (code) => Boolean(r?.globalRoles.some((g) => g.role_code === code));
		const hasEvent = (code) => Boolean(r?.eventRoles.some((e) => e.role_code === code));
		const uOwner = hasGlobal("owner");
		const uEventAdmin = hasGlobal("event_admin") || hasEvent("event_admin");
		const uOrganizer = hasGlobal("organizer") || hasEvent("organizer");
		const uJudge = hasGlobal("judge") || hasEvent("judge");
		return {
			uOwner,
			uEventAdmin,
			uOrganizer,
			uJudge,
			uPrivileged: uOwner || uEventAdmin || uOrganizer || uJudge
		};
	};
	const handleAuthenticated = async (token, nextUser, opts) => {
		setAuthToken(token);
		setUser(nextUser);
		let resolvedRoles = opts?.roles ?? null;
		if (resolvedRoles) setRoles(resolvedRoles);
		else resolvedRoles = await refreshRoles();
		if (opts?.fromLogin && resolvedRoles) {
			const { uOwner, uEventAdmin, uOrganizer, uJudge, uPrivileged } = resolveRoleSummary(resolvedRoles);
			if (navStateRef.current.view !== "invite") {
				const targetView = uOwner ? "admin" : uEventAdmin || uOrganizer ? "organizer" : uJudge ? "judging" : "cabinet";
				setNavHistory((prev) => [...prev.slice(-19), {
					view: navStateRef.current.view,
					eventId: navStateRef.current.eventId
				}]);
				setNavState({
					view: targetView,
					eventId: navStateRef.current.eventId,
					direction: "push"
				});
				try {
					window.history.pushState({
						pfView: targetView,
						pfEventId: navStateRef.current.eventId
					}, "");
				} catch {}
				scrollToTop();
			}
			if (uPrivileged && !nextUser.two_fa_enabled) {
				setTwoFaModalMode("warn_prompt");
				setTwoFaModalOpen(true);
			}
		}
	};
	const handleLogout = () => {
		apiRequest("/auth/logout", { method: "POST" }).catch(() => {});
		setAuthToken(null);
		setUser(null);
		setRoles(null);
		setTwoFaModalOpen(false);
		setNavHistory([]);
		if (view === "admin" || view === "analytics" || view === "organizer" || view === "judging" || view === "cabinet") setNavState({
			view: "catalog",
			eventId: null,
			direction: "pop"
		});
	};
	const { uOwner: isOwner, uEventAdmin: isEventAdmin, uOrganizer: isOrganizer, uJudge: isJudge } = resolveRoleSummary(roles);
	const hasOrganizerAccess = isOwner || isEventAdmin || isOrganizer;
	const hasJudgingAccess = isOwner || isEventAdmin || isJudge;
	const hasAnalyticsAccess = isOwner || isEventAdmin || isOrganizer;
	const pushAndNavigate = (0, import_react.useCallback)((nextView, nextEventId = navStateRef.current.eventId) => {
		const curr = navStateRef.current;
		if (nextView === curr.view && nextEventId === curr.eventId) return;
		if (curr.view !== "setup") setNavHistory((prev) => [...prev.slice(-19), {
			view: curr.view,
			eventId: curr.eventId
		}]);
		setNavState({
			view: nextView,
			eventId: nextEventId,
			direction: "push"
		});
		try {
			window.history.pushState({
				pfView: nextView,
				pfEventId: nextEventId
			}, "");
		} catch {}
		scrollToTop();
	}, [scrollToTop]);
	const goBack = (0, import_react.useCallback)(() => {
		const stack = navHistoryRef.current;
		if (stack.length === 0) {
			if (navStateRef.current.view !== "catalog") {
				setNavState({
					view: "catalog",
					eventId: null,
					direction: "pop"
				});
				scrollToTop();
			}
			return;
		}
		const nextStack = [...stack];
		const target = nextStack.pop();
		setNavHistory(nextStack);
		setNavState({
			view: target.view,
			eventId: target.eventId,
			direction: "pop"
		});
		scrollToTop();
	}, [scrollToTop]);
	(0, import_react.useEffect)(() => {
		const handlePopState = () => {
			const stack = navHistoryRef.current;
			if (stack.length > 0) {
				const nextStack = [...stack];
				const target = nextStack.pop();
				setNavHistory(nextStack);
				setNavState({
					view: target.view,
					eventId: target.eventId,
					direction: "pop"
				});
				scrollToTop();
			} else if (navStateRef.current.view !== "catalog" && navStateRef.current.view !== "setup") {
				setNavState({
					view: "catalog",
					eventId: null,
					direction: "pop"
				});
				scrollToTop();
			}
		};
		window.addEventListener("popstate", handlePopState);
		return () => window.removeEventListener("popstate", handlePopState);
	}, [scrollToTop]);
	const swipeEnabled = (navHistory.length > 0 || view !== "catalog") && view !== "setup" && !authModalOpen && !twoFaModalOpen && !showLegalModal;
	const { swipeOffset, isSwiping, readyToTrigger } = useSwipeBack({
		enabled: swipeEnabled,
		onBack: goBack
	});
	const openEvent = (id) => {
		pushAndNavigate("event_detail", id);
	};
	const openStandings = (id) => {
		pushAndNavigate("standings", id);
	};
	const openOrganizer = (id) => {
		setOrganizerStartCreate(false);
		pushAndNavigate("organizer", id);
	};
	const openCreateEvent = () => {
		setOrganizerStartCreate(true);
		pushAndNavigate("organizer", selectedEventId);
	};
	const openJudging = (id) => {
		pushAndNavigate("judging", id);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-screen flex flex-col text-foreground",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MeshBackdrop, {
				isDark,
				className: "fixed inset-0 -z-10 overflow-hidden pointer-events-none"
			}),
			!setupStatus?.setupRequired && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MeshBackdrop, {
				isDark,
				className: "fixed inset-0 z-30 overflow-hidden pointer-events-none chrome-backdrop-veil"
			}),
			!setupStatus?.setupRequired && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {
				currentView: view,
				onNavigate: (next) => {
					setOrganizerStartCreate(false);
					pushAndNavigate(next, selectedEventId);
				},
				user,
				isOwner,
				hasOrganizerAccess,
				hasJudgingAccess,
				hasAnalyticsAccess,
				onOpenAuth: () => {
					setAuthModalMode("login");
					setAuthModalOpen(true);
				},
				theme,
				onToggleTheme: toggleTheme,
				searchQuery,
				onSearchChange: setSearchQuery
			}),
			isSwiping && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"data-testid": "swipe-back-indicator",
				"aria-label": t.nav.swipeBackHint,
				className: `pointer-events-none fixed left-3 top-1/2 z-50 flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-2xl shadow-xl transition-colors duration-150 ${readyToTrigger ? "border-primary bg-primary text-primary-foreground" : "border-white/70 dark:border-white/30 bg-white/85 dark:bg-[#242528]/85 text-foreground"}`,
				style: {
					transform: `translate3d(${Math.min(28, swipeOffset * .28)}px, -50%, 0) scale(${readyToTrigger ? 1.08 : .88 + Math.min(.16, swipeOffset / 500)})`,
					opacity: Math.min(1, swipeOffset / 28)
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: `mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-clip pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] ${!setupStatus?.setupRequired ? "pt-[calc(4.5rem+var(--app-top-inset))]" : "pt-8 sm:pt-10"} pb-[calc(5.25rem+var(--app-bottom-inset))] md:pb-12 ${swipeEnabled ? "touch-pan-y" : ""}`,
				style: isSwiping ? {
					transform: `translate3d(${swipeOffset * .18}px, 0, 0)`,
					transition: "none"
				} : { transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)" },
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: navDirection === "pop" ? "animate-ios-pop" : "animate-ios-push",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Suspense, {
						fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "py-24 text-center text-sm text-muted-foreground",
							children: t.loadingApp
						}),
						children: [
							!setupChecked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "py-24 text-center text-sm text-muted-foreground",
								children: t.loadingApp
							}),
							setupChecked && view === "setup" && setupStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SetupWizardView, {
								status: setupStatus,
								onInstalled: (token, nextUser) => {
									setSetupStatus({
										setupRequired: false,
										driver: "postgres",
										locked: true,
										hasOwner: true
									});
									window.history.replaceState({}, "", "/");
									handleAuthenticated(token, nextUser);
									setView("catalog");
								},
								onBackToPortal: () => {
									window.history.replaceState({}, "", "/");
									setView("catalog");
								}
							}),
							setupChecked && !setupStatus?.setupRequired && view === "catalog" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CatalogView, {
								onSelectEvent: openEvent,
								onOpenStandings: openStandings,
								onOpenCabinet: () => pushAndNavigate("cabinet"),
								searchQuery,
								onSearchChange: setSearchQuery,
								isDark
							}),
							view === "event_detail" && selectedEventId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventDetailView, {
								eventId: selectedEventId,
								user,
								onBack: goBack,
								onOpenStandings: openStandings,
								onOpenOrganizer: openOrganizer,
								onOpenJudging: openJudging,
								onAuthenticated: handleAuthenticated,
								onOpenAuth: () => {
									setAuthModalMode("login");
									setAuthModalOpen(true);
								}
							}),
							view === "standings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StandingsView, {
								initialEventId: selectedEventId,
								user,
								onOpenAuth: () => {
									setAuthModalMode("login");
									setAuthModalOpen(true);
								}
							}),
							view === "cabinet" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CabinetView, {
								user,
								onOpenAuth: () => {
									setAuthModalMode("login");
									setAuthModalOpen(true);
								},
								onLogout: handleLogout,
								onSelectEvent: openEvent,
								onOpenOrganizer: openOrganizer,
								onCreateEvent: openCreateEvent,
								onOpenJudging: openJudging,
								onOpenAdmin: () => pushAndNavigate("admin"),
								onOpenTwoFa: (mode) => {
									setTwoFaModalMode(mode);
									setTwoFaModalOpen(true);
								},
								onUserUpdated: refreshRoles
							}),
							view === "organizer" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrganizerStudioView, {
								user,
								initialEventId: selectedEventId,
								initialCreateMode: organizerStartCreate,
								onConsumeCreateMode: () => setOrganizerStartCreate(false),
								onOpenAuth: () => {
									setAuthModalMode("login");
									setAuthModalOpen(true);
								},
								onOpenJudging: openJudging,
								onOpenStandings: openStandings
							}),
							view === "judging" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(JudgingView, {
								user,
								initialEventId: selectedEventId,
								onOpenAuth: () => {
									setAuthModalMode("login");
									setAuthModalOpen(true);
								},
								onOpenStandings: openStandings
							}),
							view === "analytics" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnalyticsView, {
								user,
								isDark,
								onOpenAuth: () => {
									setAuthModalMode("login");
									setAuthModalOpen(true);
								}
							}),
							view === "admin" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OwnerAdminView, {
								user,
								isOwner,
								onOpenOwnerClaim: () => {
									setAuthModalMode(setupStatus?.hasOwner ? "login" : "owner");
									setAuthModalOpen(true);
								}
							}),
							view === "invite" && inviteToken && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InviteLandingView, {
								token: inviteToken,
								user,
								onAuthenticated: handleAuthenticated,
								onOpenAuth: () => {
									setAuthModalMode("login");
									setAuthModalOpen(true);
								},
								onDone: (eventId) => {
									window.history.replaceState({}, "", "/");
									setInviteToken(null);
									openEvent(eventId);
								}
							})
						]
					})
				}, `${view}-${selectedEventId ?? "root"}`)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "relative hidden md:block mx-auto w-full max-w-6xl pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] pb-8",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "liquid-glass w-full min-h-14 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2 rounded-[28px] lg:rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 px-4 sm:px-5 py-2 lg:py-0 text-xs text-muted-foreground backdrop-blur-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2.5 shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-2 font-bold tracking-tight text-foreground shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: "/logo.png",
								alt: "PlaceFest",
								className: "h-5 w-5 rounded-full object-cover shrink-0 bg-white"
							}), "PlaceFest"]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-end gap-2 lg:gap-3 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center rounded-full border border-white/60 dark:border-white/25 bg-white/45 dark:bg-white/10 p-0.5 backdrop-blur-xl",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setLang("ru"),
									className: `w-9 rounded-full py-1 text-center text-[11px] font-bold transition-colors cursor-pointer ${lang === "ru" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
									children: "RU"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setLang("en"),
									className: `w-9 rounded-full py-1 text-center text-[11px] font-bold transition-colors cursor-pointer ${lang === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
									children: "EN"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center rounded-full border border-white/60 dark:border-white/25 bg-white/45 dark:bg-white/10 p-0.5 backdrop-blur-xl",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setTheme("dark"),
									className: `inline-flex min-w-[74px] items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${theme === "dark" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "h-3 w-3 shrink-0" }), t.nav.darkShort]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setTheme("light"),
									className: `inline-flex min-w-[74px] items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${theme === "light" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-3 w-3 shrink-0" }), t.nav.lightShort]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setShowLegalModal(true),
								className: "hover:text-foreground transition-colors cursor-pointer whitespace-nowrap",
								children: t.footer.legal
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, { compact: true })
						]
					})]
				})
			}),
			!setupStatus?.setupRequired && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileBottomNav, {
				currentView: view,
				onNavigate: (next) => {
					setOrganizerStartCreate(false);
					pushAndNavigate(next, selectedEventId);
				},
				isOwner,
				hasOrganizerAccess,
				hasJudgingAccess
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineIndicator, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthModal, {
				open: authModalOpen,
				onClose: () => setAuthModalOpen(false),
				onAuthenticated: handleAuthenticated,
				initialMode: authModalMode
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TwoFactorSetupModal, {
				open: twoFaModalOpen,
				mode: twoFaModalMode,
				onClose: () => setTwoFaModalOpen(false),
				onStatusChanged: (enabled) => {
					setUser((prev) => prev ? {
						...prev,
						two_fa_enabled: enabled ? 1 : 0
					} : prev);
					refreshRoles();
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: showLegalModal,
				onOpenChange: setShowLegalModal,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "max-w-lg",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						className: "text-base",
						children: t.footer.legalTitle
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
						className: "pt-2 text-xs leading-relaxed text-muted-foreground",
						children: t.footer.legalBody
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "default",
						className: "mt-4 w-full",
						onClick: () => setShowLegalModal(false),
						children: t.footer.close
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: verifyLinkState.open,
				onOpenChange: (open) => setVerifyLinkState((prev) => ({
					...prev,
					open
				})),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						className: "text-base",
						children: t.cabinet.verifyLinkModalTitle
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
						className: `pt-2 text-sm leading-relaxed ${verifyLinkState.loading ? "text-muted-foreground" : verifyLinkState.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`,
						children: verifyLinkState.loading ? t.cabinet.verifyLinkChecking : verifyLinkState.ok ? t.cabinet.verifyLinkOk : verifyLinkState.message || t.cabinet.verifyLinkFailed
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "default",
						className: "mt-4 w-full",
						onClick: () => setVerifyLinkState((prev) => ({
							...prev,
							open: false
						})),
						children: t.footer.close
					})]
				})
			})
		]
	});
}
// src/main.tsx
if ("serviceWorker" in navigator) registerSW({ immediate: true });
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {}) }));
export { AlertDescription as A, Dialog as C, DialogTitle as D, DialogHeader as E, createIdempotencyKey as F, setAuthToken as I, __vitePreload as L, useLanguage as M, ApiError as N, Button as O, apiRequest as P, Textarea as S, DialogDescription as T, resolveStageRegistrationState as _, formatStageTimeWindow as a, Input as b, getEventLifecycleState as c, hasEventEnded as d, hasEventStarted as f, resolveEventRegistrationState as g, pickNearestStage as h, CityAutocomplete as i, cn as j, Alert as k, getLocalDateIso as l, hasStageStarted as m, LifecycleBadge as n, getAllowedMetricsForFormat as o, hasStageEnded as p, getLifecycleLabel as r, getDefaultMetricForFormat as s, Card as t, getStageLifecycleState as u, TabsList as v, DialogContent as w, Select as x, TabsTrigger as y };
