import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { Et as CircleCheck, Ft as Ban, T as ShieldCheck, dt as Eye, ft as EyeOff, p as UserPlus, ut as FileClock, v as Trash2 } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { A as AlertDescription, C as Dialog, D as DialogTitle, E as DialogHeader, M as useLanguage, N as ApiError, O as Button, P as apiRequest, S as Textarea, T as DialogDescription, b as Input, c as getEventLifecycleState, f as hasEventStarted, k as Alert, n as LifecycleBadge, t as Card, v as TabsList, w as DialogContent, x as Select, y as TabsTrigger } from "./index-QR6csA99.js";
import { a as TableHeader, i as TableHead, n as TableBody, o as TableRow, r as TableCell, t as Table } from "./table-DIeM6rNz.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/OwnerAdminView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var OwnerAdminView = ({ user, isOwner, onOpenOwnerClaim }) => {
	const { t, lang, getFormatLabel, getCityName } = useLanguage();
	const [users, setUsers] = (0, import_react.useState)([]);
	const [events, setEvents] = (0, import_react.useState)([]);
	const [auditLogs, setAuditLogs] = (0, import_react.useState)([]);
	const [tab, setTab] = (0, import_react.useState)("users");
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [newName, setNewName] = (0, import_react.useState)("");
	const [newEmail, setNewEmail] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [newRoleCode, setNewRoleCode] = (0, import_react.useState)("organizer");
	const [newEventId, setNewEventId] = (0, import_react.useState)("");
	const [creatingUser, setCreatingUser] = (0, import_react.useState)(false);
	const [updatingRoleId, setUpdatingRoleId] = (0, import_react.useState)(null);
	const [cancelEventTarget, setCancelEventTarget] = (0, import_react.useState)(null);
	const [cancelEventReason, setCancelEventReason] = (0, import_react.useState)("");
	const [deleteEventTarget, setDeleteEventTarget] = (0, import_react.useState)(null);
	const [lifecycleBusy, setLifecycleBusy] = (0, import_react.useState)(false);
	const loadAdmin = () => {
		if (!user || !isOwner) return;
		Promise.all([
			apiRequest("/admin/users"),
			apiRequest("/events?include_all=1"),
			apiRequest("/admin/audit/results")
		]).then(([u, e, a]) => {
			setUsers(u.items);
			setEvents(e.items);
			setAuditLogs(a.items);
		}).catch((err) => setError(err instanceof ApiError ? err.message : t.organizer.errSave));
	};
	(0, import_react.useEffect)(() => {
		loadAdmin();
	}, [user?.id, isOwner]);
	if (!user || !isOwner) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "mx-auto max-w-lg p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mx-auto h-8 w-8 text-brand" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-3 text-xl font-bold text-foreground",
				children: t.admin.guestTitle
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: t.admin.guestDesc
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				size: "lg",
				onClick: onOpenOwnerClaim,
				className: "mt-5",
				children: t.admin.claimBtn
			})
		]
	});
	const getPrimaryEditableRole = (row) => {
		return (row.roles?.globalRoles?.find((r) => r.role_code !== "participant" && r.role_code !== "owner"))?.role_code || "participant";
	};
	const handleCreateUser = async (e) => {
		e.preventDefault();
		setCreatingUser(true);
		setError(null);
		setFeedback(null);
		try {
			await apiRequest("/admin/users", {
				method: "POST",
				body: JSON.stringify({
					fullName: newName,
					email: newEmail,
					password: newPassword,
					roleCode: newRoleCode,
					eventId: newEventId ? Number(newEventId) : null
				})
			});
			setFeedback(`${t.admin.msgUserCreated} ${newEmail}`);
			setNewName("");
			setNewEmail("");
			setNewPassword("");
			setNewEventId("");
			loadAdmin();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setCreatingUser(false);
		}
	};
	const handleChangeRole = async (targetUser, roleCode) => {
		if (targetUser.isOwner) return;
		setUpdatingRoleId(targetUser.id);
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/admin/users/${targetUser.id}/role`, {
				method: "PATCH",
				body: JSON.stringify({ roleCode })
			});
			setFeedback(`${targetUser.email} — ${t.admin.msgRoleUpdated}`);
			loadAdmin();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setUpdatingRoleId(null);
		}
	};
	const handleBanToggle = async (targetUser) => {
		setError(null);
		try {
			await apiRequest(`/admin/users/${targetUser.id}/${targetUser.banned ? "unban" : "ban"}`, { method: "POST" });
			setFeedback(targetUser.banned ? `${targetUser.email} — ${t.admin.active}` : `${targetUser.email} — ${t.admin.banned}`);
			loadAdmin();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		}
	};
	const parseAuditJson = (raw) => {
		if (!raw || !raw.trim()) return null;
		try {
			const parsed = JSON.parse(raw);
			return parsed && typeof parsed === "object" ? parsed : null;
		} catch {
			return null;
		}
	};
	const getMetricUnitSuffix = (metricType) => {
		if (metricType === "db") return lang === "en" ? "dB" : "дБ";
		if (metricType === "time") return lang === "en" ? "sec" : "сек";
		if (metricType === "points" || metricType === "vote") return lang === "en" ? "pts" : "бал.";
		return "";
	};
	const formatSeasonMode = (mode) => {
		const m = String(mode ?? "");
		if (m === "sum") return t.admin.auditModeSum;
		if (m === "avg" || m === "average") return t.admin.auditModeAvg;
		if (m === "best_n") return t.admin.auditModeBestN;
		if (m === "drop_worst") return t.admin.auditModeDropWorst;
		if (m === "formula") return t.admin.auditModeFormula;
		return m;
	};
	const formatAuditStateSide = (log, raw, isOldSide) => {
		const obj = parseAuditJson(raw);
		if (!obj) {
			if (!raw || !raw.trim()) return isOldSide ? t.admin.auditEmptyBefore : "—";
			if (raw.trim().startsWith("{") || raw.trim().startsWith("[")) return t.admin.auditOtherChange;
			return String(raw);
		}
		if (log.entity === "result") {
			const val = obj.metric_value ?? obj.value;
			const note = typeof obj.note === "string" && obj.note.trim() ? obj.note.trim() : null;
			const unit = getMetricUnitSuffix(log.metric_type);
			const parts = [];
			if (val !== void 0 && val !== null) parts.push(`${val}${unit ? ` ${unit}` : ""}`);
			if (note) parts.push(`${t.admin.auditNoteWord}: «${note}»`);
			return parts.length > 0 ? parts.join(" · ") : t.admin.auditEmptyBefore;
		}
		if (log.entity === "stage_adjustment") {
			const score = obj.adjustedScore ?? obj.adjusted_score;
			const place = obj.manualPlace ?? obj.manual_place;
			const note = typeof obj.note === "string" && obj.note.trim() ? obj.note.trim() : null;
			const parts = [];
			if (score !== void 0 && score !== null) parts.push(`${t.admin.auditScoreWord}: ${score}`);
			if (place !== void 0 && place !== null) parts.push(`${t.admin.auditPlaceWord}: ${place}`);
			if (note) parts.push(`«${note}»`);
			return parts.length > 0 ? parts.join(" · ") : t.admin.auditEmptyBefore;
		}
		if (log.entity === "season_rule") {
			const ver = Number(obj.version ?? 0);
			if (ver === 0 && isOldSide && !obj.ruleDefinition) return t.admin.auditEmptyBefore;
			const def = obj.ruleDefinition && typeof obj.ruleDefinition === "object" ? obj.ruleDefinition : null;
			const parts = [];
			if (ver > 0) parts.push(`${t.admin.auditVersionWord} ${ver}`);
			if (def?.mode) {
				let modeText = formatSeasonMode(def.mode);
				if (def.mode === "best_n" && def.bestN) modeText += ` (${def.bestN})`;
				else if (def.mode === "formula" && def.formula) modeText += `: ${String(def.formula)}`;
				parts.push(modeText);
			}
			if (def?.participationBonus) parts.push(`+${def.participationBonus}`);
			if (def?.allStagesBonus) parts.push(`+${def.allStagesBonus}`);
			return parts.length > 0 ? parts.join(" · ") : t.admin.auditEmptyBefore;
		}
		return t.admin.auditOtherChange;
	};
	const getAuditActionTitle = (log) => {
		if (log.entity === "result") return log.action === "CREATE" ? t.admin.auditResultCreate : t.admin.auditResultUpdate;
		if (log.entity === "stage_adjustment") return log.action === "CREATE" ? t.admin.auditAdjustCreate : t.admin.auditAdjustUpdate;
		if (log.entity === "season_rule") return t.admin.auditRuleCreate;
		return t.admin.auditOtherChange;
	};
	const handleModerateEvent = async (ev) => {
		setError(null);
		setFeedback(null);
		const action = ev.status === "hidden" || ev.status === "cancelled" ? "publish" : "hide";
		try {
			await apiRequest(`/events/${ev.id}/${action}`, { method: "POST" });
			setFeedback(action === "hide" ? `${ev.title} (${t.admin.hidden})` : `${ev.title} (${t.admin.published})`);
			loadAdmin();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : lang === "en" ? "Moderation error" : "Ошибка модерации");
		}
	};
	const handleCancelEvent = async (e) => {
		e.preventDefault();
		if (!cancelEventTarget || lifecycleBusy) return;
		setLifecycleBusy(true);
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/events/${cancelEventTarget.id}/cancel`, {
				method: "POST",
				body: JSON.stringify({ reason: cancelEventReason.trim() || null })
			});
			setFeedback(`${cancelEventTarget.title} (${t.admin.cancelled})`);
			setCancelEventTarget(null);
			setCancelEventReason("");
			loadAdmin();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setLifecycleBusy(false);
		}
	};
	const handleDeleteEvent = async () => {
		if (!deleteEventTarget || lifecycleBusy) return;
		setLifecycleBusy(true);
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/events/${deleteEventTarget.id}`, { method: "DELETE" });
			setFeedback(`${deleteEventTarget.title} — ${t.organizer.msgEventDeleted}`);
			setDeleteEventTarget(null);
			loadAdmin();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setLifecycleBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-b border-border pb-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl font-extrabold tracking-tight text-foreground",
					children: t.admin.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: t.admin.subtitle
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsList, { children: [
				{
					id: "users",
					label: `${t.admin.tabUsers} (${users.length})`
				},
				{
					id: "catalog",
					label: `${t.admin.tabCatalog} (${events.length})`
				},
				{
					id: "audit",
					label: `${t.admin.tabAudit} (${auditLogs.length})`
				}
			].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
				active: tab === item.id,
				onClick: () => setTab(item.id),
				children: item.label
			}, item.id)) }),
			tab === "users" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6 animate-ios-tab",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					variant: "framed",
					className: "p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-4 w-4 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-bold text-foreground",
								children: t.admin.createTitle
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-muted-foreground",
							children: t.admin.createSubtitle
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleCreateUser,
							className: "mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/85 mb-1",
									children: t.admin.nameLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "text",
									required: true,
									value: newName,
									onChange: (e) => setNewName(e.target.value),
									placeholder: t.admin.namePlaceholder
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/85 mb-1",
									children: t.admin.emailLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "email",
									required: true,
									value: newEmail,
									onChange: (e) => setNewEmail(e.target.value),
									placeholder: "staff@placefest.ru"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/85 mb-1",
									children: t.admin.passLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									required: true,
									minLength: 6,
									value: newPassword,
									onChange: (e) => setNewPassword(e.target.value),
									placeholder: "••••••••"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/85 mb-1",
									children: t.admin.roleLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									value: newRoleCode,
									onChange: (e) => setNewRoleCode(e.target.value),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "organizer",
											children: t.admin.roleOptOrganizer
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "event_admin",
											children: t.admin.roleOptAdmin
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "judge",
											children: t.admin.roleOptJudge
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/85 mb-1",
									children: t.admin.eventScopeLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									value: newEventId,
									onChange: (e) => setNewEventId(e.target.value),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: t.admin.globalOnlyOpt
									}), events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: String(ev.id),
										children: ev.title
									}, ev.id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "submit",
										disabled: creatingUser,
										className: "w-full min-h-[42px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-4 w-4" }), creatingUser ? t.admin.creatingBtn : t.admin.createBtn]
									})
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					className: "overflow-hidden",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "ID" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.admin.colUser }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: "Email" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.admin.colRole }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.admin.colTwoFa }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.admin.colStatus }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
							className: "text-right",
							children: t.admin.colAction
						})
					] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: users.map((u) => {
						const primaryRole = getPrimaryEditableRole(u);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
								className: "font-mono text-xs text-muted-foreground tabular-nums",
								children: ["#", u.id]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								className: "font-semibold text-foreground",
								children: u.full_name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								className: "text-muted-foreground",
								children: u.email
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, { children: u.isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-brand",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-3.5 w-3.5" }), t.admin.ownerProtected]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
								"aria-label": `${t.admin.colRole} — ${u.email}`,
								value: primaryRole,
								disabled: updatingRoleId === u.id,
								onChange: (e) => handleChangeRole(u, e.target.value),
								className: "min-h-[34px] py-1 text-xs w-auto min-w-[175px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "participant",
										children: t.admin.roleOptParticipant
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "organizer",
										children: t.admin.roleOptOrganizer
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "event_admin",
										children: t.admin.roleOptAdmin
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "judge",
										children: t.admin.roleOptJudge
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "observer",
										children: t.admin.roleOptObserver
									})
								]
							}) }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								className: "text-xs font-semibold",
								children: u.two_fa_enabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-emerald-700 dark:text-emerald-400",
									children: t.admin.twoFaOn
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: t.admin.twoFaOff
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								className: "text-xs font-semibold",
								children: u.banned ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-red-700 dark:text-red-400",
									children: t.admin.banned
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-emerald-700 dark:text-emerald-400",
									children: t.admin.active
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								className: "text-right",
								children: u.id !== user.id && !u.isOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									size: "sm",
									variant: u.banned ? "success" : "destructive",
									onClick: () => handleBanToggle(u),
									children: u.banned ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }),
										" ",
										t.admin.unbanBtn
									] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-3.5 w-3.5" }),
										" ",
										t.admin.banBtn
									] })
								})
							})
						] }, u.id);
					}) })] })
				})]
			}, "tab-users"),
			tab === "catalog" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "overflow-hidden animate-ios-tab",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.admin.colEvent }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.admin.colFormatCity }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, { children: t.admin.colCatalogStatus }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
						className: "text-right",
						children: t.admin.colModeration
					})
				] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: events.map((ev) => {
					const eventStarted = hasEventStarted(ev);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "font-semibold text-foreground",
							children: ev.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
							className: "text-xs text-muted-foreground",
							children: [
								getFormatLabel(ev.format),
								" · ",
								getCityName(ev)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
							className: "text-xs font-semibold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
									phase: getEventLifecycleState(ev).phase,
									kind: "event"
								}), ev.status === "cancelled" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-red-700 dark:text-red-400",
									children: t.admin.cancelled
								}) : ev.status === "published" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-emerald-700 dark:text-emerald-400",
									children: t.admin.published
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-brand",
									children: t.admin.hidden
								})]
							}), ev.status === "cancelled" && ev.cancel_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-0.5 font-normal text-[11px] text-muted-foreground",
								children: ev.cancel_reason
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
							className: "text-right",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex flex-wrap items-center justify-end gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										variant: "outline",
										size: "sm",
										disabled: ev.status === "cancelled" && eventStarted,
										onClick: () => handleModerateEvent(ev),
										children: ev.status === "hidden" || ev.status === "cancelled" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }),
											" ",
											t.admin.showInCatalog
										] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "h-3.5 w-3.5" }),
											" ",
											t.admin.hideFromCatalog
										] })
									}),
									ev.status !== "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										size: "sm",
										disabled: eventStarted || lifecycleBusy,
										onClick: () => {
											setCancelEventReason("");
											setCancelEventTarget(ev);
										},
										className: "border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-3.5 w-3.5" }),
											" ",
											t.admin.cancelEventBtn
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "destructive",
										size: "sm",
										disabled: eventStarted || lifecycleBusy,
										onClick: () => setDeleteEventTarget(ev),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }),
											" ",
											t.admin.deleteEventBtn
										]
									})
								]
							})
						})
					] }, ev.id);
				}) })] })
			}, "tab-catalog"),
			tab === "audit" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "overflow-hidden animate-ios-tab",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, {
					className: "text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
							className: "px-4",
							children: t.admin.colTime
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
							className: "px-4",
							children: t.admin.colEvent
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
							className: "px-4",
							children: t.admin.colActor
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
							className: "px-4",
							children: t.admin.colWhatDone
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
							className: "px-4",
							children: t.admin.colDiff
						})
					] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: auditLogs.map((log) => {
						const beforeText = formatAuditStateSide(log, log.old_value, true);
						const afterText = formatAuditStateSide(log, log.new_value, false);
						const contextParts = [];
						if (log.stage_title) contextParts.push(log.stage_title);
						if (log.participant_name) contextParts.push(log.team_name ? `${log.participant_name} (${log.team_name})` : log.participant_name);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
								className: "px-4 py-3 font-mono text-muted-foreground tabular-nums whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileClock, { className: "inline h-3.5 w-3.5 mr-1 text-muted-foreground" }), log.created_at.slice(0, 19).replace("T", " ")]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								className: "px-4 py-3 font-semibold text-foreground",
								children: log.event_title || `#${log.event_id}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
								className: "px-4 py-3 text-foreground/85",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: log.actor_name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] text-muted-foreground",
									children: log.actor_email
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
								className: "px-4 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-semibold text-brand",
									children: getAuditActionTitle(log)
								}), contextParts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-0.5 text-[11px] text-muted-foreground",
									children: contextParts.join(" · ")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
								className: "px-4 py-3 tabular-nums",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: beforeText
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											className: "text-brand font-bold",
											children: "→"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-foreground",
											children: afterText
										})
									]
								})
							})
						] }, log.id);
					}) })]
				})
			}, "tab-audit"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(cancelEventTarget),
				onOpenChange: (o) => !o && setCancelEventTarget(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-md",
					children: cancelEventTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCancelEvent,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: t.organizer.cancelEventModalTitle }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: t.organizer.cancelEventModalDesc })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground",
								children: cancelEventTarget.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-foreground/85 mb-1",
								children: t.organizer.cancelReasonLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								rows: 2,
								value: cancelEventReason,
								onChange: (e) => setCancelEventReason(e.target.value),
								placeholder: t.organizer.cancelReasonPlaceholder
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setCancelEventTarget(null),
									children: t.organizer.cancelStageBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "submit",
									variant: "destructive",
									disabled: lifecycleBusy,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-4 w-4" }), t.organizer.confirmCancelBtn]
								})]
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(deleteEventTarget),
				onOpenChange: (o) => !o && setDeleteEventTarget(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-md",
					children: deleteEventTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: t.organizer.deleteEventModalTitle }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: t.organizer.deleteEventModalDesc })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground",
								children: deleteEventTarget.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setDeleteEventTarget(null),
									children: t.organizer.cancelStageBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									variant: "destructive",
									disabled: lifecycleBusy,
									onClick: handleDeleteEvent,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-4 w-4" }), t.organizer.confirmDeleteBtn]
								})]
							})
						]
					})
				})
			})
		]
	});
};
export { OwnerAdminView };
