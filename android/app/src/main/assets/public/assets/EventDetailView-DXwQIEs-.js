import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { Ct as Clock, D as Settings, Dt as CircleAlert, Nt as Calendar, R as Navigation, Rt as ArrowLeft, St as CloudFog, U as MapPin, Y as LoaderCircle, b as Sun, bt as CloudSnow, d as Users, g as Trophy, l as Wind, st as Gavel, xt as CloudRain, yt as Cloud } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { A as AlertDescription, M as useLanguage, O as Button, P as apiRequest, a as formatStageTimeWindow, c as getEventLifecycleState, h as pickNearestStage, k as Alert, n as LifecycleBadge, t as Card, u as getStageLifecycleState } from "./index-QR6csA99.js";
import { i as triggerAnchorNavigation, n as detectNavigatorPlatform, r as getCurrentUserCoords, t as buildNavigatorLinks } from "./navigation-BBbUozqM.js";
import { t as ApplicationModal } from "./ApplicationModal-COvV4r8V.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/EventDetailView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var EventDetailView = ({ eventId, user, onBack, onOpenStandings, onOpenOrganizer, onOpenJudging, onAuthenticated, onOpenAuth }) => {
	const { t, formatDate, getFormatLabel, getMetricLabel, getAppStatusLabel, getCountryName, getCityName } = useLanguage();
	const [event, setEvent] = (0, import_react.useState)(null);
	const [stages, setStages] = (0, import_react.useState)([]);
	const [fields, setFields] = (0, import_react.useState)([]);
	const [teams, setTeams] = (0, import_react.useState)([]);
	const [access, setAccess] = (0, import_react.useState)(null);
	const [weather, setWeather] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [applyOpen, setApplyOpen] = (0, import_react.useState)(false);
	const [userCoords, setUserCoords] = (0, import_react.useState)(null);
	const [locatingRoute, setLocatingRoute] = (0, import_react.useState)(false);
	const [routePanelOpen, setRoutePanelOpen] = (0, import_react.useState)(false);
	const loadDetail = () => {
		setLoading(true);
		setError(null);
		apiRequest(`/events/${eventId}`).then((detail) => {
			setEvent(detail.event);
			setStages(detail.stages);
			setFields(detail.fields);
			setTeams(detail.teams);
			setAccess(detail.myAccess);
		}).catch((err) => setError(err.message || t.detail.loadError)).finally(() => setLoading(false));
	};
	(0, import_react.useEffect)(() => {
		loadDetail();
	}, [eventId, user?.id]);
	(0, import_react.useEffect)(() => {
		if (!event) return;
		apiRequest(`/widgets/live?lat=${event.lat}&lng=${event.lng}`).then((res) => setWeather(res.weather)).catch(() => {});
	}, [event]);
	(0, import_react.useEffect)(() => {
		if (typeof navigator === "undefined" || !navigator.permissions?.query) return;
		navigator.permissions.query({ name: "geolocation" }).then((status) => {
			if (status.state === "granted") getCurrentUserCoords(2500).then((coords) => {
				if (coords) setUserCoords(coords);
			});
		}).catch(() => {});
	}, []);
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 animate-pulse",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-8 w-40 rounded bg-muted" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-72 rounded-xl bg-card border border-border" })]
	});
	if (error || !event) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
		variant: "destructive",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error || t.detail.notFound })
	});
	const cityLabel = getCityName(event);
	const countryLabel = getCountryName({
		iso: event.country_iso,
		name_ru: event.country_name,
		name_en: event.country_name_en
	});
	const isEventCancelled = event.status === "cancelled";
	const activeStages = stages.filter((st) => st.status !== "cancelled");
	const allStagesCancelled = stages.length > 0 && activeStages.length === 0;
	const nearestStage = event.nearest_stage || pickNearestStage(stages, event);
	const eventLifecycle = getEventLifecycleState(event, stages);
	const nearestStageLifecycle = nearestStage ? getStageLifecycleState(nearestStage, event) : null;
	const hasAnyOpenStage = activeStages.some((st) => getStageLifecycleState(st, event).registration.isOpen);
	const canApplyNow = !isEventCancelled && !access?.staffConflictBlocked && (stages.length > 0 ? hasAnyOpenStage : eventLifecycle.registration.isOpen);
	const nearestTimeWin = nearestStage ? formatStageTimeWindow(nearestStage.start_time, nearestStage.end_time) : null;
	const routeAddress = nearestStage?.venue_address || event.venue_address || `${cityLabel}, ${countryLabel}`;
	const routeLat = Number(nearestStage?.venue_lat ?? event.venue_lat ?? event.lat);
	const routeLng = Number(nearestStage?.venue_lng ?? event.venue_lng ?? event.lng);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onBack,
				className: "inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-brand transition-colors cursor-pointer ios-press",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), t.detail.backToCatalog]
			}),
			isEventCancelled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
				variant: "destructive",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDescription, {
					className: "text-sm font-medium",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: t.detail.eventCancelledBanner }), event.cancel_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-1 text-xs font-normal",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t.detail.eventCancelReasonLabel }),
							" ",
							event.cancel_reason
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-7 relative overflow-hidden rounded-[28px] border border-white/65 dark:border-white/30 bg-[#141517] min-h-[280px] sm:min-h-[340px] lg:min-h-[380px] liquid-glass animate-ios-card flex flex-col",
					children: [event.image_url || event.image_mobile_url ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("picture", {
						className: "contents",
						children: [event.image_mobile_url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("source", {
							media: "(max-width: 639px)",
							srcSet: event.image_mobile_url
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: event.image_url || event.image_mobile_url || "",
							alt: event.title,
							decoding: "async",
							referrerPolicy: "no-referrer",
							className: "absolute inset-0 h-full w-full object-cover"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121316]/90 via-[#121316]/30 to-[#121316]/15" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-300",
						children: getFormatLabel(event.format)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: weather && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#121316]/75 px-3.5 py-1.5 text-xs text-white backdrop-blur-xl max-w-full",
								children: [
									weather.weatherCode <= 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-3.5 w-3.5 shrink-0 text-[#FF5F00]" }) : weather.weatherCode === 45 || weather.weatherCode === 48 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudFog, { className: "h-3.5 w-3.5 shrink-0 text-slate-300" }) : weather.weatherCode >= 71 && weather.weatherCode <= 77 || weather.weatherCode >= 85 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSnow, { className: "h-3.5 w-3.5 shrink-0 text-slate-100" }) : weather.weatherCode >= 51 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudRain, { className: "h-3.5 w-3.5 shrink-0 text-[#FF6E1A]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cloud, { className: "h-3.5 w-3.5 shrink-0 text-slate-200" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-bold tabular-nums",
										children: [
											weather.temp > 0 ? "+" : "",
											weather.temp,
											"°"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-300 inline-flex items-center gap-1 font-mono tabular-nums",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wind, { className: "h-3 w-3 shrink-0 text-[#FF6E1A]" }),
											weather.windSpeed,
											" ",
											t.detail.windUnit
										]
									})
								]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-end justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 text-xs text-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-semibold text-[#FF6E1A]",
									children: getFormatLabel(event.format)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-0.5 font-medium break-words",
									children: [
										cityLabel,
										", ",
										countryLabel
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-left sm:text-right font-mono text-xs text-white tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									formatDate(event.start_date),
									" — ",
									formatDate(event.end_date)
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-0.5 text-slate-300",
									children: event.team_limit === 0 ? t.detail.teamsUnlimited : `${t.detail.teamsUpTo} ${event.team_limit} ${t.detail.pplUnit}`
								})]
							})]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					variant: "matte",
					className: "lg:col-span-5 flex flex-col justify-between p-6 sm:p-7",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-mono text-xs text-brand",
								children: [
									getFormatLabel(event.format),
									" · ",
									cityLabel,
									", ",
									countryLabel
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
								phase: eventLifecycle.phase,
								kind: "event"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-2 font-display text-2xl sm:text-[1.65rem] font-extrabold leading-tight tracking-tight text-foreground [text-wrap:balance]",
							children: event.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm leading-relaxed text-muted-foreground",
							children: event.description
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "mt-6 grid grid-cols-2 gap-y-3.5 gap-x-4 border-t border-border pt-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-muted-foreground",
									children: t.detail.datesLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
									className: "mt-0.5 font-semibold font-mono text-foreground tabular-nums",
									children: [
										formatDate(event.start_date),
										" — ",
										formatDate(event.end_date)
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-muted-foreground",
									children: t.detail.deadlineLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold font-mono text-foreground tabular-nums",
									children: formatDate(event.application_deadline)
								})] }),
								event.registration_start_date && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-muted-foreground",
									children: t.detail.regStartLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold font-mono text-foreground tabular-nums",
									children: formatDate(event.registration_start_date)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-muted-foreground",
									children: t.detail.teamLimitLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold font-mono text-foreground tabular-nums",
									children: event.team_limit === 0 ? t.detail.unlimited : `${t.detail.upTo} ${event.team_limit} ${t.detail.pplUnit}`
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-muted-foreground",
									children: t.detail.autoAcceptLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold text-foreground",
									children: event.auto_accept ? t.detail.autoAcceptYes : t.detail.autoAcceptNo
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-muted-foreground",
									children: t.detail.staffPartLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold text-foreground",
									children: event.allow_staff_participation ? t.detail.allowed : t.detail.forbidden
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-muted-foreground",
									children: t.detail.organizerLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold text-foreground truncate",
									children: event.organizer_name
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-2 border-t border-border/60 pt-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dt", {
											className: "text-muted-foreground flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 text-brand" }), t.detail.venueLabel]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "mt-1 font-semibold text-foreground",
											children: event.venue_address ? event.venue_address : `${cityLabel}, ${countryLabel} (${t.detail.venueCityFallback})`
										}),
										event.venue_lat !== null && event.venue_lat !== void 0 && event.venue_lng !== null && event.venue_lng !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
											className: "mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums",
											children: [
												t.detail.venueCoordsPrefix,
												" ",
												Number(event.venue_lat).toFixed(5),
												",",
												" ",
												Number(event.venue_lng).toFixed(5)
											]
										})
									]
								})
							]
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 space-y-3 border-t border-border pt-5",
						children: [
							access?.staffConflictBlocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
								variant: "warning",
								className: "text-xs p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: t.detail.staffConflict.replace("{roles}", access.staffRoles.join(", ")) })]
							}),
							access?.myApplication ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-white/60 dark:border-white/25 bg-white/50 dark:bg-white/10 p-4 text-xs text-foreground backdrop-blur-xl",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-muted-foreground",
											children: [t.detail.applicationNum, access.myApplication.id]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-brand",
											children: getAppStatusLabel(access.myApplication.status)
										})]
									}),
									access.myApplication.stage_title && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1 font-medium text-foreground",
										children: [
											t.detail.stageRegisteredLabel,
											": «",
											access.myApplication.stage_title,
											"»"
										]
									}),
									access.myApplication.team_name && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1 font-medium text-foreground",
										children: [
											t.detail.teamPrefix,
											" «",
											access.myApplication.team_name,
											"»"
										]
									})
								]
							}) : isEventCancelled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-2xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs font-semibold text-red-700 dark:text-red-400",
								children: t.detail.eventCancelledBanner
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5",
								children: [
									nearestStage && nearestStageLifecycle ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-brand/35 bg-brand/8 p-3.5 text-xs space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-brand",
													children: t.detail.nearestStageBadge
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
													phase: nearestStageLifecycle.phase,
													kind: "stage"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-sm font-bold text-foreground",
												children: nearestStage.title
											}),
											(nearestStage.start_date || nearestTimeWin) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-muted-foreground tabular-nums",
												children: [nearestStage.start_date && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3 w-3 text-brand" }),
														formatDate(nearestStage.start_date),
														nearestStage.end_date && nearestStage.end_date !== nearestStage.start_date ? ` — ${formatDate(nearestStage.end_date)}` : ""
													]
												}), nearestTimeWin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-3 w-3 text-brand" }), nearestTimeWin]
												})]
											}),
											(nearestStageLifecycle.registration.effectiveRegStart || nearestStageLifecycle.registration.effectiveDeadline) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-mono text-[11px] text-muted-foreground tabular-nums",
												children: nearestStageLifecycle.registration.effectiveRegStart && nearestStageLifecycle.registration.effectiveDeadline ? `${t.lifecycle.regOpensPrefix} ${formatDate(nearestStageLifecycle.registration.effectiveRegStart)} ${t.lifecycle.regClosesPrefix} ${formatDate(nearestStageLifecycle.registration.effectiveDeadline)}` : nearestStageLifecycle.registration.effectiveRegStart ? `${t.lifecycle.regOpensPrefix} ${formatDate(nearestStageLifecycle.registration.effectiveRegStart)}` : `${t.detail.stageDeadlineLabel}: ${formatDate(nearestStageLifecycle.registration.effectiveDeadline)}`
											}),
											nearestStage.venue_address && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start gap-1.5 text-foreground/85 pt-0.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 text-brand shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: nearestStage.venue_address })]
											})
										]
									}) : allStagesCancelled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-2xl border border-red-500/30 bg-red-500/8 p-3 text-xs font-medium text-red-700 dark:text-red-400",
										children: t.detail.allStagesCancelledHint
									}) : null,
									eventLifecycle.phase === "in_progress" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-2xl border border-[#FF5F00]/35 bg-[#FF5F00]/10 p-3 text-xs font-medium text-[#CC4B00] dark:text-[#FF8533]",
										children: t.detail.eventInProgressBanner
									}),
									!canApplyNow && !allStagesCancelled && !access?.staffConflictBlocked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs font-medium text-amber-800 dark:text-amber-300",
										children: eventLifecycle.phase === "completed" ? t.detail.eventCompletedBanner : eventLifecycle.phase === "upcoming" || eventLifecycle.registration.reason === "not_started_yet" ? eventLifecycle.registration.effectiveRegStart ? t.detail.regNotStartedBanner.replace("{date}", formatDate(eventLifecycle.registration.effectiveRegStart)) : t.detail.regNotStartedNoDateBanner : t.detail.regClosedBanner
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										size: "lg",
										disabled: !canApplyNow,
										onClick: () => setApplyOpen(true),
										className: "w-full",
										children: stages.length > 0 && nearestStage ? t.detail.nearestStageApplyCta : t.detail.applyCta
									})
								]
							}),
							(() => {
								const targetLat = routeLat;
								const targetLng = routeLng;
								if (!(Number.isFinite(targetLat) && Number.isFinite(targetLng))) return null;
								const links = buildNavigatorLinks({
									lat: targetLat,
									lng: targetLng,
									address: routeAddress,
									title: nearestStage ? `${event.title} — ${nearestStage.title}` : event.title,
									fromCoords: userCoords
								});
								const { isMobile, isIOS } = detectNavigatorPlatform();
								const handleBuildRoute = async () => {
									setRoutePanelOpen(true);
									let coords = userCoords;
									if (!coords) {
										setLocatingRoute(true);
										coords = await getCurrentUserCoords(3500);
										setLocatingRoute(false);
										if (coords) setUserCoords(coords);
									}
									const freshLinks = buildNavigatorLinks({
										lat: targetLat,
										lng: targetLng,
										address: routeAddress,
										title: nearestStage ? `${event.title} — ${nearestStage.title}` : event.title,
										fromCoords: coords
									});
									triggerAnchorNavigation(freshLinks.primaryUrl);
								};
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										disabled: locatingRoute,
										onClick: handleBuildRoute,
										className: "w-full min-h-[42px] border-brand/45 text-foreground hover:border-brand",
										children: [locatingRoute ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin text-brand" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "h-4 w-4 text-brand" }), locatingRoute ? t.detail.locatingRouteBtn : t.detail.buildRouteBtn]
									}), routePanelOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-900/12 dark:border-white/20 bg-white/55 dark:bg-white/10 p-3 space-y-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] text-muted-foreground",
											children: userCoords ? `${t.detail.routeFromUserNote} (${userCoords.lat.toFixed(4)}, ${userCoords.lng.toFixed(4)})` : t.detail.routeCityCenterNote
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap gap-1.5",
											children: [
												isMobile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: links.yandexNaviUri,
													rel: "noopener noreferrer",
													className: "inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground hover:opacity-90",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "h-3 w-3" }), t.detail.routeOpenYandexNavi]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: links.yandexWebUrl,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "h-3 w-3 text-brand" }), t.detail.routeOpenYandexMaps]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: links.googleMapsUrl,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand",
													children: t.detail.routeOpenGoogleMaps
												}),
												isIOS && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: links.appleMapsUrl,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand",
													children: t.detail.routeOpenAppleMaps
												}),
												isMobile && !isIOS && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: links.geoUri,
													rel: "noopener noreferrer",
													className: "inline-flex items-center gap-1 rounded-full border border-slate-900/15 dark:border-white/25 bg-white/75 dark:bg-white/12 px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-brand",
													children: t.detail.routeOpenDeviceNav
												})
											]
										})]
									})]
								});
							})(),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										onClick: () => onOpenStandings(event.id),
										className: "flex-1 min-h-[42px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-4 w-4 text-brand" }), t.detail.standingsCta]
									}),
									access?.canJudge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										onClick: () => onOpenJudging(event.id),
										className: "min-h-[42px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, { className: "h-4 w-4" }), t.detail.judgingCta]
									}),
									access?.canManageEvent && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										onClick: () => onOpenOrganizer(event.id),
										className: "min-h-[42px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "h-4 w-4" }), t.detail.manageCta]
									})
								]
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
				children: [stages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "lg:col-span-7 p-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-bold text-foreground",
							children: t.detail.stagesTitle
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-xs text-muted-foreground tabular-nums",
							children: [
								t.detail.totalStages,
								": ",
								activeStages.length
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 divide-y divide-border",
						children: stages.map((st) => {
							const isNearest = nearestStage?.id === st.id;
							const isCancelled = st.status === "cancelled";
							const stageLifecycle = getStageLifecycleState(st, event);
							const timeWin = formatStageTimeWindow(st.start_time, st.end_time);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-3 py-3.5 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-w-0 flex-1 items-start gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-0.5 shrink-0 font-mono text-xs font-semibold text-muted-foreground tabular-nums",
										children: String(st.stage_order).padStart(2, "0")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 break-words space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													stageLifecycle.phase === "in_progress" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "h-2 w-2 rounded-[2px] bg-primary inline-block shrink-0",
														"aria-hidden": "true"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `font-semibold ${isCancelled ? "line-through text-muted-foreground" : "text-foreground"}`,
														children: st.title
													}),
													isNearest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "rounded-md bg-brand/15 px-2 py-0.5 text-[11px] font-semibold text-brand",
														children: t.detail.nearestStageBadge
													})
												]
											}),
											st.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-foreground/80 leading-relaxed",
												children: st.description
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														t.detail.metricPrefix,
														": ",
														getMetricLabel(st.metric_type),
														" ·",
														" ",
														t.detail.judgesPrefix,
														": ",
														st.judges_count
													] }),
													st.start_date && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 font-mono tabular-nums",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3 w-3 text-brand" }),
															formatDate(st.start_date),
															st.end_date && st.end_date !== st.start_date ? ` — ${formatDate(st.end_date)}` : ""
														]
													}),
													timeWin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 font-mono tabular-nums",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-3 w-3 text-brand" }), timeWin]
													})
												]
											}),
											st.venue_address && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex items-center gap-1 text-xs text-foreground/85",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3 w-3 text-brand shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: st.venue_address })]
											}),
											(stageLifecycle.registration.effectiveRegStart || stageLifecycle.registration.effectiveDeadline) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-mono text-[11px] text-muted-foreground tabular-nums",
												children: stageLifecycle.registration.effectiveRegStart && stageLifecycle.registration.effectiveDeadline ? `${t.lifecycle.regOpensPrefix} ${formatDate(stageLifecycle.registration.effectiveRegStart)} ${t.lifecycle.regClosesPrefix} ${formatDate(stageLifecycle.registration.effectiveDeadline)}` : stageLifecycle.registration.effectiveRegStart ? `${t.lifecycle.regOpensPrefix} ${formatDate(stageLifecycle.registration.effectiveRegStart)}` : `${t.detail.stageDeadlineLabel}: ${formatDate(stageLifecycle.registration.effectiveDeadline)}`
											}),
											isCancelled && st.cancel_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-xs text-red-700 dark:text-red-400",
												children: [
													t.detail.eventCancelReasonLabel,
													" ",
													st.cancel_reason
												]
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col items-end gap-1 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
										phase: stageLifecycle.phase,
										kind: "stage"
									}), st.status === "published" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-medium text-emerald-700 dark:text-emerald-400",
										children: t.detail.stagePublished
									})]
								})]
							}, st.id);
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					variant: "framed",
					className: `${stages.length > 0 ? "lg:col-span-5" : "lg:col-span-12"} p-6`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-base font-bold text-foreground",
							children: [
								t.detail.teamsTitle,
								" (",
								teams.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-muted-foreground inline-flex items-center gap-1 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 text-brand" }), cityLabel]
						})]
					}), teams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 text-sm text-muted-foreground",
						children: t.detail.noTeams
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 divide-y divide-border",
						children: teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 py-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 break-words",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-semibold text-foreground",
									children: tm.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-muted-foreground",
									children: [
										t.detail.captainLabel,
										": ",
										tm.captain_name
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "shrink-0 text-xs font-mono text-foreground/80 tabular-nums inline-flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-3.5 w-3.5 text-muted-foreground" }), event.team_limit > 0 ? `${tm.members_count}/${event.team_limit}` : tm.members_count]
							})]
						}, tm.id))
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApplicationModal, {
				open: applyOpen,
				onClose: () => setApplyOpen(false),
				event,
				stages,
				defaultStageId: nearestStage?.id ?? null,
				fields,
				user,
				onOpenLogin: () => {
					setApplyOpen(false);
					onOpenAuth();
				},
				onSuccess: (authUpdate) => {
					if (authUpdate) onAuthenticated(authUpdate.token, authUpdate.user);
					loadDetail();
				}
			})
		]
	});
};
export { EventDetailView };
