import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { Et as CircleCheck, Nt as Calendar, U as MapPin, _ as TriangleAlert, tt as Info } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { A as AlertDescription, C as Dialog, D as DialogTitle, E as DialogHeader, F as createIdempotencyKey, M as useLanguage, N as ApiError, O as Button, P as apiRequest, _ as resolveStageRegistrationState, a as formatStageTimeWindow, b as Input, g as resolveEventRegistrationState, h as pickNearestStage, k as Alert, r as getLifecycleLabel, u as getStageLifecycleState, w as DialogContent, x as Select } from "./index-QR6csA99.js";
import { n as parseFieldOptions, t as isFieldVisible } from "./formScenarios-Dc6_oXK-.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/ApplicationModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ApplicationModal = ({ open, onClose, event, stages, defaultStageId, fields, user, inviteContext, onSuccess, onOpenLogin }) => {
	const { t, formatDate } = useLanguage();
	const [values, setValues] = (0, import_react.useState)({});
	const [selectedStageId, setSelectedStageId] = (0, import_react.useState)(defaultStageId ?? pickNearestStage(stages, event)?.id ?? null);
	const [teamName, setTeamName] = (0, import_react.useState)(inviteContext?.teamName || "");
	const [isCaptain, setIsCaptain] = (0, import_react.useState)(false);
	const [pdnConsent, setPdnConsent] = (0, import_react.useState)(true);
	const [guestEmail, setGuestEmail] = (0, import_react.useState)("");
	const [guestFullName, setGuestFullName] = (0, import_react.useState)("");
	const [guestPassword, setGuestPassword] = (0, import_react.useState)("");
	const [phoneCodes, setPhoneCodes] = (0, import_react.useState)([]);
	const [plateFormats, setPlateFormats] = (0, import_react.useState)([]);
	const [teamLookup, setTeamLookup] = (0, import_react.useState)({ found: false });
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [fieldErrors, setFieldErrors] = (0, import_react.useState)({});
	(0, import_react.useEffect)(() => {
		if (!open) return;
		if (inviteContext?.teamName) {
			setTeamName(inviteContext.teamName);
			setIsCaptain(false);
		}
		const nearest = pickNearestStage(stages, event);
		setSelectedStageId(defaultStageId ?? nearest?.id ?? null);
		setError(null);
		setFieldErrors({});
		Promise.all([apiRequest("/dictionaries/phone-codes"), apiRequest("/dictionaries/plate-formats")]).then(([pc, pf]) => {
			setPhoneCodes(pc.items);
			setPlateFormats(pf.items);
		}).catch(() => {});
	}, [
		open,
		inviteContext,
		defaultStageId,
		stages,
		event
	]);
	(0, import_react.useEffect)(() => {
		const clean = teamName.trim();
		if (!clean || !open) {
			setTeamLookup({ found: false });
			return;
		}
		const timer = setTimeout(() => {
			apiRequest(`/events/${event.id}/teams/lookup?name=${encodeURIComponent(clean)}`).then((res) => setTeamLookup(res)).catch(() => {});
		}, 250);
		return () => clearTimeout(timer);
	}, [
		teamName,
		event.id,
		open
	]);
	const valueByKey = {};
	const fieldByKey = /* @__PURE__ */ new Map();
	for (const f of fields) {
		valueByKey[f.field_key] = values[String(f.id)] || "";
		fieldByKey.set(f.field_key, f);
	}
	const handleSave = async (submitNow) => {
		setSubmitting(true);
		setError(null);
		setFieldErrors({});
		try {
			const res = await apiRequest(`/events/${event.id}/applications`, {
				method: "POST",
				idempotencyKey: createIdempotencyKey("app"),
				body: JSON.stringify({
					values,
					stageId: selectedStageId ?? void 0,
					teamName: teamName.trim() || void 0,
					isCaptain,
					submitNow,
					pdnConsent,
					guestEmail: user ? void 0 : guestEmail,
					guestFullName: user ? void 0 : guestFullName,
					guestPassword: user ? void 0 : guestPassword,
					inviteToken: inviteContext?.token
				})
			});
			if (res.token && res.user) onSuccess({
				token: res.token,
				user: res.user
			});
			else onSuccess();
			onClose();
		} catch (err) {
			if (err instanceof ApiError) {
				setError(err.message);
				if (Array.isArray(err.details)) {
					const map = {};
					for (const d of err.details) map[d.fieldId] = d.message;
					setFieldErrors(map);
				}
			} else setError(t.applicationModal.submitError);
		} finally {
			setSubmitting(false);
		}
	};
	const activeStages = (stages || []).filter((st) => st.status !== "cancelled");
	const nearestStage = pickNearestStage(activeStages, event);
	const activeStage = activeStages.find((st) => st.id === selectedStageId) || nearestStage || activeStages[0] || null;
	const eventRegState = resolveEventRegistrationState(event);
	const activeStageRegState = activeStage ? resolveStageRegistrationState(activeStage, event) : null;
	const hasAnyOpenStage = activeStages.some((st) => resolveStageRegistrationState(st, event).isOpen);
	const canSubmitApplication = activeStages.length > 0 ? Boolean(activeStageRegState?.isOpen) : eventRegState.isOpen;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (isOpen) => !isOpen && onClose(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "max-w-2xl max-md:h-full",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-xs text-muted-foreground",
					children: t.applicationModal.subtitle
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: event.title })] }),
				inviteContext && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					variant: "info",
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDescription, { children: [
						t.applicationModal.inviteInfo,
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
							"«",
							inviteContext.teamName,
							"»"
						] }),
						" · ",
						t.applicationModal.captain,
						":",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: inviteContext.captainName })
					] })
				}),
				!canSubmitApplication && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
					variant: "warning",
					className: "mt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: activeStages.length > 0 ? activeStageRegState?.reason === "not_started_yet" ? t.lifecycle.regNotOpenYetHint : hasAnyOpenStage ? t.applicationModal.regUnavailableStage : t.lifecycle.regClosedHint : eventRegState.reason === "not_started_yet" ? t.lifecycle.regNotOpenYetHint : t.lifecycle.regClosedHint })]
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
					variant: "destructive",
					className: "mt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 space-y-5",
					children: [
						activeStages.length > 0 && activeStage && (() => {
							const timeWin = formatStageTimeWindow(activeStage.start_time, activeStage.end_time);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-brand/30 bg-brand/8 p-3.5 space-y-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block font-semibold text-foreground",
										children: t.applicationModal.stageSelectLabel
									}),
									activeStages.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
										value: activeStage.id,
										onChange: (e) => setSelectedStageId(Number(e.target.value)),
										children: activeStages.map((st) => {
											const stLc = getStageLifecycleState(st, event);
											const phaseText = getLifecycleLabel(t, stLc.phase, "stage");
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: st.id,
												disabled: !stLc.registration.isOpen,
												children: [
													st.title,
													nearestStage?.id === st.id ? ` (${t.applicationModal.nearestStageTag})` : "",
													` · ${phaseText}`,
													st.start_date ? ` · ${formatDate(st.start_date)}` : ""
												]
											}, st.id);
										})
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "font-semibold text-foreground",
										children: [
											t.applicationModal.applyingForStage,
											" ",
											activeStage.title,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-brand",
												children: [
													"(",
													t.applicationModal.nearestStageTag,
													")"
												]
											})
										]
									}),
									(activeStage.start_date || timeWin || activeStage.venue_address) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground",
										children: [activeStage.start_date && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 font-mono tabular-nums",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3 w-3 text-brand" }),
												formatDate(activeStage.start_date),
												timeWin ? `, ${timeWin}` : ""
											]
										}), activeStage.venue_address && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3 w-3 text-brand" }), activeStage.venue_address]
										})]
									})
								]
							});
						})(),
						!user && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border bg-muted/50 p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-bold text-foreground",
										children: t.applicationModal.guestHeader
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: onOpenLogin,
										className: "text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap",
										children: t.applicationModal.alreadyHaveAccount
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-foreground/85 mb-1",
										children: t.applicationModal.fullName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										required: true,
										value: guestFullName,
										onChange: (e) => setGuestFullName(e.target.value),
										placeholder: t.applicationModal.fullNamePlaceholder
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-foreground/85 mb-1",
										children: t.applicationModal.email
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "email",
										required: true,
										value: guestEmail,
										onChange: (e) => setGuestEmail(e.target.value),
										placeholder: "alex@example.ru"
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-foreground/85 mb-1",
									children: t.applicationModal.passwordOptional
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									value: guestPassword,
									onChange: (e) => setGuestPassword(e.target.value),
									placeholder: t.applicationModal.passwordOptionalPlaceholder
								})] })
							]
						}),
						fields.map((field) => {
							if (!isFieldVisible(field, fieldByKey, valueByKey)) return null;
							const val = values[String(field.id)] ?? "";
							const options = parseFieldOptions(field.options_json);
							const fErr = fieldErrors[field.id];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block text-xs font-semibold text-foreground/90 mb-1.5",
									children: [field.label, field.required ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-brand ml-1",
										children: "*"
									}) : null]
								}),
								field.type === "phone" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col sm:flex-row gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
											"aria-label": t.applicationModal.countryCode,
											onChange: (e) => {
												const code = e.target.value;
												if (code && !val.startsWith(code)) setValues({
													...values,
													[field.id]: `${code} `
												});
											},
											className: "w-full sm:w-40 shrink-0 text-xs font-mono",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: t.applicationModal.countryCode
											}), phoneCodes.map((pc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: pc.code,
												children: [
													pc.country_iso,
													" (",
													pc.code,
													")"
												]
											}, pc.id))]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "tel",
											value: val,
											onChange: (e) => setValues({
												...values,
												[field.id]: e.target.value
											}),
											placeholder: "+7 (999) 123-45-67",
											className: "font-mono min-w-0 flex-1"
										})]
									})
								}),
								field.type === "license_plate" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										value: val,
										onChange: (e) => setValues({
											...values,
											[field.id]: e.target.value.toUpperCase()
										}),
										placeholder: plateFormats.map((p) => p.example).slice(0, 2).join(" / ") || "А123ВС777",
										className: "font-mono uppercase"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-[11px] text-muted-foreground",
										children: [
											t.applicationModal.allowedFormats,
											" ",
											plateFormats.map((p) => `${p.country_iso}: ${p.example}`).join(" · ")
										]
									})]
								}),
								field.type === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "text",
									value: val,
									onChange: (e) => setValues({
										...values,
										[field.id]: e.target.value
									})
								}),
								field.type === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									value: val,
									onChange: (e) => setValues({
										...values,
										[field.id]: e.target.value
									}),
									className: "font-mono"
								}),
								field.type === "date" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "date",
									value: val,
									onChange: (e) => setValues({
										...values,
										[field.id]: e.target.value
									}),
									className: "font-mono"
								}),
								field.type === "select" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									value: val,
									onChange: (e) => setValues({
										...values,
										[field.id]: e.target.value
									}),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: t.applicationModal.selectPlaceholder
									}), options.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt,
										children: opt
									}, opt))]
								}),
								field.type === "radio" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2.5",
									children: options.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex max-w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-card dark:bg-secondary/60 px-3 py-2 text-xs font-medium text-foreground cursor-pointer break-words",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "radio",
											name: `field-${field.id}`,
											checked: val === opt,
											onChange: () => setValues({
												...values,
												[field.id]: opt
											}),
											className: "accent-primary shrink-0"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "min-w-0 break-words",
											children: opt
										})]
									}, opt))
								}),
								field.type === "multiselect" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2",
									children: options.map((opt) => {
										const selected = val ? val.split(",").filter(Boolean) : [];
										const isOn = selected.includes(opt);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											size: "sm",
											variant: isOn ? "default" : "outline",
											className: "max-w-full whitespace-normal text-left h-auto py-1.5",
											onClick: () => {
												const next = isOn ? selected.filter((s) => s !== opt) : [...selected, opt];
												setValues({
													...values,
													[field.id]: next.join(",")
												});
											},
											children: opt
										}, opt);
									})
								}),
								field.type === "checkbox" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2.5 text-sm text-foreground/90 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: val === "true",
										onChange: (e) => setValues({
											...values,
											[field.id]: e.target.checked ? "true" : "false"
										}),
										className: "h-4 w-4 rounded border-border accent-primary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.applicationModal.checkboxConfirm })]
								}),
								fErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-red-600 dark:text-red-400",
									children: fErr
								})
							] }, field.id);
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-border pt-5 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-foreground/90",
									children: event.team_limit === 0 ? t.applicationModal.teamOptionalUnlimited : t.applicationModal.teamOptional.replace("{limit}", String(event.team_limit))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "text",
									value: teamName,
									disabled: Boolean(inviteContext),
									onChange: (e) => setTeamName(e.target.value),
									placeholder: t.applicationModal.teamPlaceholder
								}),
								teamLookup.found && teamLookup.team && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "h-4 w-4 text-brand shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										t.applicationModal.teamExists,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: teamLookup.team.captain_name }),
										" ·",
										" ",
										t.applicationModal.roster,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono tabular-nums",
											children: teamLookup.team.team_limit > 0 ? `${teamLookup.team.members_count}/${teamLookup.team.team_limit}` : teamLookup.team.members_count
										})
									] })]
								}),
								!teamLookup.found && teamName.trim() && !inviteContext && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-start gap-2.5 text-xs font-medium text-foreground/90 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: isCaptain,
										onChange: (e) => setIsCaptain(e.target.checked),
										className: "mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.applicationModal.iAmCaptain })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: pdnConsent,
								onChange: (e) => setPdnConsent(e.target.checked),
								className: "mt-0.5 h-4 w-4 rounded border-border accent-primary"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.applicationModal.pdnText })]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-border pt-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						size: "lg",
						disabled: submitting || !canSubmitApplication,
						onClick: () => handleSave(false),
						children: t.applicationModal.saveDraft
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						variant: "default",
						size: "lg",
						disabled: submitting || !canSubmitApplication,
						onClick: () => handleSave(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), submitting ? t.applicationModal.submitting : t.applicationModal.submit]
					})]
				})
			]
		})
	});
};
export { ApplicationModal as t };
