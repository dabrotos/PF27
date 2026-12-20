const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/exportUtils-DSwy_Kcx.js","assets/index-QR6csA99.js","assets/rolldown-runtime-nwr4M8im.js","assets/vendor-react-DtrXlKma.js","assets/vendor-charts-DAthJ3pN.js","assets/vendor-ui-w955mjLP.js","assets/index-C7jIP5jL.css"])))=>i.map(i=>d[i]);
import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { ct as FileText, g as Trophy, lt as FileSpreadsheet, mt as Download, q as Lock } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { L as __vitePreload, M as useLanguage, O as Button, P as apiRequest, t as Card, v as TabsList, x as Select, y as TabsTrigger } from "./index-QR6csA99.js";
import { a as TableHeader, i as TableHead, n as TableBody, o as TableRow, r as TableCell, t as Table } from "./table-DIeM6rNz.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/StandingsView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var StandingsView = ({ initialEventId, user, onOpenAuth }) => {
	const { t, lang, formatDate, getFormatLabel, getMetricLabel, getCityName } = useLanguage();
	const [events, setEvents] = (0, import_react.useState)([]);
	const [selectedEventId, setSelectedEventId] = (0, import_react.useState)(initialEventId || 1);
	const [stages, setStages] = (0, import_react.useState)([]);
	const [activeTab, setActiveTab] = (0, import_react.useState)("season");
	const [stageStandings, setStageStandings] = (0, import_react.useState)({
		published: false,
		standings: []
	});
	const [seasonStandings, setSeasonStandings] = (0, import_react.useState)({
		published: false,
		standings: []
	});
	const [loading, setLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		if (initialEventId) setSelectedEventId(initialEventId);
	}, [initialEventId]);
	(0, import_react.useEffect)(() => {
		if (!user) return;
		apiRequest("/events").then((res) => {
			setEvents(res.items);
			if (!initialEventId && res.items.length > 0) setSelectedEventId(res.items[0].id);
		}).catch(() => {});
	}, [initialEventId, user]);
	(0, import_react.useEffect)(() => {
		if (!user || !selectedEventId) return;
		setLoading(true);
		Promise.all([apiRequest(`/events/${selectedEventId}/stages`), apiRequest(`/events/${selectedEventId}/standings`)]).then(([stRes, seasonRes]) => {
			setStages(stRes.items);
			setSeasonStandings(seasonRes);
			if (!seasonRes.published && stRes.items.length > 0) {
				const pubStage = stRes.items.find((s) => s.status === "published") || stRes.items[0];
				setActiveTab(pubStage.id);
			} else setActiveTab("season");
		}).catch(() => {}).finally(() => setLoading(false));
	}, [selectedEventId, user]);
	(0, import_react.useEffect)(() => {
		if (!user || activeTab === "season" || !selectedEventId) return;
		apiRequest(`/events/${selectedEventId}/stages/${activeTab}/standings`).then((res) => setStageStandings(res)).catch(() => {});
	}, [
		activeTab,
		selectedEventId,
		user
	]);
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "mx-auto max-w-lg p-10 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "mx-auto h-10 w-10 text-brand" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-4 text-lg font-bold text-foreground",
				children: t.standings.guestTitle
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: t.standings.guestDesc
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				size: "lg",
				onClick: onOpenAuth,
				className: "mt-5",
				children: t.standings.loginBtn
			})
		]
	});
	const currentEvent = events.find((e) => e.id === selectedEventId);
	const handleExport = async (format) => {
		const { exportToCsv, exportToExcel, exportToPdf } = await __vitePreload(async () => {
			const { exportToCsv, exportToExcel, exportToPdf } = await import("./exportUtils-DSwy_Kcx.js");
			return {
				exportToCsv,
				exportToExcel,
				exportToPdf
			};
		}, __vite__mapDeps([0,1,2,3,4,5,6]));
		const title = currentEvent?.title || `Event ${selectedEventId}`;
		if (activeTab === "season") {
			const headers = lang === "en" ? [
				"Place",
				"Participant",
				"Team",
				"Final Score",
				"Note",
				"Rule Version"
			] : [
				"Место",
				"Участник",
				"Команда",
				"Итоговый балл",
				"Примечание",
				"Версия правила"
			];
			const rows = seasonStandings.standings.map((r) => [
				r.place,
				r.participant_name,
				r.team_name || t.standings.personalEntry,
				r.score,
				r.tie_note || "",
				`v${r.rule_version}`
			]);
			const base = `${lang === "en" ? "Season" : "Итог_сезона"}_${title}`;
			if (format === "xlsx") exportToExcel(base, t.standings.seasonTab, headers, rows);
			else if (format === "csv") exportToCsv(base, headers, rows);
			else exportToPdf(base, `${t.standings.seasonTab}: ${title}`, t.standings.title, headers, rows);
		} else {
			const st = stageStandings.stage;
			const headers = lang === "en" ? [
				"Place",
				"Participant",
				"Team",
				"Result",
				"Judges",
				"Note"
			] : [
				"Место",
				"Участник",
				"Команда",
				"Результат",
				"Судей",
				"Примечание"
			];
			const rows = stageStandings.standings.map((r) => [
				r.judge_entries_count > 0 || r.manual_adjusted ? r.place : "—",
				r.participant_name,
				r.team_name || t.standings.personalEntry,
				r.judge_entries_count > 0 || r.manual_adjusted ? r.score : t.standings.skipped,
				r.judge_entries_count,
				r.is_tie ? t.standings.tie : r.note || ""
			]);
			const base = `${t.standings.stagePrefix}_${st?.stage_order || activeTab}_${title}`;
			if (format === "xlsx") exportToExcel(base, t.standings.stagePrefix, headers, rows);
			else if (format === "csv") exportToCsv(base, headers, rows);
			else exportToPdf(base, `${title} — ${st?.title || ""}`, getMetricLabel(st?.metric_type || "points"), headers, rows);
		}
	};
	const podiumRows = import_react.useMemo(() => {
		if (activeTab === "season") {
			if (!seasonStandings.published) return [];
			return seasonStandings.standings.slice(0, 3).map((r) => ({
				id: r.application_id,
				place: r.place,
				name: r.participant_name,
				team: r.team_name || t.standings.personalEntry,
				score: r.score,
				note: r.tie_note || `${t.standings.rulePrefix}${r.rule_version}`
			}));
		}
		if (!stageStandings.published) return [];
		return stageStandings.standings.filter((r) => r.judge_entries_count > 0 || r.manual_adjusted).slice(0, 3).map((r) => ({
			id: r.application_id,
			place: r.place,
			name: r.participant_name,
			team: r.team_name || t.standings.personalEntry,
			score: r.score,
			note: r.is_tie ? t.standings.tie : getMetricLabel(stageStandings.stage?.metric_type || "points")
		}));
	}, [
		activeTab,
		seasonStandings,
		stageStandings,
		t,
		getMetricLabel
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "font-mono text-xs text-brand",
						children: t.standings.badge
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground",
						children: t.standings.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted-foreground",
						children: t.standings.subtitle
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full md:w-80",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-muted-foreground mb-1",
						children: t.standings.selectEvent
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
						value: selectedEventId,
						onChange: (e) => setSelectedEventId(Number(e.target.value)),
						className: "min-h-[42px] font-medium",
						children: events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: ev.id,
							children: [
								ev.title,
								" (",
								getCityName(ev),
								")"
							]
						}, ev.id))
					})]
				})]
			}),
			currentEvent && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "framed",
				className: "flex flex-wrap items-center justify-between gap-4 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 text-xs text-muted-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-foreground",
							children: currentEvent.title
						}),
						" ·",
						" ",
						getFormatLabel(currentEvent.format),
						" · ",
						getCityName(currentEvent),
						" ·",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono tabular-nums",
							children: formatDate(currentEvent.start_date)
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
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
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
				active: activeTab === "season",
				onClick: () => setActiveTab("season"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-3.5 w-3.5" }), t.standings.seasonTab]
			}), stages.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
				active: activeTab === st.id,
				onClick: () => setActiveTab(st.id),
				children: [
					t.standings.stagePrefix,
					" ",
					st.stage_order,
					": ",
					st.title
				]
			}, st.id))] }),
			!loading && podiumRows.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-3 gap-5",
				children: podiumRows.map((row, idx) => {
					const isLeader = idx === 0;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						variant: isLeader ? "matte" : "default",
						interactive: true,
						className: "p-5 sm:p-6 flex flex-col justify-between gap-4 animate-ios-card",
						style: { animationDelay: `${idx * 45}ms` },
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `font-display font-bold truncate ${isLeader ? "text-lg text-foreground" : "text-base text-foreground"}`,
									children: row.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-0.5 text-xs truncate text-muted-foreground",
									children: row.team
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: isLeader ? "inline-flex h-8 min-w-[2.25rem] shrink-0 items-center justify-center rounded-full bg-primary px-2.5 font-mono text-sm font-bold text-primary-foreground tabular-nums shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)]" : "inline-flex h-8 min-w-[2.25rem] shrink-0 items-center justify-center rounded-full border border-white/60 dark:border-white/25 bg-white/50 dark:bg-white/10 px-2.5 font-mono text-xs font-bold text-foreground tabular-nums",
								children: String(row.place).padStart(2, "0")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-baseline justify-between border-t border-slate-900/10 dark:border-white/15 pt-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-[11px] text-muted-foreground",
								children: row.note
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `font-display font-extrabold tabular-nums ${isLeader ? "text-2xl text-brand" : "text-xl text-foreground"}`,
								children: row.score
							})]
						})]
					}, row.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "overflow-hidden animate-ios-tab",
				children: loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8 text-sm text-muted-foreground",
					children: t.standings.loading
				}) : activeTab === "season" ? !seasonStandings.published ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-10 text-center text-sm text-muted-foreground",
					children: t.standings.seasonUnpublished
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "w-20",
						children: t.standings.colPlace
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.standings.colParticipant }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.standings.colTeam }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "text-right",
						children: t.standings.colPoints
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.standings.colStatus })
				] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: seasonStandings.standings.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
						className: "font-mono font-bold text-foreground tabular-nums",
						children: ["#", row.place]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "font-semibold text-foreground",
						children: row.participant_name
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-muted-foreground",
						children: row.team_name || t.standings.personalEntry
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-right font-mono font-bold text-brand tabular-nums",
						children: row.score
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
						className: "text-xs text-muted-foreground",
						children: row.tie_note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-brand",
							children: row.tie_note
						}) : `${t.standings.rulePrefix}${row.rule_version}`
					})
				] }, row.application_id)) })] }) : !stageStandings.published ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-10 text-center text-sm text-muted-foreground",
					children: t.standings.stageUnpublished
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "w-20",
						children: t.standings.colPlace
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.standings.colParticipant }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.standings.colTeam }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableHead, {
						className: "text-right",
						children: [
							t.standings.colValue,
							" (",
							getMetricLabel(stageStandings.stage?.metric_type || "points"),
							")"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.standings.colNote })
				] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: stageStandings.standings.map((row) => {
					const participated = row.judge_entries_count > 0 || row.manual_adjusted;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "font-mono font-bold text-foreground tabular-nums",
							children: participated ? `#${row.place}` : "—"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "font-semibold text-foreground",
							children: row.participant_name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "text-muted-foreground",
							children: row.team_name || t.standings.personalEntry
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "text-right font-mono font-bold text-brand tabular-nums",
							children: participated ? row.score : t.standings.skipped
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
							className: "text-xs text-muted-foreground",
							children: [
								row.is_tie && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-brand mr-2",
									children: t.standings.tie
								}),
								row.manual_adjusted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-foreground mr-2",
									children: t.standings.adjusted
								}),
								row.note || ""
							]
						})
					] }, row.application_id);
				}) })] })
			}, String(activeTab))
		]
	});
};
export { StandingsView };
