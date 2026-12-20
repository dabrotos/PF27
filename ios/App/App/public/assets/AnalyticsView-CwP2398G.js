const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/exportUtils-DSwy_Kcx.js","assets/index-QR6csA99.js","assets/rolldown-runtime-nwr4M8im.js","assets/vendor-react-DtrXlKma.js","assets/vendor-charts-DAthJ3pN.js","assets/vendor-ui-w955mjLP.js","assets/index-C7jIP5jL.css"])))=>i.map(i=>d[i]);
import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { ct as FileText, lt as FileSpreadsheet, mt as Download } from "./vendor-ui-w955mjLP.js";
import { a as CartesianGrid, i as Bar, l as require_react, n as YAxis, o as Tooltip, r as XAxis, s as ResponsiveContainer, t as BarChart } from "./vendor-charts-DAthJ3pN.js";
import { L as __vitePreload, M as useLanguage, O as Button, P as apiRequest, t as Card, x as Select } from "./index-QR6csA99.js";
import { a as TableHeader, i as TableHead, n as TableBody, o as TableRow, r as TableCell, t as Table } from "./table-DIeM6rNz.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/AnalyticsView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var AnalyticsView = ({ user, isDark = true, onOpenAuth }) => {
	const { t, lang, getFormatLabel, getCityName } = useLanguage();
	const [data, setData] = (0, import_react.useState)(null);
	const [selectedEventId, setSelectedEventId] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		if (!user) return;
		setLoading(true);
		const q = selectedEventId ? `?event_id=${selectedEventId}` : "";
		apiRequest(`/analytics/events${q}`).then((res) => setData(res)).catch(() => {}).finally(() => setLoading(false));
	}, [user, selectedEventId]);
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "mx-auto max-w-lg p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-bold text-foreground",
				children: t.analytics.guestTitle
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: t.analytics.guestDesc
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				size: "lg",
				onClick: onOpenAuth,
				className: "mt-5",
				children: t.analytics.loginBtn
			})
		]
	});
	const handleExport = async (fmt) => {
		if (!data) return;
		const { exportToCsv, exportToExcel, exportToPdf } = await __vitePreload(async () => {
			const { exportToCsv, exportToExcel, exportToPdf } = await import("./exportUtils-DSwy_Kcx.js");
			return {
				exportToCsv,
				exportToExcel,
				exportToPdf
			};
		}, __vite__mapDeps([0,1,2,3,4,5,6]));
		const headers = lang === "en" ? [
			"Event",
			"Format",
			"City",
			"Total",
			"Accepted",
			"Rejected",
			"Pending"
		] : [
			"Мероприятие",
			"Формат",
			"Город",
			"Всего заявок",
			"Принято",
			"Отклонено",
			"На рассмотрении"
		];
		const rows = data.eventsBreakdown.map((e) => [
			e.title,
			getFormatLabel(e.format),
			getCityName({
				name_ru: e.city,
				name_en: e.city_en
			}),
			e.total,
			e.accepted,
			e.rejected,
			e.pending
		]);
		const scopeLabel = data.scope === "owner" ? lang === "en" ? "All_events" : "Все_мероприятия" : lang === "en" ? "My_events" : "Мои_мероприятия";
		const prefix = lang === "en" ? "Analytics" : "Аналитика";
		if (fmt === "xlsx") exportToExcel(`${prefix}_${scopeLabel}`, t.nav.analytics, headers, rows);
		else if (fmt === "csv") exportToCsv(`${prefix}_${scopeLabel}`, headers, rows);
		else exportToPdf(`${prefix}_${scopeLabel}`, t.analytics.title, data.scope === "owner" ? t.analytics.scopeOwner : t.analytics.scopeOrg, headers, rows);
	};
	const gridStroke = isDark ? "rgba(255,255,255,0.14)" : "rgba(20,21,23,0.12)";
	const tickColor = isDark ? "#A0A7B1" : "#4B515A";
	const tooltipStyle = {
		backgroundColor: isDark ? "rgba(18, 19, 22, 0.9)" : "rgba(245, 246, 248, 0.94)",
		borderColor: isDark ? "rgba(255, 255, 255, 0.25)" : "rgba(20, 21, 23, 0.14)",
		color: isDark ? "#F1F3F5" : "#141517",
		borderRadius: "16px",
		fontSize: "12px"
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "font-mono text-xs font-semibold text-brand",
				children: data?.scope === "owner" ? t.analytics.scopeOwner : t.analytics.scopeOrg
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground",
				children: t.analytics.title
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					data && data.events.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						"aria-label": t.analytics.filterAria,
						value: selectedEventId,
						onChange: (e) => setSelectedEventId(e.target.value),
						className: "w-full sm:w-auto sm:max-w-xs min-w-0 min-h-[36px] text-xs font-medium",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: t.analytics.allEvents
						}), data.events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: ev.id,
							children: ev.title
						}, ev.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						variant: "outline",
						size: "sm",
						onClick: () => handleExport("xlsx"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" }), "Excel"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						variant: "outline",
						size: "sm",
						onClick: () => handleExport("csv"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5 text-muted-foreground" }), "CSV"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						variant: "outline",
						size: "sm",
						onClick: () => handleExport("pdf"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5 text-brand" }), "PDF"]
					})
				]
			})]
		}), loading || !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "p-8 text-sm text-muted-foreground",
			children: t.analytics.loading
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 lg:grid-cols-5 gap-4",
				children: [
					{
						code: "01",
						label: t.analytics.kpiEvents,
						val: data.summary.totalEvents,
						highlight: false
					},
					{
						code: "02",
						label: t.analytics.kpiApps,
						val: data.summary.totalApplications,
						highlight: false
					},
					{
						code: "03",
						label: t.analytics.kpiAccepted,
						val: data.summary.acceptedApplications,
						highlight: false
					},
					{
						code: "04",
						label: t.analytics.kpiConv,
						val: `${data.summary.conversionRate}%`,
						highlight: true
					},
					{
						code: "05",
						label: t.analytics.kpiTeams,
						val: data.summary.totalTeams,
						highlight: false
					}
				].map((kpi, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					variant: kpi.highlight ? "matte" : "default",
					interactive: true,
					className: "p-4 flex flex-col justify-between animate-ios-card",
					style: { animationDelay: `${idx * 35}ms` },
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "font-mono text-[11px] text-muted-foreground",
						children: [
							kpi.code,
							" · ",
							kpi.label
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `mt-2 font-display text-2xl font-extrabold tabular-nums ${kpi.highlight ? "text-brand" : "text-foreground"}`,
						children: kpi.val
					})]
				}, kpi.code))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					interactive: true,
					className: "p-5 sm:p-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-sm font-bold text-foreground mb-4",
						children: t.analytics.byCityTitle
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-64",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: "100%",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: data.byCity.map((c) => ({
									name: getCityName({
										name_ru: c.name,
										name_en: c.name_en
									}),
									count: c.count
								})),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: gridStroke
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "name",
										tick: {
											fontSize: 12,
											fill: tickColor
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										allowDecimals: false,
										tick: {
											fontSize: 12,
											fill: tickColor
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: tooltipStyle }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "count",
										name: t.analytics.chartSeries,
										fill: "#FF5F00",
										radius: [
											8,
											8,
											0,
											0
										]
									})
								]
							})
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					interactive: true,
					className: "p-5 sm:p-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-sm font-bold text-foreground mb-4",
						children: t.analytics.byFormatTitle
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-64",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: "100%",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: data.byFormat.map((f) => ({
									name: getFormatLabel(f.format),
									count: f.count
								})),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: gridStroke
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "name",
										tick: {
											fontSize: 11,
											fill: tickColor
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										allowDecimals: false,
										tick: {
											fontSize: 12,
											fill: tickColor
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: tooltipStyle }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "count",
										name: t.analytics.chartSeries,
										fill: isDark ? "#686E75" : "#141517",
										radius: [
											8,
											8,
											0,
											0
										]
									})
								]
							})
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.analytics.colEvent }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.analytics.colCity }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "text-right",
						children: t.analytics.colTotal
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "text-right",
						children: t.analytics.colAccepted
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "text-right",
						children: t.analytics.colRejected
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "text-right",
						children: t.analytics.colPending
					})
				] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: data.eventsBreakdown.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "font-semibold text-foreground",
						children: ev.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-muted-foreground",
						children: getCityName({
							name_ru: ev.city,
							name_en: ev.city_en
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-right font-mono tabular-nums text-foreground",
						children: ev.total
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-right font-mono text-emerald-700 dark:text-emerald-400 tabular-nums",
						children: ev.accepted
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-right font-mono text-red-700 dark:text-red-400 tabular-nums",
						children: ev.rejected
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-right font-mono text-muted-foreground tabular-nums",
						children: ev.pending
					})
				] }, ev.id)) })] })
			})
		] })]
	});
};
export { AnalyticsView };
