import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { C as SlidersVertical, Et as CircleCheck, j as Save, st as Gavel } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { A as AlertDescription, C as Dialog, D as DialogTitle, E as DialogHeader, F as createIdempotencyKey, M as useLanguage, N as ApiError, O as Button, P as apiRequest, b as Input, k as Alert, t as Card, w as DialogContent, x as Select } from "./index-QR6csA99.js";
import { a as TableHeader, i as TableHead, n as TableBody, o as TableRow, r as TableCell, t as Table } from "./table-DIeM6rNz.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/JudgingView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var JudgingView = ({ user, initialEventId, onOpenAuth, onOpenStandings }) => {
	const { t, getMetricLabel } = useLanguage();
	const [events, setEvents] = (0, import_react.useState)([]);
	const [eventsLoaded, setEventsLoaded] = (0, import_react.useState)(false);
	const [selectedEventId, setSelectedEventId] = (0, import_react.useState)(0);
	const [stages, setStages] = (0, import_react.useState)([]);
	const [selectedStageId, setSelectedStageId] = (0, import_react.useState)(0);
	const [access, setAccess] = (0, import_react.useState)(null);
	const [standings, setStandings] = (0, import_react.useState)([]);
	const [inputs, setInputs] = (0, import_react.useState)({});
	const [adjTarget, setAdjTarget] = (0, import_react.useState)(null);
	const [adjScore, setAdjScore] = (0, import_react.useState)("");
	const [adjPlace, setAdjPlace] = (0, import_react.useState)("");
	const [adjNote, setAdjNote] = (0, import_react.useState)("");
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!user) {
			setEvents([]);
			setEventsLoaded(false);
			setSelectedEventId(0);
			setStages([]);
			setSelectedStageId(0);
			setAccess(null);
			setStandings([]);
			setInputs({});
			setError(null);
			return;
		}
		let cancelled = false;
		setEventsLoaded(false);
		setError(null);
		apiRequest("/events?mine=1").then((res) => {
			if (cancelled) return;
			setEvents(res.items);
			setSelectedEventId((prev) => {
				if (initialEventId && res.items.some((e) => e.id === initialEventId)) return initialEventId;
				if (prev && res.items.some((e) => e.id === prev)) return prev;
				return res.items.length > 0 ? res.items[0].id : 0;
			});
			setEventsLoaded(true);
		}).catch((err) => {
			if (cancelled) return;
			setEventsLoaded(true);
			setError(err instanceof ApiError ? err.message : t.judging.errNoAccess);
		});
		return () => {
			cancelled = true;
		};
	}, [
		user?.id,
		initialEventId,
		t.judging.errNoAccess
	]);
	(0, import_react.useEffect)(() => {
		if (!user || !eventsLoaded || !selectedEventId) {
			if (!selectedEventId) {
				setStages([]);
				setSelectedStageId(0);
				setAccess(null);
				setStandings([]);
				setInputs({});
			}
			return;
		}
		let cancelled = false;
		setError(null);
		setFeedback(null);
		Promise.all([apiRequest(`/events/${selectedEventId}/stages`), apiRequest(`/events/${selectedEventId}/my-access`)]).then(([stRes, accRes]) => {
			if (cancelled) return;
			setStages(stRes.items);
			setAccess(accRes);
			if (stRes.items.length > 0) {
				const firstActive = stRes.items.find((s) => s.status !== "cancelled") || stRes.items[0];
				setSelectedStageId(firstActive.id);
			} else {
				setSelectedStageId(0);
				setStandings([]);
				setInputs({});
			}
		}).catch((err) => {
			if (cancelled) return;
			setStages([]);
			setSelectedStageId(0);
			setStandings([]);
			setInputs({});
			setError(err instanceof ApiError ? err.message : t.judging.errNoAccess);
		});
		return () => {
			cancelled = true;
		};
	}, [
		selectedEventId,
		eventsLoaded,
		user,
		t.judging.errNoAccess
	]);
	const loadStageResults = (stageId, options) => {
		if (!stageId) return;
		setError(null);
		apiRequest(`/stages/${stageId}/results`).then((res) => {
			if (options?.cancelled?.()) return;
			setStandings(res.standings);
			const initInputs = {};
			for (const row of res.standings) initInputs[row.application_id] = {
				value: row.raw_metric !== null ? String(row.raw_metric) : "",
				note: row.note && row.note !== "Этап пропущен" ? row.note : ""
			};
			setInputs(initInputs);
		}).catch((err) => {
			if (options?.cancelled?.()) return;
			setStandings([]);
			setError(err instanceof ApiError ? err.message : t.judging.errNoAccess);
		});
	};
	(0, import_react.useEffect)(() => {
		if (!selectedStageId || !user || !access) return;
		if (!access.canObserve) {
			setStandings([]);
			setInputs({});
			setError(t.judging.errNoAccess);
			return;
		}
		let cancelled = false;
		loadStageResults(selectedStageId, { cancelled: () => cancelled });
		return () => {
			cancelled = true;
		};
	}, [
		selectedStageId,
		user,
		access?.canObserve
	]);
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "mx-auto max-w-lg p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-bold text-foreground",
				children: t.judging.guestTitle
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: t.judging.guestDesc
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				size: "lg",
				onClick: onOpenAuth,
				className: "mt-5",
				children: t.judging.loginBtn
			})
		]
	});
	const currentStage = stages.find((s) => s.id === selectedStageId);
	const isCurrentStageCancelled = currentStage?.status === "cancelled";
	const handleSaveResult = async (applicationId) => {
		if (isCurrentStageCancelled) {
			setError(t.judging.stageCancelledNotice);
			return;
		}
		setError(null);
		setFeedback(null);
		const entry = inputs[applicationId];
		if (!entry || entry.value.trim() === "") {
			setError(t.judging.errNum);
			return;
		}
		try {
			await apiRequest(`/stages/${selectedStageId}/results`, {
				method: "POST",
				idempotencyKey: createIdempotencyKey("score"),
				body: JSON.stringify({
					applicationId,
					metricValue: Number(entry.value),
					note: entry.note
				})
			});
			setFeedback(t.judging.msgSaved);
			loadStageResults(selectedStageId);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.judging.errSave);
		}
	};
	const handlePublishStage = async () => {
		if (isCurrentStageCancelled) {
			setError(t.judging.stageCancelledNotice);
			return;
		}
		setError(null);
		try {
			await apiRequest(`/events/${selectedEventId}/stages/${selectedStageId}/publish`, {
				method: "POST",
				idempotencyKey: createIdempotencyKey("pub-stage"),
				body: JSON.stringify({})
			});
			setFeedback(t.judging.msgPublished);
			loadStageResults(selectedStageId);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.judging.errPublish);
		}
	};
	const handleSaveAdjustment = async (e) => {
		e.preventDefault();
		if (!adjTarget) return;
		if (isCurrentStageCancelled) {
			setError(t.judging.stageCancelledNotice);
			return;
		}
		setError(null);
		try {
			await apiRequest(`/stages/${selectedStageId}/adjust`, {
				method: "POST",
				idempotencyKey: createIdempotencyKey("adjust"),
				body: JSON.stringify({
					applicationId: adjTarget.application_id,
					adjustedScore: adjScore ? Number(adjScore) : null,
					manualPlace: adjPlace ? Number(adjPlace) : null,
					note: adjNote
				})
			});
			setAdjTarget(null);
			setFeedback(t.judging.msgAdjusted);
			loadStageResults(selectedStageId);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.judging.errAdjust);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, { className: "h-6 w-6 text-brand" }), t.judging.title]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: t.judging.subtitle
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [access?.canManageEvent && selectedStageId > 0 && !isCurrentStageCancelled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						variant: "success",
						onClick: handlePublishStage,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), t.judging.publishStageBtn]
					}), selectedEventId > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						onClick: () => onOpenStandings(selectedEventId),
						children: t.judging.openTableBtn
					})]
				})]
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				variant: "success",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: feedback })
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				variant: "destructive",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })
			}),
			isCurrentStageCancelled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				variant: "destructive",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: t.judging.stageCancelledNotice })
			}),
			events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "p-10 text-center text-sm text-muted-foreground",
				children: t.judging.noEvents
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-muted-foreground mb-1",
						children: t.judging.eventLabel
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
						value: selectedEventId,
						onChange: (e) => {
							setError(null);
							setFeedback(null);
							setSelectedEventId(Number(e.target.value));
						},
						className: "font-medium",
						children: events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: ev.id,
							children: ev.title
						}, ev.id))
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-semibold text-muted-foreground mb-1",
						children: [
							t.judging.stageLabel,
							" (",
							currentStage ? getMetricLabel(currentStage.metric_type) : "",
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
						value: selectedStageId,
						disabled: stages.length === 0,
						onChange: (e) => {
							setError(null);
							setFeedback(null);
							setSelectedStageId(Number(e.target.value));
						},
						className: "font-medium",
						children: stages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: 0,
							children: "—"
						}) : stages.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: st.id,
							children: [
								t.standings.stagePrefix,
								" ",
								st.stage_order,
								": ",
								st.title,
								st.status === "cancelled" ? ` (${t.organizer.statusCancelled})` : ""
							]
						}, st.id))
					})]
				})]
			}), stages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "p-8 text-center text-sm text-muted-foreground",
				children: t.judging.noStagesForEvent
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "px-4",
						children: t.judging.colPlace
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "px-4",
						children: t.judging.colParticipant
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "px-4",
						children: t.judging.colCurrentCalc
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "px-4",
						children: t.judging.colJudgeVal
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "px-4",
						children: t.judging.colComment
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "px-4 text-right",
						children: t.judging.colActions
					})
				] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: standings.map((row) => {
					const inp = inputs[row.application_id] || {
						value: "",
						note: ""
					};
					const canScoreStage = Boolean(access?.canJudge) && !isCurrentStageCancelled;
					const canAdjustStage = Boolean(access?.canManageEvent) && !isCurrentStageCancelled;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
							className: "px-4 py-3 font-mono font-bold text-foreground tabular-nums",
							children: [row.judge_entries_count > 0 || row.manual_adjusted ? `#${row.place}` : "—", row.is_tie && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[11px] font-sans font-semibold text-brand",
								children: t.judging.tie
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
							className: "px-4 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-semibold text-foreground",
								children: row.participant_name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted-foreground",
								children: [
									row.team_name || t.judging.personalEntry,
									" · ",
									t.judging.judgeRatings,
									" ",
									row.judge_entries_count
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "px-4 py-3 font-mono font-bold text-brand tabular-nums",
							children: row.judge_entries_count > 0 || row.manual_adjusted ? row.score : t.judging.skipped
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "px-4 py-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "number",
								step: "0.01",
								disabled: !canScoreStage,
								value: inp.value,
								onChange: (e) => setInputs({
									...inputs,
									[row.application_id]: {
										...inp,
										value: e.target.value
									}
								}),
								placeholder: "0.00",
								className: "w-28 min-h-[34px] px-2.5 py-1.5 font-mono"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "px-4 py-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "text",
								disabled: !canScoreStage,
								value: inp.note,
								onChange: (e) => setInputs({
									...inputs,
									[row.application_id]: {
										...inp,
										note: e.target.value
									}
								}),
								placeholder: t.judging.notePlaceholder,
								className: "w-40 min-h-[34px] px-2.5 py-1.5 text-xs"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
							className: "px-4 py-3 text-right whitespace-nowrap space-x-2",
							children: [canScoreStage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								size: "sm",
								onClick: () => handleSaveResult(row.application_id),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-3.5 w-3.5" }), t.judging.saveBtn]
							}), canAdjustStage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								size: "sm",
								onClick: () => {
									setAdjTarget(row);
									setAdjScore(String(row.score || ""));
									setAdjPlace(String(row.place || ""));
									setAdjNote(row.note || "");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "h-3.5 w-3.5" }), t.judging.adjustBtn]
							})]
						})
					] }, row.application_id);
				}) })] })
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(adjTarget),
				onOpenChange: (o) => !o && setAdjTarget(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, {
						className: "text-base",
						children: [
							t.judging.adjModalTitle,
							" ",
							adjTarget?.participant_name
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSaveAdjustment,
						className: "mt-4 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/85 mb-1",
									children: t.judging.adjScoreLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									step: "0.01",
									value: adjScore,
									onChange: (e) => setAdjScore(e.target.value),
									className: "font-mono"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/85 mb-1",
									children: t.judging.adjPlaceLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									min: 1,
									value: adjPlace,
									onChange: (e) => setAdjPlace(e.target.value),
									className: "font-mono"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-foreground/85 mb-1",
								children: t.judging.adjReasonLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "text",
								value: adjNote,
								onChange: (e) => setAdjNote(e.target.value)
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setAdjTarget(null),
									children: t.judging.cancelBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									variant: "default",
									children: t.judging.applyBtn
								})]
							})
						]
					})]
				})
			})
		]
	});
};
export { JudgingView };
