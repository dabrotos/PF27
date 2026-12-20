import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { $ as Layers, A as Search, At as Check, B as Monitor, C as SlidersVertical, Ct as Clock, Et as CircleCheck, F as Plus, Ft as Ban, H as Map$1, I as Phone, It as ArrowUp, J as LockOpen, L as PenLine, M as RotateCcw, Mt as Car, Nt as Calendar, Ot as ChevronUp, S as Smartphone, Tt as CircleDot, U as MapPin, W as Mail, Y as LoaderCircle, Z as ListFilter, _ as TriangleAlert, _t as Copy, c as X, ct as FileText, dt as Eye, g as Trophy, gt as Crosshair, h as Type, it as GripVertical, k as Send, lt as FileSpreadsheet, m as Upload, mt as Download, nt as Image$1, ot as GitBranch, p as UserPlus, q as Lock, rt as Hash, v as Trash2, w as Shield, x as SquareCheckBig, y as ToggleLeft, zt as ArrowDown } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { A as AlertDescription, C as Dialog, D as DialogTitle, E as DialogHeader, F as createIdempotencyKey, M as useLanguage, N as ApiError, O as Button, P as apiRequest, S as Textarea, T as DialogDescription, a as formatStageTimeWindow, b as Input, c as getEventLifecycleState, d as hasEventEnded, f as hasEventStarted, h as pickNearestStage, i as CityAutocomplete, k as Alert, l as getLocalDateIso, m as hasStageStarted, n as LifecycleBadge, o as getAllowedMetricsForFormat, p as hasStageEnded, s as getDefaultMetricForFormat, t as Card, u as getStageLifecycleState, v as TabsList, w as DialogContent, x as Select, y as TabsTrigger } from "./index-QR6csA99.js";
import { exportToCsv, exportToExcel, exportToPdf } from "./exportUtils-DSwy_Kcx.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
import { n as parseFieldOptions, r as parseValidationRule, t as isFieldVisible } from "./formScenarios-Dc6_oXK-.js";
import { t as require_leaflet_src } from "./vendor-map-Cie7P8Ey.js";
import { a as TableHeader, i as TableHead, n as TableBody, o as TableRow, r as TableCell, t as Table } from "./table-DIeM6rNz.js";
// src/components/EventCoverPicker.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_COVER_BY_FORMAT = {
	car_audio: "/src/assets/images/event_car_audio_1796582853863.jpg",
	tuning_expo: "/src/assets/images/event_auto_exhibition_1796582855289.jpg",
	city_quest: "/src/assets/images/event_city_quest_1796582855138.jpg",
	quiz: "/src/assets/images/event_quiz_arena_1796582855751.jpg",
	sport: "/src/assets/images/event_motorsport_sprint_1796582854963.jpg"
};
var COVER_PRESETS = [
	{
		format: "sport",
		src: DEFAULT_COVER_BY_FORMAT.sport
	},
	{
		format: "car_audio",
		src: DEFAULT_COVER_BY_FORMAT.car_audio
	},
	{
		format: "city_quest",
		src: DEFAULT_COVER_BY_FORMAT.city_quest
	},
	{
		format: "tuning_expo",
		src: DEFAULT_COVER_BY_FORMAT.tuning_expo
	},
	{
		format: "quiz",
		src: DEFAULT_COVER_BY_FORMAT.quiz
	}
];
async function compressCoverFile(file, maxW, maxH) {
	const dataUrl = await new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === "string") resolve(reader.result);
			else reject(/* @__PURE__ */ new Error("Invalid file result"));
		};
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Read failed"));
		reader.readAsDataURL(file);
	});
	const img = await new Promise((resolve, reject) => {
		const el = new Image();
		el.onload = () => resolve(el);
		el.onerror = () => reject(/* @__PURE__ */ new Error("Image decode failed"));
		el.src = dataUrl;
	});
	const scale = Math.min(1, maxW / img.width, maxH / img.height);
	const w = Math.max(1, Math.round(img.width * scale));
	const h = Math.max(1, Math.round(img.height * scale));
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d");
	if (!ctx) return dataUrl;
	ctx.drawImage(img, 0, 0, w, h);
	return canvas.toDataURL("image/jpeg", .84);
}
var EventCoverPicker = ({ format, imageUrl, mobileImageUrl, onChangeDesktop, onChangeMobile }) => {
	const { t, getFormatLabel } = useLanguage();
	const desktopInputRef = (0, import_react.useRef)(null);
	const mobileInputRef = (0, import_react.useRef)(null);
	const [desktopError, setDesktopError] = (0, import_react.useState)(null);
	const [mobileError, setMobileError] = (0, import_react.useState)(null);
	const [brokenDesktop, setBrokenDesktop] = (0, import_react.useState)(false);
	const [brokenMobile, setBrokenMobile] = (0, import_react.useState)(false);
	const SAFE_CLIENT_IMG_RE = /^(?:https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$)/i;
	function safePreviewImage(url, fallback) {
		const trimmed = url.trim();
		if (!trimmed) return fallback;
		return SAFE_CLIENT_IMG_RE.test(trimmed) ? trimmed : fallback;
	}
	const fallbackCover = DEFAULT_COVER_BY_FORMAT[format] ?? DEFAULT_COVER_BY_FORMAT.sport;
	const trimmedDesktop = imageUrl.trim();
	const effectiveDesktop = safePreviewImage(trimmedDesktop, fallbackCover);
	const isCustomDesktop = Boolean(trimmedDesktop && trimmedDesktop !== fallbackCover);
	const hasCustomMobile = Boolean(mobileImageUrl.trim());
	const effectiveMobile = hasCustomMobile ? safePreviewImage(mobileImageUrl, effectiveDesktop) : effectiveDesktop;
	const handleFileChange = async (target, e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		if (target === "desktop") {
			setDesktopError(null);
			setBrokenDesktop(false);
		} else {
			setMobileError(null);
			setBrokenMobile(false);
		}
		if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
			if (target === "desktop") setDesktopError(t.organizer.coverReadError);
			else setMobileError(t.organizer.coverReadError);
			return;
		}
		try {
			if (target === "desktop") onChangeDesktop(await compressCoverFile(file, 1600, 900));
			else onChangeMobile(await compressCoverFile(file, 800, 1e3));
		} catch {
			if (target === "desktop") setDesktopError(t.organizer.coverReadError);
			else setMobileError(t.organizer.coverReadError);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-semibold text-foreground/85",
				children: t.organizer.coverSectionLabel
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-[11px] font-semibold text-muted-foreground",
				children: [isCustomDesktop ? t.organizer.coverCustomBadge : t.organizer.coverDefaultBadge, hasCustomMobile ? ` · ${t.organizer.coverMobileCustomBadge}` : ""]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[20px] border border-slate-900/12 dark:border-white/20 bg-white/40 dark:bg-white/8 p-4 space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-2xl border border-brand/25 bg-brand/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground/90",
					children: t.organizer.coverSpecsHint
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-[16px] border border-slate-900/10 dark:border-white/15 bg-white/45 dark:bg-white/5 p-3.5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-between gap-2 text-xs font-semibold text-foreground",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.coverDesktopSlotLabel]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative aspect-[16/9] w-full overflow-hidden rounded-[12px] border border-white/50 dark:border-white/20 bg-[#141517]",
								children: !brokenDesktop ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: effectiveDesktop,
									alt: t.organizer.coverDesktopSlotLabel,
									onError: () => setBrokenDesktop(true),
									className: "h-full w-full object-cover"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-full w-full items-center justify-center text-xs text-slate-400",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image$1, { className: "h-5 w-5" })
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: desktopInputRef,
												type: "file",
												accept: "image/jpeg,image/png,image/webp",
												onChange: (e) => handleFileChange("desktop", e),
												className: "hidden"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												onClick: () => desktopInputRef.current?.click(),
												className: "h-[38px]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.coverUploadBtn]
											}),
											imageUrl.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "ghost",
												onClick: () => {
													setDesktopError(null);
													setBrokenDesktop(false);
													onChangeDesktop("");
												},
												className: "h-[38px]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), t.organizer.coverResetBtn]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										value: imageUrl.startsWith("data:image/") ? "" : imageUrl,
										onChange: (e) => {
											setDesktopError(null);
											setBrokenDesktop(false);
											onChangeDesktop(e.target.value);
										},
										placeholder: t.organizer.coverUrlPlaceholder
									}),
									desktopError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-medium text-red-600 dark:text-red-400",
										children: desktopError
									})
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-[16px] border border-slate-900/10 dark:border-white/15 bg-white/45 dark:bg-white/5 p-3.5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 font-semibold text-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.coverMobileSlotLabel]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-medium text-muted-foreground",
									children: hasCustomMobile ? t.organizer.coverMobileCustomBadge : t.organizer.coverMobileFallbackBadge
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center rounded-[12px] border border-white/50 dark:border-white/20 bg-[#141517]/90 py-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "relative aspect-[4/3] h-36 sm:h-40 overflow-hidden rounded-[10px] border border-white/25 bg-[#141517]",
									children: !brokenMobile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: effectiveMobile,
										alt: t.organizer.coverMobileSlotLabel,
										onError: () => setBrokenMobile(true),
										className: `h-full w-full object-cover ${hasCustomMobile ? "" : "opacity-70"}`
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex h-full w-full items-center justify-center text-xs text-slate-400",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image$1, { className: "h-5 w-5" })
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: mobileInputRef,
												type: "file",
												accept: "image/jpeg,image/png,image/webp",
												onChange: (e) => handleFileChange("mobile", e),
												className: "hidden"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												onClick: () => mobileInputRef.current?.click(),
												className: "h-[38px]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.coverUploadBtn]
											}),
											mobileImageUrl.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "ghost",
												onClick: () => {
													setMobileError(null);
													setBrokenMobile(false);
													onChangeMobile("");
												},
												className: "h-[38px]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), t.organizer.coverMobileResetBtn]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										value: mobileImageUrl.startsWith("data:image/") ? "" : mobileImageUrl,
										onChange: (e) => {
											setMobileError(null);
											setBrokenMobile(false);
											onChangeMobile(e.target.value);
										},
										placeholder: t.organizer.coverMobileUrlPlaceholder
									}),
									mobileError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-medium text-red-600 dark:text-red-400",
										children: mobileError
									})
								]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 pt-2 border-t border-slate-900/8 dark:border-white/10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-medium text-muted-foreground",
						children: t.organizer.coverPresetsLabel
					}), COVER_PRESETS.map((preset) => {
						const selected = effectiveDesktop === preset.src;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setDesktopError(null);
								setBrokenDesktop(false);
								onChangeDesktop(preset.src);
							},
							title: getFormatLabel(preset.format),
							className: `relative h-9 w-16 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${selected ? "border-[#FF5F00] ring-2 ring-[#FF5F00]/30 scale-[1.03]" : "border-white/50 dark:border-white/20 opacity-80 hover:opacity-100"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: preset.src,
								alt: getFormatLabel(preset.format),
								className: "h-full w-full object-cover"
							})
						}, preset.format);
					})]
				})
			]
		})]
	});
};
// src/components/FormBuilderWorkspace.tsx
var FIELD_TYPES = [
	"text",
	"number",
	"select",
	"multiselect",
	"radio",
	"checkbox",
	"date",
	"phone",
	"license_plate"
];
function getFieldIcon(type) {
	switch (type) {
		case "number": return Hash;
		case "select": return ListFilter;
		case "multiselect": return SquareCheckBig;
		case "radio": return CircleDot;
		case "checkbox": return ToggleLeft;
		case "date": return Calendar;
		case "phone": return Phone;
		case "license_plate": return Car;
		default: return Type;
	}
}
function draftFromField(f) {
	return {
		id: f.id,
		label: f.label,
		type: f.type,
		required: Boolean(f.required),
		options: parseFieldOptions(f.options_json),
		validationRule: parseValidationRule(f.validation_rule),
		dependsOnKey: f.depends_on_key || "",
		dependsOnValue: f.depends_on_value || ""
	};
}
function hasOptionsType(type) {
	return type === "select" || type === "multiselect" || type === "radio";
}
var FormBuilderWorkspace = ({ eventDetail, fields, onReloadEvent, onFieldsLocalUpdate, onFeedback, onError }) => {
	const { lang, t, getFieldTypeLabel } = useLanguage();
	const [dragPayload, setDragPayload] = (0, import_react.useState)(null);
	const [dropIndex, setDropIndex] = (0, import_react.useState)(null);
	const [expandedFieldId, setExpandedFieldId] = (0, import_react.useState)(null);
	const [draft, setDraft] = (0, import_react.useState)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [previewValues, setPreviewValues] = (0, import_react.useState)({});
	const [previewErrors, setPreviewErrors] = (0, import_react.useState)({});
	const [previewChecked, setPreviewChecked] = (0, import_react.useState)(null);
	const [phoneCodes, setPhoneCodes] = (0, import_react.useState)([]);
	const [plateFormats, setPlateFormats] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		Promise.all([apiRequest("/dictionaries/phone-codes"), apiRequest("/dictionaries/plate-formats")]).then(([pc, pf]) => {
			setPhoneCodes(pc.items);
			setPlateFormats(pf.items);
		}).catch(() => {});
	}, []);
	(0, import_react.useEffect)(() => {
		setExpandedFieldId(null);
		setDraft(null);
		setPreviewValues({});
		setPreviewErrors({});
		setPreviewChecked(null);
	}, [eventDetail.id]);
	(0, import_react.useEffect)(() => {
		if (expandedFieldId && !fields.some((f) => f.id === expandedFieldId)) {
			setExpandedFieldId(null);
			setDraft(null);
		}
	}, [fields, expandedFieldId]);
	const openEditorForField = async (field) => {
		if (expandedFieldId === field.id) {
			await commitDraftIfDirty();
			setExpandedFieldId(null);
			setDraft(null);
			return;
		}
		if (draft && draft.id !== field.id) await commitDraftIfDirty();
		setExpandedFieldId(field.id);
		setDraft(draftFromField(field));
	};
	const buildPatchPayload = (d) => {
		const cleanOptions = hasOptionsType(d.type) ? d.options.map((o) => o.trim()).filter(Boolean) : null;
		const rule = {};
		if (d.type === "number") {
			if (d.validationRule.min !== void 0 && !Number.isNaN(d.validationRule.min)) rule.min = d.validationRule.min;
			if (d.validationRule.max !== void 0 && !Number.isNaN(d.validationRule.max)) rule.max = d.validationRule.max;
		} else if (d.type === "text" && d.validationRule.regex?.trim()) rule.regex = d.validationRule.regex.trim();
		else if (d.type === "date") {
			if (d.validationRule.dateMin) rule.dateMin = d.validationRule.dateMin;
			if (d.validationRule.dateMax) rule.dateMax = d.validationRule.dateMax;
		} else if (d.type === "license_plate" && d.validationRule.countryIso) rule.countryIso = d.validationRule.countryIso;
		return {
			type: d.type,
			label: d.label.trim() || getFieldTypeLabel(d.type),
			required: d.required,
			options: cleanOptions,
			validationRule: Object.keys(rule).length > 0 ? rule : null,
			dependsOnKey: d.dependsOnKey || null,
			dependsOnValue: d.dependsOnKey ? d.dependsOnValue || null : null
		};
	};
	const commitDraftIfDirty = async (targetDraft) => {
		const d = targetDraft || draft;
		if (!d) return true;
		const orig = fields.find((f) => f.id === d.id);
		if (!orig) return true;
		const origDraft = draftFromField(orig);
		if (JSON.stringify(origDraft) === JSON.stringify(d)) return true;
		setSaving(true);
		onError("");
		try {
			const payload = buildPatchPayload(d);
			const res = await apiRequest(`/events/${eventDetail.id}/fields/${d.id}`, {
				method: "PATCH",
				body: JSON.stringify(payload)
			});
			if (Array.isArray(res.items)) onFieldsLocalUpdate(res.items);
			else onFieldsLocalUpdate(fields.map((f) => f.id === d.id ? {
				...f,
				type: d.type,
				label: payload.label,
				required: payload.required ? 1 : 0,
				options_json: payload.options ? JSON.stringify(payload.options) : null,
				validation_rule: payload.validationRule ? JSON.stringify(payload.validationRule) : null,
				depends_on_key: payload.dependsOnKey,
				depends_on_value: payload.dependsOnValue
			} : f));
			onFeedback(t.organizer.msgFieldUpdated);
			return true;
		} catch (err) {
			onError(err instanceof ApiError ? err.message : t.organizer.errSave);
			return false;
		} finally {
			setSaving(false);
		}
	};
	const insertPaletteFieldAt = async (fieldType, insertIndex, branchMeta) => {
		if (saving) return;
		if (!branchMeta?.skipCommit) {
			if (!await commitDraftIfDirty()) return;
		}
		setSaving(true);
		onError("");
		try {
			const defaultOptions = hasOptionsType(fieldType) ? lang === "en" ? ["Option 1", "Option 2"] : ["Вариант 1", "Вариант 2"] : void 0;
			const res = await apiRequest(`/events/${eventDetail.id}/fields`, {
				method: "POST",
				body: JSON.stringify({
					label: branchMeta?.label || getFieldTypeLabel(fieldType),
					type: fieldType,
					required: true,
					options: defaultOptions,
					fieldOrder: insertIndex + 1,
					dependsOnKey: branchMeta?.dependsOnKey,
					dependsOnValue: branchMeta?.dependsOnValue
				})
			});
			const nextFields = Array.isArray(res.items) ? res.items : (await apiRequest(`/events/${eventDetail.id}`)).fields;
			onFieldsLocalUpdate(nextFields);
			const created = nextFields.find((f) => f.id === res.id);
			if (created) {
				setExpandedFieldId(created.id);
				setDraft(draftFromField(created));
			}
			onFeedback(t.organizer.msgFieldAdded);
		} catch (err) {
			onError(err instanceof ApiError ? err.message : t.organizer.errFieldAdd);
		} finally {
			setSaving(false);
		}
	};
	const handleDuplicateField = async (f, index) => {
		if (saving) return;
		if (!await commitDraftIfDirty()) return;
		setSaving(true);
		onError("");
		try {
			const source = draft && draft.id === f.id ? buildPatchPayload(draft) : null;
			const options = source ? source.options ?? [] : parseFieldOptions(f.options_json);
			const rule = source ? source.validationRule ?? {} : parseValidationRule(f.validation_rule);
			const res = await apiRequest(`/events/${eventDetail.id}/fields`, {
				method: "POST",
				body: JSON.stringify({
					label: `${source ? source.label : f.label} (${lang === "en" ? "copy" : "копия"})`,
					type: source ? source.type : f.type,
					required: source ? source.required : Boolean(f.required),
					options: options.length > 0 ? options : void 0,
					validationRule: Object.keys(rule).length > 0 ? rule : void 0,
					fieldOrder: index + 2,
					dependsOnKey: (source ? source.dependsOnKey : f.depends_on_key) || void 0,
					dependsOnValue: (source ? source.dependsOnValue : f.depends_on_value) || void 0
				})
			});
			const nextFields = Array.isArray(res.items) ? res.items : (await apiRequest(`/events/${eventDetail.id}`)).fields;
			onFieldsLocalUpdate(nextFields);
			const created = nextFields.find((x) => x.id === res.id);
			if (created) {
				setExpandedFieldId(created.id);
				setDraft(draftFromField(created));
			}
			onFeedback(t.organizer.msgFieldAdded);
		} catch (err) {
			onError(err instanceof ApiError ? err.message : t.organizer.errFieldAdd);
		} finally {
			setSaving(false);
		}
	};
	const handleCreateBranchForOption = async (parentDraft, parentIndex, optionValue) => {
		const cleanOpt = optionValue.trim();
		if (!cleanOpt || saving) return;
		if (!await commitDraftIfDirty(parentDraft)) return;
		const parentField = fields.find((f) => f.id === parentDraft.id);
		if (!parentField) return;
		await insertPaletteFieldAt("select", parentIndex + 1, {
			label: `${t.organizer.newBranchDefaultLabel} (${cleanOpt})`,
			dependsOnKey: parentField.field_key,
			dependsOnValue: cleanOpt,
			skipCommit: true
		});
	};
	const persistFieldOrder = async (nextFields) => {
		const prevFields = fields;
		onFieldsLocalUpdate(nextFields);
		onError("");
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/fields/reorder`, {
				method: "PATCH",
				body: JSON.stringify({ orderedIds: nextFields.map((f) => f.id) })
			});
			if (Array.isArray(res.items)) onFieldsLocalUpdate(res.items);
			onFeedback(t.organizer.msgOrderSaved);
		} catch (err) {
			onFieldsLocalUpdate(prevFields);
			onError(err instanceof ApiError ? err.message : t.organizer.errOrder);
		}
	};
	const moveFieldByStep = async (index, delta) => {
		const targetIndex = index + delta;
		if (targetIndex < 0 || targetIndex >= fields.length) return;
		const copy = [...fields];
		const [item] = copy.splice(index, 1);
		copy.splice(targetIndex, 0, item);
		await persistFieldOrder(copy);
	};
	const handleCanvasDropAt = async (targetIdx, e) => {
		e.preventDefault();
		e.stopPropagation();
		let payload = dragPayload;
		if (!payload) try {
			const raw = e.dataTransfer.getData("application/json");
			if (raw) payload = JSON.parse(raw);
		} catch {
			payload = null;
		}
		setDragPayload(null);
		setDropIndex(null);
		if (!payload) return;
		if (payload.kind === "palette") {
			await insertPaletteFieldAt(payload.fieldType, targetIdx);
			return;
		}
		if (payload.kind === "field") {
			const fromIndex = fields.findIndex((f) => f.id === payload.fieldId);
			if (fromIndex === -1) return;
			let nextIdx = targetIdx;
			if (fromIndex < targetIdx) nextIdx = targetIdx - 1;
			if (fromIndex === nextIdx) return;
			const copy = [...fields];
			const [moved] = copy.splice(fromIndex, 1);
			copy.splice(nextIdx, 0, moved);
			await persistFieldOrder(copy);
		}
	};
	const handleToggleRequired = async (field) => {
		const prevFields = fields;
		const nextReq = !field.required;
		onFieldsLocalUpdate(fields.map((f) => f.id === field.id ? {
			...f,
			required: nextReq ? 1 : 0
		} : f));
		if (draft && draft.id === field.id) setDraft({
			...draft,
			required: nextReq
		});
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/fields/${field.id}`, {
				method: "PATCH",
				body: JSON.stringify({ required: nextReq })
			});
			if (Array.isArray(res.items)) onFieldsLocalUpdate(res.items);
			onFeedback(t.organizer.msgFieldUpdated);
		} catch (err) {
			onFieldsLocalUpdate(prevFields);
			if (draft && draft.id === field.id) setDraft({
				...draft,
				required: Boolean(field.required)
			});
			onError(err instanceof ApiError ? err.message : t.organizer.errSave);
		}
	};
	const handleDeleteField = async (fieldId) => {
		if (saving) return;
		if (draft && draft.id !== fieldId) {
			if (!await commitDraftIfDirty()) return;
		}
		const prevFields = fields;
		const removed = fields.find((f) => f.id === fieldId);
		onFieldsLocalUpdate(fields.filter((f) => f.id !== fieldId).map((f) => removed?.field_key && f.depends_on_key === removed.field_key ? {
			...f,
			depends_on_key: null,
			depends_on_value: null
		} : f));
		if (expandedFieldId === fieldId) {
			setExpandedFieldId(null);
			setDraft(null);
		}
		setSaving(true);
		onError("");
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/fields/${fieldId}`, { method: "DELETE" });
			if (Array.isArray(res.items)) onFieldsLocalUpdate(res.items);
			onFeedback(t.organizer.msgFieldUpdated);
		} catch (err) {
			onFieldsLocalUpdate(prevFields);
			onError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setSaving(false);
		}
	};
	const liveFields = (0, import_react.useMemo)(() => {
		if (!draft) return fields;
		return fields.map((f) => {
			if (f.id !== draft.id) return f;
			const cleanOpts = hasOptionsType(draft.type) ? draft.options.map((o) => o.trim()).filter(Boolean) : null;
			return {
				...f,
				label: draft.label || f.label,
				type: draft.type,
				required: draft.required ? 1 : 0,
				options_json: cleanOpts ? JSON.stringify(cleanOpts) : null,
				validation_rule: JSON.stringify(draft.validationRule),
				depends_on_key: draft.dependsOnKey || null,
				depends_on_value: draft.dependsOnKey ? draft.dependsOnValue || null : null
			};
		});
	}, [fields, draft]);
	const liveFieldByKey = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const f of liveFields) map.set(f.field_key, f);
		return map;
	}, [liveFields]);
	const previewValueByKey = (0, import_react.useMemo)(() => {
		const map = {};
		for (const f of liveFields) map[f.field_key] = (previewValues[String(f.id)] ?? "").trim();
		return map;
	}, [liveFields, previewValues]);
	const visiblePreviewFields = (0, import_react.useMemo)(() => liveFields.filter((f) => isFieldVisible(f, liveFieldByKey, previewValueByKey)), [
		liveFields,
		liveFieldByKey,
		previewValueByKey
	]);
	const getValidParentCandidates = (currentField) => {
		const descendants = /* @__PURE__ */ new Set([currentField.field_key]);
		let changed = true;
		while (changed) {
			changed = false;
			for (const f of liveFields) if (f.depends_on_key && descendants.has(f.depends_on_key) && !descendants.has(f.field_key)) {
				descendants.add(f.field_key);
				changed = true;
			}
		}
		return liveFields.filter((f) => !descendants.has(f.field_key));
	};
	const handlePreviewValidate = () => {
		const errs = {};
		for (const field of visiblePreviewFields) {
			const raw = (previewValues[String(field.id)] ?? "").trim();
			const rule = parseValidationRule(field.validation_rule);
			if (field.required && (!raw || field.type === "checkbox" && raw !== "true")) {
				errs[field.id] = lang === "en" ? `Field "${field.label}" is required` : `Поле «${field.label}» обязательно для заполнения`;
				continue;
			}
			if (!raw) continue;
			if (field.type === "number") {
				const num = Number(raw);
				if (Number.isNaN(num)) errs[field.id] = lang === "en" ? "Must be a number" : "Введите число";
				else if (rule.min !== void 0 && num < rule.min) errs[field.id] = lang === "en" ? `Minimum: ${rule.min}` : `Минимум: ${rule.min}`;
				else if (rule.max !== void 0 && num > rule.max) errs[field.id] = lang === "en" ? `Maximum: ${rule.max}` : `Максимум: ${rule.max}`;
			} else if (field.type === "phone") {
				const digits = raw.replace(/\D/g, "");
				if (digits.length < 10 || digits.length > 15) errs[field.id] = lang === "en" ? "Phone must contain 10-15 digits with country code" : "Укажите телефон с кодом страны (10–15 цифр)";
			} else if (field.type === "license_plate") {
				const norm = raw.toUpperCase().replace(/\s+/g, "");
				const targets = rule.countryIso ? plateFormats.filter((p) => p.country_iso === rule.countryIso) : plateFormats;
				if (!(targets.length === 0 || targets.some((p) => {
					try {
						return new RegExp(p.regex, "i").test(norm);
					} catch {
						return false;
					}
				}))) errs[field.id] = lang === "en" ? `Invalid plate format (${targets.map((p) => p.example).join(", ")})` : `Неверный формат госномера (${targets.map((p) => p.example).join(", ")})`;
			} else if (field.type === "text" && rule.regex) try {
				if (!new RegExp(rule.regex).test(raw)) errs[field.id] = lang === "en" ? "Does not match pattern" : "Не соответствует шаблону";
			} catch {}
		}
		setPreviewErrors(errs);
		setPreviewChecked(Object.keys(errs).length === 0);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "p-4 sm:p-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 mb-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-sm font-bold text-foreground",
					children: t.organizer.paletteTitle
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: t.organizer.paletteHint
				})] })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-2",
				children: FIELD_TYPES.map((ft) => {
					const Icon = getFieldIcon(ft);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						draggable: true,
						onDragStart: (e) => {
							const payload = {
								kind: "palette",
								fieldType: ft
							};
							setDragPayload(payload);
							e.dataTransfer.effectAllowed = "copy";
							e.dataTransfer.setData("application/json", JSON.stringify(payload));
						},
						onDragEnd: () => {
							setDragPayload(null);
							setDropIndex(null);
						},
						onClick: () => {
							const activeIdx = expandedFieldId ? fields.findIndex((f) => f.id === expandedFieldId) : -1;
							insertPaletteFieldAt(ft, activeIdx >= 0 ? activeIdx + 1 : fields.length);
						},
						role: "button",
						tabIndex: 0,
						onKeyDown: (e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								insertPaletteFieldAt(ft, fields.length);
							}
						},
						className: "inline-flex items-center gap-2 rounded-xl border border-white/60 dark:border-white/20 bg-white/55 dark:bg-white/10 px-3 py-2 text-xs font-semibold text-foreground hover:border-brand hover:bg-white/85 dark:hover:bg-white/20 cursor-grab active:cursor-grabbing transition-colors select-none",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GripVertical, { className: "h-3.5 w-3.5 text-muted-foreground shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-3.5 w-3.5 text-brand shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: getFieldTypeLabel(ft) }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5 text-muted-foreground shrink-0" })
						]
					}, ft);
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "lg:col-span-7 p-5 sm:p-6",
				onDragOver: (e) => {
					e.preventDefault();
					if (dropIndex === null) setDropIndex(fields.length);
				},
				onDragLeave: (e) => {
					if (!e.currentTarget.contains(e.relatedTarget)) setDropIndex(null);
				},
				onDrop: (e) => handleCanvasDropAt(dropIndex ?? fields.length, e),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-border",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-bold text-foreground",
						children: t.organizer.fieldsTitle
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: t.organizer.fieldsDragHint
					})] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 space-y-3",
					children: fields.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						onDragOver: (e) => {
							e.preventDefault();
							setDropIndex(0);
						},
						onDrop: (e) => handleCanvasDropAt(0, e),
						className: `rounded-2xl border-2 border-dashed p-10 text-center text-xs transition-colors ${dropIndex === 0 ? "border-brand bg-[#FF5F00]/10 text-foreground font-semibold" : "border-slate-900/15 dark:border-white/20 text-muted-foreground"}`,
						children: t.organizer.emptyFields
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						fields.map((f, idx) => {
							const isExpanded = expandedFieldId === f.id && draft?.id === f.id;
							const isDraggingSelf = dragPayload?.kind === "field" && dragPayload.fieldId === f.id;
							const showDropBefore = dropIndex === idx;
							const parentField = f.depends_on_key ? liveFieldByKey.get(f.depends_on_key) : null;
							const Icon = getFieldIcon(f.type);
							const validParents = isExpanded ? getValidParentCandidates(f) : [];
							const selectedParent = isExpanded && draft?.dependsOnKey ? liveFieldByKey.get(draft.dependsOnKey) : null;
							const parentOptions = selectedParent ? parseFieldOptions(selectedParent.options_json) : [];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [showDropBefore && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mb-2 h-1.5 rounded-full bg-brand transition-all" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								draggable: !isExpanded,
								onDragStart: (e) => {
									if (isExpanded) return;
									const payload = {
										kind: "field",
										fieldId: f.id
									};
									setDragPayload(payload);
									e.dataTransfer.effectAllowed = "move";
									e.dataTransfer.setData("application/json", JSON.stringify(payload));
								},
								onDragEnd: () => {
									setDragPayload(null);
									setDropIndex(null);
								},
								onDragOver: (e) => {
									e.preventDefault();
									e.stopPropagation();
									const rect = e.currentTarget.getBoundingClientRect();
									const before = e.clientY < rect.top + rect.height / 2;
									setDropIndex(before ? idx : idx + 1);
								},
								onDrop: (e) => {
									const rect = e.currentTarget.getBoundingClientRect();
									const before = e.clientY < rect.top + rect.height / 2;
									handleCanvasDropAt(before ? idx : idx + 1, e);
								},
								className: `rounded-2xl border transition-all ${f.depends_on_key ? "ml-3 sm:ml-5 border-l-4 border-l-brand/70" : ""} ${isDraggingSelf ? "opacity-45 border-brand bg-[#FF5F00]/10" : isExpanded ? "border-brand bg-white/75 dark:bg-white/14 shadow-[0_8px_28px_rgba(255,95,0,0.12)]" : "border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/8 hover:border-brand/55"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2.5 p-3.5 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										onClick: () => openEditorForField(f),
										className: "flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mt-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-brand shrink-0",
											onClick: (e) => e.stopPropagation(),
											title: "Drag",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GripVertical, { className: "h-4 w-4" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1 break-words",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-[11px] text-muted-foreground",
														children: [String(idx + 1).padStart(2, "0"), "."]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-3.5 w-3.5 text-brand shrink-0" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-foreground",
														children: isExpanded && draft ? draft.label || f.label : f.label
													}),
													(isExpanded && draft ? draft.required : Boolean(f.required)) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-brand font-bold",
														children: "*"
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: getFieldTypeLabel(isExpanded && draft ? draft.type : f.type) }), parentField && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 rounded-md bg-[#FF5F00]/12 px-1.5 py-0.5 text-[11px] font-medium text-brand",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-3 w-3 shrink-0" }),
														t.organizer.scenarioBadgeIf,
														" «",
														parentField.label,
														"» = «",
														f.depends_on_value || "*",
														"»"
													]
												})]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-1 shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleToggleRequired(f),
												className: `rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${(isExpanded && draft ? draft.required : Boolean(f.required)) ? "bg-[#FF5F00]/15 text-brand border border-[#FF5F00]/30" : "bg-slate-900/5 dark:bg-white/10 text-muted-foreground border border-border"}`,
												children: (isExpanded && draft ? draft.required : Boolean(f.required)) ? t.organizer.requiredBadge : t.organizer.optionalBadge
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: idx === 0,
												onClick: () => moveFieldByStep(idx, -1),
												"aria-label": t.organizer.moveUpAria,
												className: "rounded-lg p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "h-3.5 w-3.5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: idx === fields.length - 1,
												onClick: () => moveFieldByStep(idx, 1),
												"aria-label": t.organizer.moveDownAria,
												className: "rounded-lg p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "h-3.5 w-3.5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => openEditorForField(f),
												"aria-label": t.organizer.editFieldLabel,
												className: `rounded-lg p-1.5 cursor-pointer transition-colors ${isExpanded ? "bg-brand text-white" : "text-muted-foreground hover:text-brand"}`,
												children: isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "h-3.5 w-3.5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleDeleteField(f.id),
												"aria-label": t.organizer.deleteField,
												className: "rounded-lg p-1.5 text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
											})
										]
									})]
								}), isExpanded && draft && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-border/70 p-4 sm:p-5 space-y-5 bg-white/35 dark:bg-black/15 rounded-b-2xl",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 sm:grid-cols-12 gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-7",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-semibold text-foreground/85 mb-1",
													children: t.organizer.fieldNameLabel
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "text",
													value: draft.label,
													onChange: (e) => setDraft({
														...draft,
														label: e.target.value
													}),
													placeholder: t.organizer.fieldNamePlaceholder
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-semibold text-foreground/85 mb-1",
													children: t.organizer.fieldTypeLabel
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
													value: draft.type,
													onChange: (e) => {
														const nextType = e.target.value;
														const nextOpts = hasOptionsType(nextType) && draft.options.length === 0 ? lang === "en" ? ["Option 1", "Option 2"] : ["Вариант 1", "Вариант 2"] : draft.options;
														setDraft({
															...draft,
															type: nextType,
															options: nextOpts
														});
													},
													children: FIELD_TYPES.map((ft) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: ft,
														children: getFieldTypeLabel(ft)
													}, ft))
												})]
											})]
										}),
										hasOptionsType(draft.type) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2.5 rounded-xl border border-border/70 bg-white/45 dark:bg-white/5 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-xs font-bold text-foreground",
													children: t.organizer.optionsSectionTitle
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "space-y-2",
													children: draft.options.map((opt, optIdx) => {
														const linkedCount = fields.filter((child) => child.depends_on_key === f.field_key && child.depends_on_value === opt.trim()).length;
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center gap-2",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[11px] text-muted-foreground w-4 shrink-0",
																	children: [optIdx + 1, "."]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																	type: "text",
																	value: opt,
																	onChange: (e) => {
																		const copy = [...draft.options];
																		copy[optIdx] = e.target.value;
																		setDraft({
																			...draft,
																			options: copy
																		});
																	},
																	placeholder: t.organizer.optionPlaceholder,
																	className: "flex-1 min-w-[140px] min-h-[34px] py-1 text-xs"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	title: t.organizer.branchTooltip,
																	onClick: () => handleCreateBranchForOption(draft, idx, opt),
																	className: "inline-flex items-center gap-1 rounded-lg border border-[#FF5F00]/35 bg-[#FF5F00]/10 px-2.5 py-1.5 text-[11px] font-semibold text-brand hover:bg-[#FF5F00]/20 cursor-pointer shrink-0",
																	children: [
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-3 w-3" }),
																		t.organizer.addBranchBtn,
																		linkedCount > 0 ? ` (${linkedCount})` : ""
																	]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	"aria-label": t.organizer.removeOptionAria,
																	disabled: draft.options.length <= 1,
																	onClick: () => {
																		const next = draft.options.filter((_, i) => i !== optIdx);
																		setDraft({
																			...draft,
																			options: next
																		});
																	},
																	className: "rounded-lg p-1.5 text-muted-foreground hover:text-red-500 disabled:opacity-30 cursor-pointer shrink-0",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
																})
															]
														}, optIdx);
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
													type: "button",
													size: "sm",
													variant: "outline",
													onClick: () => setDraft({
														...draft,
														options: [...draft.options, lang === "en" ? `Option ${draft.options.length + 1}` : `Вариант ${draft.options.length + 1}`]
													}),
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), t.organizer.addOptionBtn]
												})
											]
										}),
										(draft.type === "number" || draft.type === "text" || draft.type === "date" || draft.type === "license_plate") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2 rounded-xl border border-border/70 bg-white/45 dark:bg-white/5 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-xs font-bold text-foreground",
													children: t.organizer.validationSectionTitle
												}),
												draft.type === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														type: "number",
														value: draft.validationRule.min ?? "",
														onChange: (e) => setDraft({
															...draft,
															validationRule: {
																...draft.validationRule,
																min: e.target.value === "" ? void 0 : Number(e.target.value)
															}
														}),
														placeholder: t.organizer.minPlaceholder,
														className: "min-h-[34px] text-xs font-mono"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														type: "number",
														value: draft.validationRule.max ?? "",
														onChange: (e) => setDraft({
															...draft,
															validationRule: {
																...draft.validationRule,
																max: e.target.value === "" ? void 0 : Number(e.target.value)
															}
														}),
														placeholder: t.organizer.maxPlaceholder,
														className: "min-h-[34px] text-xs font-mono"
													})]
												}),
												draft.type === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "text",
													value: draft.validationRule.regex ?? "",
													onChange: (e) => setDraft({
														...draft,
														validationRule: {
															...draft.validationRule,
															regex: e.target.value
														}
													}),
													placeholder: t.organizer.regexPlaceholder,
													className: "min-h-[34px] text-xs font-mono"
												}),
												draft.type === "date" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														type: "date",
														value: draft.validationRule.dateMin ?? "",
														onChange: (e) => setDraft({
															...draft,
															validationRule: {
																...draft.validationRule,
																dateMin: e.target.value
															}
														}),
														"aria-label": t.organizer.dateMinPlaceholder,
														className: "min-h-[34px] text-xs font-mono"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														type: "date",
														value: draft.validationRule.dateMax ?? "",
														onChange: (e) => setDraft({
															...draft,
															validationRule: {
																...draft.validationRule,
																dateMax: e.target.value
															}
														}),
														"aria-label": t.organizer.dateMaxPlaceholder,
														className: "min-h-[34px] text-xs font-mono"
													})]
												}),
												draft.type === "license_plate" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] text-muted-foreground mb-1",
													children: t.organizer.plateCountryLabel
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
													value: draft.validationRule.countryIso ?? "",
													onChange: (e) => setDraft({
														...draft,
														validationRule: {
															...draft.validationRule,
															countryIso: e.target.value || void 0
														}
													}),
													className: "min-h-[34px] text-xs",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "",
															children: t.organizer.allCountriesOpt
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "RU",
															children: "RU"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "BY",
															children: "BY"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "KZ",
															children: "KZ"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "RS",
															children: "RS"
														})
													]
												})] })
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2.5 rounded-xl border border-border/70 bg-white/45 dark:bg-white/5 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs font-bold text-foreground inline-flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.scenarioSectionTitle]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
													value: draft.dependsOnKey ? "conditional" : "always",
													onChange: (e) => {
														if (e.target.value === "always") setDraft({
															...draft,
															dependsOnKey: "",
															dependsOnValue: ""
														});
														else if (validParents.length > 0) {
															const firstParent = validParents[0];
															const opts = parseFieldOptions(firstParent.options_json);
															setDraft({
																...draft,
																dependsOnKey: firstParent.field_key,
																dependsOnValue: opts[0] || (firstParent.type === "checkbox" ? "true" : "")
															});
														}
													},
													className: "w-auto min-h-[32px] py-1 text-xs font-semibold",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "always",
														children: t.organizer.scenarioAlways
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "conditional",
														disabled: validParents.length === 0,
														children: t.organizer.scenarioConditional
													})]
												})]
											}), draft.dependsOnKey && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-semibold text-muted-foreground mb-1",
													children: t.organizer.scenarioParentLabel
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
													value: draft.dependsOnKey,
													onChange: (e) => {
														const newKey = e.target.value;
														const chosen = validParents.find((p) => p.field_key === newKey);
														const opts = chosen ? parseFieldOptions(chosen.options_json) : [];
														setDraft({
															...draft,
															dependsOnKey: newKey,
															dependsOnValue: opts[0] || (chosen?.type === "checkbox" ? "true" : "")
														});
													},
													className: "min-h-[36px] text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "",
														children: t.organizer.scenarioSelectParent
													}), validParents.map((p) => {
														const pIndex = fields.findIndex((x) => x.id === p.id);
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
															value: p.field_key,
															children: [
																String(pIndex + 1).padStart(2, "0"),
																". ",
																p.label
															]
														}, p.id);
													})]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-semibold text-muted-foreground mb-1",
													children: t.organizer.scenarioValueLabel
												}), parentOptions.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
													value: draft.dependsOnValue,
													onChange: (e) => setDraft({
														...draft,
														dependsOnValue: e.target.value
													}),
													className: "min-h-[36px] text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "",
														children: t.organizer.scenarioSelectValue
													}), parentOptions.map((po) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: po,
														children: po
													}, po))]
												}) : selectedParent?.type === "checkbox" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
													value: draft.dependsOnValue,
													onChange: (e) => setDraft({
														...draft,
														dependsOnValue: e.target.value
													}),
													className: "min-h-[36px] text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "true",
														children: t.organizer.scenarioTrueOpt
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "false",
														children: t.organizer.scenarioFalseOpt
													})]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "text",
													value: draft.dependsOnValue,
													onChange: (e) => setDraft({
														...draft,
														dependsOnValue: e.target.value
													}),
													placeholder: t.organizer.scenarioValueInputPlaceholder,
													className: "min-h-[36px] text-xs"
												})] })]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: draft.required,
													onChange: (e) => setDraft({
														...draft,
														required: e.target.checked
													}),
													className: "h-4 w-4 accent-primary"
												}), t.organizer.requiredCheck]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
														type: "button",
														size: "sm",
														variant: "outline",
														onClick: () => handleDuplicateField(f, idx),
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), t.organizer.duplicateField]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														variant: "outline",
														onClick: () => {
															setExpandedFieldId(null);
															setDraft(null);
														},
														children: t.organizer.cancelInline
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														disabled: saving,
														onClick: async () => {
															await commitDraftIfDirty();
															setExpandedFieldId(null);
															setDraft(null);
														},
														children: t.organizer.saveInline
													})
												]
											})]
										})
									]
								})]
							})] }, f.id);
						}),
						dropIndex === fields.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-1.5 rounded-full bg-brand transition-all" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							onDragOver: (e) => {
								e.preventDefault();
								e.stopPropagation();
								setDropIndex(fields.length);
							},
							onDrop: (e) => handleCanvasDropAt(fields.length, e),
							className: `mt-2 rounded-2xl border border-dashed px-4 py-3 text-center text-xs transition-colors ${dropIndex === fields.length ? "border-brand bg-[#FF5F00]/10 text-foreground font-semibold" : "border-slate-900/12 dark:border-white/15 text-muted-foreground"}`,
							children: t.organizer.dropHereHint
						})
					] })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "framed",
				className: "lg:col-span-5 lg:sticky lg:top-24 p-5 sm:p-6 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5 text-xs font-bold text-brand",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), t.organizer.livePreviewTitle]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-muted-foreground",
								children: t.organizer.livePreviewSubtitle
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "rounded-lg bg-slate-900/6 dark:bg-white/10 px-2 py-1 font-mono text-[11px] font-semibold text-foreground tabular-nums",
								children: t.organizer.livePreviewVisibleCount.replace("{v}", String(visiblePreviewFields.length)).replace("{t}", String(liveFields.length))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setPreviewValues({});
									setPreviewErrors({});
									setPreviewChecked(null);
								},
								title: t.organizer.livePreviewResetBtn,
								className: "rounded-lg p-1.5 text-muted-foreground hover:text-brand cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" })
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-white/60 dark:border-white/20 bg-white/50 dark:bg-black/20 p-4 space-y-4 max-h-[68vh] overflow-y-auto",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-b border-border/70 pb-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-semibold text-brand",
									children: t.applicationModal.subtitle
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-0.5 font-display text-base font-bold text-foreground",
									children: eventDetail.title
								})]
							}),
							liveFields.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "py-6 text-center text-xs text-muted-foreground",
								children: t.organizer.livePreviewEmpty
							}) : visiblePreviewFields.map((field) => {
								const val = previewValues[String(field.id)] ?? "";
								const options = parseFieldOptions(field.options_json);
								const fErr = previewErrors[field.id];
								const parentField = field.depends_on_key ? liveFieldByKey.get(field.depends_on_key) : null;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `space-y-1.5 ${parentField ? "rounded-xl border border-[#FF5F00]/30 bg-[#FF5F00]/5 p-3" : ""}`,
									children: [
										parentField && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "inline-flex items-center gap-1 text-[10px] font-semibold text-brand",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-3 w-3" }),
												t.organizer.livePreviewBranchNote,
												": ",
												parentField.label,
												" =",
												" ",
												field.depends_on_value
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block text-xs font-semibold text-foreground/90",
											children: [field.label, field.required ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-brand ml-1",
												children: "*"
											}) : null]
										}),
										field.type === "phone" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col sm:flex-row gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
												onChange: (e) => {
													const code = e.target.value;
													if (code && !val.startsWith(code)) setPreviewValues({
														...previewValues,
														[field.id]: `${code} `
													});
												},
												className: "w-full sm:w-32 shrink-0 text-xs font-mono min-h-[36px]",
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
												onChange: (e) => setPreviewValues({
													...previewValues,
													[field.id]: e.target.value
												}),
												placeholder: t.organizer.livePreviewPhonePlaceholder,
												className: "font-mono min-h-[36px] text-xs flex-1"
											})]
										}),
										field.type === "license_plate" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "text",
												value: val,
												onChange: (e) => setPreviewValues({
													...previewValues,
													[field.id]: e.target.value.toUpperCase()
												}),
												placeholder: "А123ВС777",
												className: "font-mono uppercase min-h-[36px] text-xs"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[10px] text-muted-foreground",
												children: plateFormats.map((p) => `${p.country_iso}: ${p.example}`).join(" · ")
											})]
										}),
										field.type === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "text",
											value: val,
											onChange: (e) => setPreviewValues({
												...previewValues,
												[field.id]: e.target.value
											}),
											className: "min-h-[36px] text-xs"
										}),
										field.type === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											value: val,
											onChange: (e) => setPreviewValues({
												...previewValues,
												[field.id]: e.target.value
											}),
											className: "min-h-[36px] font-mono text-xs"
										}),
										field.type === "date" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "date",
											value: val,
											onChange: (e) => setPreviewValues({
												...previewValues,
												[field.id]: e.target.value
											}),
											className: "min-h-[36px] font-mono text-xs"
										}),
										field.type === "select" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
											value: val,
											onChange: (e) => setPreviewValues({
												...previewValues,
												[field.id]: e.target.value
											}),
											className: "min-h-[36px] text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: t.organizer.livePreviewSelectPlaceholder
											}), options.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: opt,
												children: opt
											}, opt))]
										}),
										field.type === "radio" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-2",
											children: options.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "inline-flex max-w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-white/70 dark:bg-white/10 px-2.5 py-1.5 text-xs font-medium text-foreground cursor-pointer break-words",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "radio",
													name: `preview-${field.id}`,
													checked: val === opt,
													onChange: () => setPreviewValues({
														...previewValues,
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
											className: "flex flex-wrap gap-1.5",
											children: options.map((opt) => {
												const selected = val ? val.split(",").filter(Boolean) : [];
												const isOn = selected.includes(opt);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
													type: "button",
													size: "sm",
													variant: isOn ? "default" : "outline",
													className: "max-w-full whitespace-normal text-left h-auto py-1 text-xs",
													onClick: () => {
														const next = isOn ? selected.filter((s) => s !== opt) : [...selected, opt];
														setPreviewValues({
															...previewValues,
															[field.id]: next.join(",")
														});
													},
													children: opt
												}, opt);
											})
										}),
										field.type === "checkbox" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-2 text-xs text-foreground/90 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: val === "true",
												onChange: (e) => setPreviewValues({
													...previewValues,
													[field.id]: e.target.checked ? "true" : "false"
												}),
												className: "h-4 w-4 rounded border-border accent-primary"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.organizer.livePreviewCheckboxConfirm })]
										}),
										fErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-red-600 dark:text-red-400",
											children: fErr
										})
									]
								}, field.id);
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-border/70 pt-3 space-y-1.5 opacity-80",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-muted-foreground",
									children: eventDetail.team_limit === 0 ? t.organizer.livePreviewTeamUnlimited : t.organizer.livePreviewTeamLabel.replace("{limit}", String(eventDetail.team_limit))
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "text",
									disabled: true,
									placeholder: t.organizer.livePreviewTeamPlaceholder,
									className: "min-h-[34px] text-xs"
								})]
							})
						]
					}),
					previewChecked !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						variant: previewChecked ? "success" : "destructive",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, {
							className: "text-xs",
							children: previewChecked ? t.organizer.livePreviewValidOk : t.organizer.livePreviewValidErr
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "default",
							size: "sm",
							className: "flex-1",
							onClick: handlePreviewValidate,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), t.organizer.livePreviewCheckBtn]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "outline",
							size: "sm",
							onClick: () => {
								setPreviewValues({});
								setPreviewErrors({});
								setPreviewChecked(null);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), t.organizer.livePreviewResetBtn]
						})]
					})
				]
			})]
		})]
	});
};
// src/components/VenuePicker.tsx
var import_leaflet_src = /* @__PURE__ */ __toESM(require_leaflet_src(), 1);
function createVenuePinIcon() {
	return import_leaflet_src.default.divIcon({
		className: "yandex-placefest-venue-pin",
		iconSize: [34, 34],
		iconAnchor: [17, 17],
		html: `<div class="flex h-full w-full items-center justify-center rounded-full border-2 border-white bg-[#FF5F00] text-[#111214] shadow-lg ring-4 ring-[#FF5F00]/30"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`
	});
}
var VenuePicker = ({ address, lat, lng, fallbackLat, fallbackLng, cityName, onChange }) => {
	const { lang, t } = useLanguage();
	const [isDark, setIsDark] = (0, import_react.useState)(() => typeof document !== "undefined" && document.documentElement.classList.contains("dark"));
	(0, import_react.useEffect)(() => {
		if (typeof document === "undefined") return;
		const root = document.documentElement;
		const obs = new MutationObserver(() => {
			setIsDark(root.classList.contains("dark"));
		});
		obs.observe(root, {
			attributes: true,
			attributeFilter: ["class"]
		});
		return () => obs.disconnect();
	}, []);
	const [layerMode, setLayerMode] = (0, import_react.useState)("scheme");
	const [dropdownOpen, setDropdownOpen] = (0, import_react.useState)(false);
	const [searching, setSearching] = (0, import_react.useState)(false);
	const [reversing, setReversing] = (0, import_react.useState)(false);
	const [suggestions, setSuggestions] = (0, import_react.useState)([]);
	const wrapperRef = (0, import_react.useRef)(null);
	const mapHostRef = (0, import_react.useRef)(null);
	const mapRef = (0, import_react.useRef)(null);
	const tileLayersRef = (0, import_react.useRef)([]);
	const markerRef = (0, import_react.useRef)(null);
	const onChangeRef = (0, import_react.useRef)(onChange);
	const addressRef = (0, import_react.useRef)(address);
	const langRef = (0, import_react.useRef)(lang);
	const searchTimeoutRef = (0, import_react.useRef)(null);
	const skipSearchForValueRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		onChangeRef.current = onChange;
	}, [onChange]);
	(0, import_react.useEffect)(() => {
		addressRef.current = address;
	}, [address]);
	(0, import_react.useEffect)(() => {
		langRef.current = lang;
	}, [lang]);
	(0, import_react.useEffect)(() => {
		const handleOutside = (ev) => {
			if (wrapperRef.current && !wrapperRef.current.contains(ev.target)) setDropdownOpen(false);
		};
		document.addEventListener("mousedown", handleOutside);
		return () => document.removeEventListener("mousedown", handleOutside);
	}, []);
	const reverseLookupPoint = async (nextLat, nextLng) => {
		const roundedLat = Number(nextLat.toFixed(6));
		const roundedLng = Number(nextLng.toFixed(6));
		onChangeRef.current({
			address: addressRef.current,
			lat: roundedLat,
			lng: roundedLng
		});
		setReversing(true);
		try {
			const res = await apiRequest(`/geo/reverse?lat=${roundedLat}&lng=${roundedLng}&lang=${langRef.current}`);
			if (res.address) {
				skipSearchForValueRef.current = res.address;
				onChangeRef.current({
					address: res.address,
					lat: roundedLat,
					lng: roundedLng
				});
			}
		} catch {} finally {
			setReversing(false);
		}
	};
	(0, import_react.useEffect)(() => {
		const el = mapHostRef.current;
		if (!el || mapRef.current) return;
		const hasPin = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);
		const startLat = hasPin ? Number(lat) : Number.isFinite(fallbackLat) ? fallbackLat : 55.7558;
		const startLng = hasPin ? Number(lng) : Number.isFinite(fallbackLng) ? fallbackLng : 37.6173;
		const map = import_leaflet_src.default.map(el, {
			crs: import_leaflet_src.default.CRS.EPSG3395,
			center: [startLat, startLng],
			zoom: hasPin ? 15 : 12,
			minZoom: 2,
			maxZoom: 18,
			zoomControl: true,
			attributionControl: true
		});
		map.attributionControl.setPrefix("");
		mapRef.current = map;
		map.on("click", (e) => {
			setDropdownOpen(false);
			reverseLookupPoint(e.latlng.lat, e.latlng.lng);
		});
		const ro = new ResizeObserver(() => {
			map.invalidateSize({ animate: false });
		});
		ro.observe(el);
		const timer = window.setTimeout(() => {
			map.invalidateSize({ animate: false });
		}, 120);
		return () => {
			window.clearTimeout(timer);
			ro.disconnect();
			map.remove();
			mapRef.current = null;
			markerRef.current = null;
			tileLayersRef.current = [];
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const map = mapRef.current;
		if (!map) return;
		for (const lyr of tileLayersRef.current) map.removeLayer(lyr);
		tileLayersRef.current = [];
		const yandexLang = lang === "en" ? "en_US" : "ru_RU";
		const attribution = lang === "en" ? "© Yandex Maps" : "© Яндекс Карты";
		if (layerMode === "scheme") {
			const scheme = import_leaflet_src.default.tileLayer(`/api/v1/map/yandex-tile?l=map&x={x}&y={y}&z={z}&lang=${yandexLang}`, {
				minZoom: 2,
				maxZoom: 18,
				attribution
			}).addTo(map);
			tileLayersRef.current.push(scheme);
		} else {
			const sat = import_leaflet_src.default.tileLayer(`/api/v1/map/yandex-tile?l=sat&x={x}&y={y}&z={z}&lang=${yandexLang}`, {
				minZoom: 2,
				maxZoom: 18,
				attribution
			}).addTo(map);
			const skl = import_leaflet_src.default.tileLayer(`/api/v1/map/yandex-tile?l=skl&x={x}&y={y}&z={z}&lang=${yandexLang}`, {
				minZoom: 2,
				maxZoom: 18
			}).addTo(map);
			tileLayersRef.current.push(sat, skl);
		}
	}, [lang, layerMode]);
	(0, import_react.useEffect)(() => {
		const map = mapRef.current;
		if (!map) return;
		if (!(lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng))) {
			if (markerRef.current) {
				map.removeLayer(markerRef.current);
				markerRef.current = null;
			}
			return;
		}
		const pos = [Number(lat), Number(lng)];
		if (!markerRef.current) {
			const marker = import_leaflet_src.default.marker(pos, {
				icon: createVenuePinIcon(),
				draggable: true
			}).addTo(map);
			marker.on("dragend", () => {
				const ll = marker.getLatLng();
				reverseLookupPoint(ll.lat, ll.lng);
			});
			markerRef.current = marker;
			map.setView(pos, Math.max(map.getZoom(), 14), { animate: true });
		} else {
			const curr = markerRef.current.getLatLng();
			if (Math.abs(curr.lat - pos[0]) > 1e-6 || Math.abs(curr.lng - pos[1]) > 1e-6) {
				markerRef.current.setLatLng(pos);
				map.panTo(pos, { animate: true });
			}
		}
	}, [lat, lng]);
	(0, import_react.useEffect)(() => {
		const map = mapRef.current;
		if (!map) return;
		if (lat !== null && lng !== null) return;
		if (Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) map.setView([fallbackLat, fallbackLng], 12, { animate: true });
	}, [
		fallbackLat,
		fallbackLng,
		lat,
		lng
	]);
	const handleAddressInput = (nextVal) => {
		onChange({
			address: nextVal,
			lat,
			lng
		});
		if (skipSearchForValueRef.current === nextVal) {
			skipSearchForValueRef.current = null;
			return;
		}
		if (searchTimeoutRef.current) window.clearTimeout(searchTimeoutRef.current);
		const trimmed = nextVal.trim();
		if (trimmed.length < 3) {
			setSuggestions([]);
			setSearching(false);
			return;
		}
		setDropdownOpen(true);
		setSearching(true);
		searchTimeoutRef.current = window.setTimeout(async () => {
			try {
				const queryWithCity = cityName && !trimmed.toLowerCase().includes(cityName.toLowerCase()) ? `${cityName}, ${trimmed}` : trimmed;
				const params = new URLSearchParams({
					q: queryWithCity,
					lang
				});
				if (Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) {
					params.set("lat", String(fallbackLat));
					params.set("lng", String(fallbackLng));
				}
				const res = await apiRequest(`/geo/address-search?${params.toString()}`);
				setSuggestions(res.items || []);
			} catch {
				setSuggestions([]);
			} finally {
				setSearching(false);
			}
		}, 320);
	};
	const handleSelectSuggestion = (item) => {
		skipSearchForValueRef.current = item.address;
		setDropdownOpen(false);
		setSuggestions([]);
		onChange({
			address: item.address,
			lat: item.lat,
			lng: item.lng
		});
		if (mapRef.current) mapRef.current.setView([item.lat, item.lng], 15, { animate: true });
	};
	const handleClearVenue = () => {
		setSuggestions([]);
		setDropdownOpen(false);
		onChange({
			address: "",
			lat: null,
			lng: null
		});
		if (mapRef.current && Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) mapRef.current.setView([fallbackLat, fallbackLng], 12, { animate: true });
	};
	const handleCenterCity = () => {
		if (mapRef.current && Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) mapRef.current.setView([fallbackLat, fallbackLng], 12, { animate: true });
	};
	const hasPinnedCoords = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: wrapperRef,
		className: "space-y-2.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-semibold text-foreground/85",
					children: t.organizer.venueSectionLabel
				}), hasPinnedCoords && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-brand tabular-nums",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3 w-3" }),
						Number(lat).toFixed(5),
						", ",
						Number(lng).toFixed(5)
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						type: "text",
						value: address,
						onChange: (e) => handleAddressInput(e.target.value),
						onFocus: () => {
							if (suggestions.length > 0) setDropdownOpen(true);
						},
						placeholder: t.organizer.venueAddressPlaceholder,
						className: "pl-10 pr-16"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1",
						children: [(reversing || searching) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin text-brand" }), (address || hasPinnedCoords) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handleClearVenue,
							"aria-label": t.organizer.venueClearBtn,
							title: t.organizer.venueClearBtn,
							className: "rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
						})]
					}),
					dropdownOpen && (searching || suggestions.length > 0 || address.trim().length >= 3) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute left-0 right-0 z-[1100] mt-1.5 max-h-60 overflow-y-auto rounded-[18px] border border-white/70 dark:border-white/20 bg-white/95 dark:bg-[#191a1e]/95 p-1.5 shadow-xl backdrop-blur-2xl",
						children: searching ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3.5 w-3.5 animate-spin text-brand" }), t.organizer.venueSearchingAddress]
						}) : suggestions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-3 py-2 text-xs text-muted-foreground",
							children: t.organizer.venueNoResults
						}) : suggestions.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleSelectSuggestion(item),
							className: "flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-primary/12 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-semibold text-foreground truncate",
									children: item.address
								}), item.subtitle && item.subtitle !== item.address && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-0.5 text-[11px] text-muted-foreground truncate",
									children: item.subtitle
								})]
							})]
						}, `${item.lat},${item.lng}-${idx}`))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[20px] border border-slate-900/12 dark:border-white/20 bg-white/40 dark:bg-white/8 p-2.5 space-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center rounded-full border border-slate-900/12 dark:border-white/20 bg-white/60 dark:bg-white/10 p-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setLayerMode("scheme"),
								className: `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${layerMode === "scheme" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map$1, { className: "h-3 w-3" }), t.catalog.mapScheme]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setLayerMode("hybrid"),
								className: `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${layerMode === "hybrid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "h-3 w-3" }), t.catalog.mapHybrid]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleCenterCity,
								className: "inline-flex items-center gap-1 rounded-full border border-slate-900/12 dark:border-white/20 bg-white/60 dark:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-foreground hover:border-brand transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "h-3 w-3 text-brand" }), t.organizer.venueCenterCityBtn]
							}), hasPinnedCoords && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleClearVenue,
								className: "inline-flex items-center gap-1 rounded-full border border-slate-900/12 dark:border-white/20 bg-white/60 dark:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3 w-3" }), t.organizer.venueClearBtn]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `yandex-map-host relative h-[240px] sm:h-[270px] w-full overflow-hidden rounded-[16px] border border-white/50 dark:border-white/20 ${isDark && layerMode === "scheme" ? "yandex-dark-tiles" : ""}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: mapHostRef,
							className: "h-full w-full"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reversing ? t.organizer.venueLoadingAddress : t.organizer.venueHint }), hasPinnedCoords && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-brand",
							children: t.organizer.venuePinnedTag
						})]
					})
				]
			})
		]
	});
};
// src/components/OrganizerStudioView.tsx
var EVENT_FORMATS = [
	"car_audio",
	"tuning_expo",
	"city_quest",
	"quiz",
	"sport"
];
var labelCls = "block text-xs font-semibold text-foreground/85 mb-1";
var OrganizerStudioView = ({ user, initialEventId, initialCreateMode, onConsumeCreateMode, onOpenAuth, onOpenJudging, onOpenStandings }) => {
	const { lang, t, formatDate, getFormatLabel, getMetricLabel, getAppStatusLabel, getRoleLabel, getCountryName, getCityName } = useLanguage();
	const [events, setEvents] = (0, import_react.useState)([]);
	const [selectedEventId, setSelectedEventId] = (0, import_react.useState)(initialEventId || null);
	const [activeSubTab, setActiveSubTab] = (0, import_react.useState)("settings");
	const [creatingNew, setCreatingNew] = (0, import_react.useState)(Boolean(initialCreateMode));
	(0, import_react.useEffect)(() => {
		if (initialCreateMode) {
			setCreatingNew(true);
			onConsumeCreateMode?.();
		}
	}, [initialCreateMode, onConsumeCreateMode]);
	const [countries, setCountries] = (0, import_react.useState)([]);
	const [cities, setCities] = (0, import_react.useState)([]);
	const [eventDetail, setEventDetail] = (0, import_react.useState)(null);
	const [eventAccess, setEventAccess] = (0, import_react.useState)(null);
	const [fields, setFields] = (0, import_react.useState)([]);
	const [stages, setStages] = (0, import_react.useState)([]);
	const [applications, setApplications] = (0, import_react.useState)([]);
	const [staff, setStaff] = (0, import_react.useState)([]);
	const [newTitle, setNewTitle] = (0, import_react.useState)("");
	const [newDesc, setNewDesc] = (0, import_react.useState)("");
	const [newFormat, setNewFormat] = (0, import_react.useState)("sport");
	const [newCountryId, setNewCountryId] = (0, import_react.useState)(1);
	const [newCityId, setNewCityId] = (0, import_react.useState)(1);
	const [newStart, setNewStart] = (0, import_react.useState)("2027-08-15");
	const [newEnd, setNewEnd] = (0, import_react.useState)("2027-08-16");
	const [newRegStart, setNewRegStart] = (0, import_react.useState)(() => getLocalDateIso());
	const [newDeadline, setNewDeadline] = (0, import_react.useState)("2027-08-10");
	const [newTeamLimit, setNewTeamLimit] = (0, import_react.useState)(4);
	const [newAutoAccept, setNewAutoAccept] = (0, import_react.useState)(false);
	const [newAllowStaff, setNewAllowStaff] = (0, import_react.useState)(false);
	const [newInviteOnly, setNewInviteOnly] = (0, import_react.useState)(false);
	const [newVenueAddress, setNewVenueAddress] = (0, import_react.useState)("");
	const [newVenueLat, setNewVenueLat] = (0, import_react.useState)(null);
	const [newVenueLng, setNewVenueLng] = (0, import_react.useState)(null);
	const [newImageUrl, setNewImageUrl] = (0, import_react.useState)("");
	const [newMobileImageUrl, setNewMobileImageUrl] = (0, import_react.useState)("");
	const [stTitle, setStTitle] = (0, import_react.useState)("");
	const [stMetric, setStMetric] = (0, import_react.useState)("points");
	const [stJudges, setStJudges] = (0, import_react.useState)(1);
	const [stStatus, setStStatus] = (0, import_react.useState)("active");
	const [stDesc, setStDesc] = (0, import_react.useState)("");
	const [stStartDate, setStStartDate] = (0, import_react.useState)("");
	const [stEndDate, setStEndDate] = (0, import_react.useState)("");
	const [stStartTime, setStStartTime] = (0, import_react.useState)("");
	const [stEndTime, setStEndTime] = (0, import_react.useState)("");
	const [stRegStartDate, setStRegStartDate] = (0, import_react.useState)("");
	const [stDeadline, setStDeadline] = (0, import_react.useState)("");
	const [stCustomVenue, setStCustomVenue] = (0, import_react.useState)(false);
	const [stVenueAddress, setStVenueAddress] = (0, import_react.useState)("");
	const [stVenueLat, setStVenueLat] = (0, import_react.useState)(null);
	const [stVenueLng, setStVenueLng] = (0, import_react.useState)(null);
	const [editingStage, setEditingStage] = (0, import_react.useState)(null);
	const [editStTitle, setEditStTitle] = (0, import_react.useState)("");
	const [editStOrder, setEditStOrder] = (0, import_react.useState)(1);
	const [editStStatus, setEditStStatus] = (0, import_react.useState)("active");
	const [editStMetric, setEditStMetric] = (0, import_react.useState)("points");
	const [editStJudges, setEditStJudges] = (0, import_react.useState)(1);
	const [editStDesc, setEditStDesc] = (0, import_react.useState)("");
	const [editStStartDate, setEditStStartDate] = (0, import_react.useState)("");
	const [editStEndDate, setEditStEndDate] = (0, import_react.useState)("");
	const [editStStartTime, setEditStStartTime] = (0, import_react.useState)("");
	const [editStEndTime, setEditStEndTime] = (0, import_react.useState)("");
	const [editStRegStartDate, setEditStRegStartDate] = (0, import_react.useState)("");
	const [editStDeadline, setEditStDeadline] = (0, import_react.useState)("");
	const [editStVenueAddress, setEditStVenueAddress] = (0, import_react.useState)("");
	const [editStVenueLat, setEditStVenueLat] = (0, import_react.useState)(null);
	const [editStVenueLng, setEditStVenueLng] = (0, import_react.useState)(null);
	const [savingStageEdit, setSavingStageEdit] = (0, import_react.useState)(false);
	const [deletingStageId, setDeletingStageId] = (0, import_react.useState)(null);
	const [cancellingStageId, setCancellingStageId] = (0, import_react.useState)(null);
	const [cancelStageTarget, setCancelStageTarget] = (0, import_react.useState)(null);
	const [cancelStageReason, setCancelStageReason] = (0, import_react.useState)("");
	const [deleteStageTarget, setDeleteStageTarget] = (0, import_react.useState)(null);
	const [cancelEventOpen, setCancelEventOpen] = (0, import_react.useState)(false);
	const [cancelEventReason, setCancelEventReason] = (0, import_react.useState)("");
	const [deleteEventOpen, setDeleteEventOpen] = (0, import_react.useState)(false);
	const [lifecycleBusy, setLifecycleBusy] = (0, import_react.useState)(false);
	const [regConfirmTarget, setRegConfirmTarget] = (0, import_react.useState)(null);
	const [regActionBusy, setRegActionBusy] = (0, import_react.useState)(false);
	const [appSearch, setAppSearch] = (0, import_react.useState)("");
	const [editingApp, setEditingApp] = (0, import_react.useState)(null);
	const [editAppStatus, setEditAppStatus] = (0, import_react.useState)("submitted");
	const [editAppRejection, setEditAppRejection] = (0, import_react.useState)("");
	const [editAppTeamName, setEditAppTeamName] = (0, import_react.useState)("");
	const [editAppIsCaptain, setEditAppIsCaptain] = (0, import_react.useState)(false);
	const [editAppValues, setEditAppValues] = (0, import_react.useState)({});
	const [savingAppEdit, setSavingAppEdit] = (0, import_react.useState)(false);
	const [staffEmail, setStaffEmail] = (0, import_react.useState)("");
	const [staffRole, setStaffRole] = (0, import_react.useState)("judge");
	const [ruleName, setRuleName] = (0, import_react.useState)("Season rule v2");
	const [ruleMode, setRuleMode] = (0, import_react.useState)("sum");
	const [ruleBestN, setRuleBestN] = (0, import_react.useState)(2);
	const [ruleBonusAll, setRuleBonusAll] = (0, import_react.useState)(5);
	const [ruleFormula, setRuleFormula] = (0, import_react.useState)("s1 + s2 + bonus");
	const [rulePreview, setRulePreview] = (0, import_react.useState)(null);
	const [mailSubject, setMailSubject] = (0, import_react.useState)("");
	const [mailBody, setMailBody] = (0, import_react.useState)("");
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		Promise.all([apiRequest("/dictionaries/countries"), apiRequest("/dictionaries/cities")]).then(([co, ci]) => {
			setCountries(co.items);
			setCities(ci.items);
			if (co.items.length > 0 && !co.items.some((c) => c.id === newCountryId)) setNewCountryId(co.items[0].id);
			if (ci.items.length > 0 && !ci.items.some((c) => c.id === newCityId)) setNewCityId(ci.items[0].id);
		}).catch(() => {});
	}, []);
	const mergeCityIntoState = (city) => {
		setCities((prev) => prev.some((c) => c.id === city.id) ? prev : [...prev, city]);
	};
	const loadManagedEvents = () => {
		if (!user) return;
		apiRequest("/events?mine=1&manage=1").then((res) => {
			setEvents(res.items);
			if (initialEventId && res.items.some((e) => e.id === initialEventId)) setSelectedEventId(initialEventId);
			else if (res.items.length > 0 && (!selectedEventId || !res.items.some((e) => e.id === selectedEventId))) setSelectedEventId(res.items[0].id);
		}).catch(() => {});
	};
	(0, import_react.useEffect)(() => {
		loadManagedEvents();
	}, [user?.id, initialEventId]);
	const loadSelectedEvent = (id) => {
		Promise.all([
			apiRequest(`/events/${id}`),
			apiRequest(`/events/${id}/applications`).catch(() => ({ items: [] })),
			apiRequest(`/events/${id}/staff`).catch(() => ({ items: [] }))
		]).then(([evRes, appsRes, staffRes]) => {
			setEventDetail(evRes.event);
			setEventAccess(evRes.myAccess || null);
			setStages(evRes.stages);
			setFields(evRes.fields);
			setApplications(appsRes.items);
			setStaff(staffRes.items);
		}).catch(() => {});
	};
	(0, import_react.useEffect)(() => {
		if (selectedEventId && !creatingNew) loadSelectedEvent(selectedEventId);
	}, [selectedEventId, creatingNew]);
	const allowedStageMetrics = (0, import_react.useMemo)(() => getAllowedMetricsForFormat(eventDetail?.format), [eventDetail?.format]);
	(0, import_react.useEffect)(() => {
		if (!eventDetail) return;
		setStMetric((prev) => allowedStageMetrics.includes(prev) ? prev : getDefaultMetricForFormat(eventDetail.format));
	}, [eventDetail, allowedStageMetrics]);
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "mx-auto max-w-lg p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-bold text-foreground",
				children: t.organizer.title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: t.organizer.guestDesc
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				size: "lg",
				onClick: onOpenAuth,
				className: "mt-5",
				children: t.organizer.loginBtn
			})
		]
	});
	const handleCreateEvent = async (e) => {
		e.preventDefault();
		setError(null);
		setFeedback(null);
		if (!newCityId) {
			setError(t.organizer.errSelectCity);
			return;
		}
		try {
			const res = await apiRequest("/events", {
				method: "POST",
				body: JSON.stringify({
					title: newTitle,
					description: newDesc,
					format: newFormat,
					countryId: newCountryId,
					cityId: newCityId,
					startDate: newStart,
					endDate: newEnd,
					registrationStartDate: newRegStart || null,
					applicationDeadline: newDeadline,
					teamLimit: newTeamLimit,
					autoAccept: newAutoAccept,
					allowStaffParticipation: newAllowStaff,
					inviteOnly: newInviteOnly,
					venueAddress: newVenueAddress || null,
					venueLat: newVenueLat,
					venueLng: newVenueLng,
					imageUrl: newImageUrl.trim() || null,
					imageMobileUrl: newMobileImageUrl.trim() || null
				})
			});
			setCreatingNew(false);
			setNewTitle("");
			setNewDesc("");
			setNewRegStart(getLocalDateIso());
			setNewVenueAddress("");
			setNewVenueLat(null);
			setNewVenueLng(null);
			setNewImageUrl("");
			setNewMobileImageUrl("");
			setFeedback(t.organizer.msgCreated);
			loadManagedEvents();
			setSelectedEventId(res.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errCreate);
		}
	};
	const handleUpdateSettings = async (e) => {
		e.preventDefault();
		if (!eventDetail) return;
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/events/${eventDetail.id}`, {
				method: "PATCH",
				body: JSON.stringify({
					title: eventDetail.title,
					description: eventDetail.description,
					countryId: eventDetail.country_id,
					cityId: eventDetail.city_id,
					startDate: eventDetail.start_date,
					endDate: eventDetail.end_date,
					teamLimit: eventDetail.team_limit,
					autoAccept: Boolean(eventDetail.auto_accept),
					allowStaffParticipation: Boolean(eventDetail.allow_staff_participation),
					inviteOnly: Boolean(eventDetail.invite_only),
					registrationStartDate: eventDetail.registration_start_date?.trim() || null,
					applicationDeadline: eventDetail.application_deadline,
					venueAddress: eventDetail.venue_address ?? null,
					venueLat: eventDetail.venue_lat ?? null,
					venueLng: eventDetail.venue_lng ?? null,
					imageUrl: eventDetail.image_url?.trim() || null,
					imageMobileUrl: eventDetail.image_mobile_url?.trim() || null
				})
			});
			setFeedback(t.organizer.msgSettingsSaved);
			loadManagedEvents();
			loadSelectedEvent(eventDetail.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		}
	};
	const handleAddStage = async (e) => {
		e.preventDefault();
		if (!eventDetail) return;
		setError(null);
		setFeedback(null);
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/stages`, {
				method: "POST",
				body: JSON.stringify({
					title: stTitle,
					description: stDesc.trim() || null,
					metricType: stMetric,
					judgesCount: stJudges,
					status: stStatus,
					startDate: stStartDate || null,
					endDate: stEndDate || null,
					startTime: stStartTime || null,
					endTime: stEndTime || null,
					registrationStartDate: stRegStartDate || null,
					applicationDeadline: stDeadline || null,
					venueAddress: stCustomVenue ? stVenueAddress.trim() || null : null,
					venueLat: stCustomVenue ? stVenueLat : null,
					venueLng: stCustomVenue ? stVenueLng : null
				})
			});
			if (Array.isArray(res.items)) setStages(res.items);
			else loadSelectedEvent(eventDetail.id);
			setStTitle("");
			setStDesc("");
			setStStartDate("");
			setStEndDate("");
			setStStartTime("");
			setStEndTime("");
			setStRegStartDate("");
			setStDeadline("");
			setStCustomVenue(false);
			setStVenueAddress("");
			setStVenueLat(null);
			setStVenueLng(null);
			setFeedback(t.organizer.msgStageAdded);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errStage);
		}
	};
	const openEditStage = (st) => {
		setEditingStage(st);
		setEditStTitle(st.title || "");
		setEditStOrder(Number(st.stage_order || 1));
		setEditStStatus(st.status || "active");
		setEditStMetric(allowedStageMetrics.includes(st.metric_type) ? st.metric_type : getDefaultMetricForFormat(eventDetail?.format));
		setEditStJudges(Number(st.judges_count || 1));
		setEditStDesc(st.description || "");
		setEditStStartDate(st.start_date || "");
		setEditStEndDate(st.end_date || "");
		setEditStStartTime(st.start_time || "");
		setEditStEndTime(st.end_time || "");
		setEditStRegStartDate(st.registration_start_date || "");
		setEditStDeadline(st.application_deadline || "");
		setEditStVenueAddress(st.venue_address || "");
		setEditStVenueLat(st.venue_lat !== void 0 && st.venue_lat !== null ? Number(st.venue_lat) : null);
		setEditStVenueLng(st.venue_lng !== void 0 && st.venue_lng !== null ? Number(st.venue_lng) : null);
		setError(null);
	};
	const handleSaveStageEdit = async (e) => {
		e.preventDefault();
		if (!eventDetail || !editingStage) return;
		setSavingStageEdit(true);
		setError(null);
		setFeedback(null);
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/stages/${editingStage.id}`, {
				method: "PATCH",
				body: JSON.stringify({
					title: editStTitle,
					stageOrder: editStOrder,
					status: editStStatus,
					metricType: editStMetric,
					judgesCount: editStJudges,
					description: editStDesc.trim() || null,
					startDate: editStStartDate || null,
					endDate: editStEndDate || null,
					startTime: editStStartTime || null,
					endTime: editStEndTime || null,
					registrationStartDate: editStRegStartDate || null,
					applicationDeadline: editStDeadline || null,
					venueAddress: editStVenueAddress.trim() || null,
					venueLat: editStVenueLat,
					venueLng: editStVenueLng
				})
			});
			if (Array.isArray(res.items)) setStages(res.items);
			else loadSelectedEvent(eventDetail.id);
			setEditingStage(null);
			setFeedback(t.organizer.msgStageUpdated);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errStageUpdate);
		} finally {
			setSavingStageEdit(false);
		}
	};
	const handleDeleteStage = async (stageId) => {
		if (!eventDetail || deletingStageId === stageId) return;
		setDeletingStageId(stageId);
		setError(null);
		setFeedback(null);
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/stages/${stageId}`, { method: "DELETE" });
			if (Array.isArray(res.items)) setStages(res.items);
			else loadSelectedEvent(eventDetail.id);
			setDeleteStageTarget(null);
			setFeedback(t.organizer.msgStageDeleted);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errStageDelete);
		} finally {
			setDeletingStageId(null);
		}
	};
	const handleCancelStage = async (e) => {
		e.preventDefault();
		if (!eventDetail || !cancelStageTarget || cancellingStageId === cancelStageTarget.id) return;
		setCancellingStageId(cancelStageTarget.id);
		setError(null);
		setFeedback(null);
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/stages/${cancelStageTarget.id}/cancel`, {
				method: "POST",
				body: JSON.stringify({ reason: cancelStageReason.trim() || null })
			});
			if (Array.isArray(res.items)) setStages(res.items);
			else loadSelectedEvent(eventDetail.id);
			setCancelStageTarget(null);
			setCancelStageReason("");
			setFeedback(t.organizer.msgStageCancelled);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errStageUpdate);
		} finally {
			setCancellingStageId(null);
		}
	};
	const handleCancelEvent = async (e) => {
		e.preventDefault();
		if (!eventDetail || lifecycleBusy) return;
		setLifecycleBusy(true);
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/events/${eventDetail.id}/cancel`, {
				method: "POST",
				body: JSON.stringify({ reason: cancelEventReason.trim() || null })
			});
			setCancelEventOpen(false);
			setCancelEventReason("");
			setFeedback(t.organizer.msgEventCancelled);
			loadManagedEvents();
			loadSelectedEvent(eventDetail.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setLifecycleBusy(false);
		}
	};
	const handleRestoreEvent = async () => {
		if (!eventDetail || lifecycleBusy) return;
		setLifecycleBusy(true);
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/events/${eventDetail.id}/publish`, { method: "POST" });
			setFeedback(t.organizer.msgEventRestored);
			loadManagedEvents();
			loadSelectedEvent(eventDetail.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setLifecycleBusy(false);
		}
	};
	const handleDeleteEvent = async () => {
		if (!eventDetail || lifecycleBusy) return;
		setLifecycleBusy(true);
		setError(null);
		setFeedback(null);
		const deletedId = eventDetail.id;
		try {
			await apiRequest(`/events/${deletedId}`, { method: "DELETE" });
			setDeleteEventOpen(false);
			setEventDetail(null);
			setEventAccess(null);
			setStages([]);
			setFields([]);
			setApplications([]);
			setStaff([]);
			setEvents((prev) => {
				const next = prev.filter((ev) => ev.id !== deletedId);
				setSelectedEventId(next[0]?.id ?? null);
				return next;
			});
			setFeedback(t.organizer.msgEventDeleted);
			loadManagedEvents();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setLifecycleBusy(false);
		}
	};
	const handleConfirmRegistrationOverride = async () => {
		if (!eventDetail || !regConfirmTarget || regActionBusy) return;
		setRegActionBusy(true);
		setError(null);
		setFeedback(null);
		try {
			if (regConfirmTarget.kind === "event") {
				const res = await apiRequest(`/events/${eventDetail.id}/registration`, {
					method: "POST",
					body: JSON.stringify({ action: regConfirmTarget.action })
				});
				if (res.event) setEventDetail((prev) => prev ? {
					...prev,
					...res.event
				} : res.event);
				loadManagedEvents();
				loadSelectedEvent(eventDetail.id);
			} else if (regConfirmTarget.stageId) {
				const res = await apiRequest(`/events/${eventDetail.id}/stages/${regConfirmTarget.stageId}/registration`, {
					method: "POST",
					body: JSON.stringify({ action: regConfirmTarget.action })
				});
				if (Array.isArray(res.items)) setStages(res.items);
				else loadSelectedEvent(eventDetail.id);
			}
			setFeedback(regConfirmTarget.action === "open" ? t.organizer.msgRegOpened : regConfirmTarget.action === "close" ? t.organizer.msgRegClosed : t.organizer.msgRegAuto);
			setRegConfirmTarget(null);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errSave);
		} finally {
			setRegActionBusy(false);
		}
	};
	const filteredApplications = (0, import_react.useMemo)(() => {
		const q = appSearch.trim().toLowerCase();
		if (!q) return applications;
		return applications.filter((a) => {
			return [
				String(a.id),
				a.participant_name || "",
				a.participant_email || "",
				a.team_name || "",
				getAppStatusLabel(a.status),
				...(a.values || []).map((v) => `${v.label} ${v.value}`)
			].join(" ").toLowerCase().includes(q);
		});
	}, [
		applications,
		appSearch,
		getAppStatusLabel
	]);
	const openEditApplication = (app) => {
		const initVals = {};
		for (const f of fields) initVals[String(f.id)] = "";
		for (const v of app.values || []) initVals[String(v.fieldId)] = v.value ?? "";
		setEditingApp(app);
		setEditAppStatus(app.status);
		setEditAppRejection(app.rejection_reason || "");
		setEditAppTeamName(app.team_name || "");
		setEditAppIsCaptain(Boolean(app.is_captain));
		setEditAppValues(initVals);
		setError(null);
	};
	const handleSaveApplicationEdit = async (e) => {
		e.preventDefault();
		if (!eventDetail || !editingApp) return;
		setSavingAppEdit(true);
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/applications/${editingApp.id}`, {
				method: "PATCH",
				idempotencyKey: createIdempotencyKey("app-edit"),
				body: JSON.stringify({
					status: editAppStatus,
					rejectionReason: editAppStatus === "rejected" ? editAppRejection : null,
					teamName: editAppTeamName.trim() || null,
					isCaptain: editAppIsCaptain,
					values: editAppValues
				})
			});
			setEditingApp(null);
			setFeedback(t.organizer.msgAppSaved);
			loadSelectedEvent(eventDetail.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errAppSave);
		} finally {
			setSavingAppEdit(false);
		}
	};
	const buildApplicationsExport = () => {
		const yesWord = lang === "en" ? "Yes" : "Да";
		const noWord = lang === "en" ? "No" : "Нет";
		return {
			headers: [
				"ID",
				t.standings.colParticipant,
				"Email",
				t.detail.stageRegisteredLabel,
				t.organizer.editAppStatusLabel,
				t.organizer.teamPrefix,
				t.detail.captainLabel,
				lang === "en" ? "Submitted At" : "Дата подачи",
				t.organizer.editAppRejectionLabel,
				...fields.map((f) => f.label)
			],
			rows: filteredApplications.map((app) => {
				const valueByFieldId = /* @__PURE__ */ new Map();
				for (const v of app.values || []) valueByFieldId.set(v.fieldId, v.value);
				return [
					app.id,
					app.participant_name || "",
					app.participant_email || "",
					app.stage_title || "",
					getAppStatusLabel(app.status),
					app.team_name || "",
					app.is_captain ? yesWord : noWord,
					app.submitted_at || app.created_at || "",
					app.rejection_reason || "",
					...fields.map((f) => valueByFieldId.get(f.id) ?? "")
				];
			})
		};
	};
	const handleExportApplications = async (kind) => {
		if (!eventDetail) return;
		const { headers, rows } = buildApplicationsExport();
		const baseName = `applications_${eventDetail.title || `event_${eventDetail.id}`}`;
		if (kind === "xlsx") exportToExcel(baseName, t.organizer.tabApps, headers, rows);
		else if (kind === "csv") exportToCsv(baseName, headers, rows);
		else await exportToPdf(baseName, `${eventDetail.title} — ${t.organizer.appsTitle}`, `${getCityName(eventDetail)} · ${applications.length}`, headers, rows);
	};
	const handleReviewApp = async (appId, status) => {
		if (!eventDetail) return;
		setError(null);
		try {
			await apiRequest(`/applications/${appId}/review`, {
				method: "POST",
				body: JSON.stringify({
					status,
					rejectionReason: status === "rejected" ? lang === "en" ? "Rejected by organizer" : "Отклонено организатором" : void 0
				})
			});
			setFeedback(status === "accepted" ? t.organizer.msgAppAccepted : t.organizer.msgAppRejected);
			loadSelectedEvent(eventDetail.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errReview);
		}
	};
	const handleAddStaff = async (e) => {
		e.preventDefault();
		if (!eventDetail) return;
		setError(null);
		try {
			await apiRequest(`/events/${eventDetail.id}/staff`, {
				method: "POST",
				body: JSON.stringify({
					email: staffEmail,
					roleCode: staffRole
				})
			});
			setStaffEmail("");
			setFeedback(t.organizer.msgStaffGranted);
			loadSelectedEvent(eventDetail.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errStaff);
		}
	};
	const handleRemoveStaff = async (roleId) => {
		if (!eventDetail) return;
		await apiRequest(`/events/${eventDetail.id}/staff/${roleId}`, { method: "DELETE" });
		loadSelectedEvent(eventDetail.id);
	};
	const handleSeasonRule = async (previewOnly) => {
		if (!eventDetail) return;
		setError(null);
		setFeedback(null);
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/season-rules`, {
				method: "POST",
				idempotencyKey: previewOnly ? void 0 : createIdempotencyKey("rule"),
				body: JSON.stringify({
					name: ruleName,
					previewOnly,
					ruleDefinition: {
						mode: ruleMode,
						bestN: ruleBestN,
						allStagesBonus: ruleBonusAll,
						formula: ruleMode === "formula" ? ruleFormula : void 0
					}
				})
			});
			setRulePreview(res.standings);
			if (!previewOnly) setFeedback(`${t.organizer.msgSeasonSaved}${res.version}`);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errRule);
		}
	};
	const handlePublishSeason = async () => {
		if (!eventDetail) return;
		setError(null);
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/standings/publish`, {
				method: "POST",
				idempotencyKey: createIdempotencyKey("pub-season")
			});
			setFeedback(t.organizer.msgSeasonPublished.replace("{v}", String(res.ruleVersion)));
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errPublish);
		}
	};
	const handleBroadcast = async (e) => {
		e.preventDefault();
		if (!eventDetail) return;
		setError(null);
		try {
			const res = await apiRequest(`/events/${eventDetail.id}/broadcast`, {
				method: "POST",
				body: JSON.stringify({
					subject: mailSubject,
					body: mailBody
				})
			});
			setMailSubject("");
			setMailBody("");
			setFeedback(t.organizer.msgBroadcastSent.replace("{n}", String(res.sentCount)));
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.organizer.errBroadcast);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl font-extrabold tracking-tight text-foreground",
					children: t.organizer.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: t.organizer.subtitle
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					onClick: () => setCreatingNew(!creatingNew),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), creatingNew ? t.organizer.backToEvents : t.organizer.newEventBtn]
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
			creatingNew ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "p-4 sm:p-6 overflow-hidden animate-ios-tab",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreateEvent,
					className: "space-y-5 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-bold text-foreground",
							children: t.organizer.newEventTitle
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "md:col-span-2 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.eventTitleLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										required: true,
										value: newTitle,
										onChange: (e) => setNewTitle(e.target.value),
										placeholder: t.organizer.eventTitlePlaceholder
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "md:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.descLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
										rows: 3,
										value: newDesc,
										onChange: (e) => setNewDesc(e.target.value)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: labelCls,
									children: t.organizer.formatLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
									value: newFormat,
									onChange: (e) => setNewFormat(e.target.value),
									children: EVENT_FORMATS.map((fmt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: fmt,
										children: getFormatLabel(fmt)
									}, fmt))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: labelCls,
									children: [
										t.organizer.teamLimitLabel,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-normal text-muted-foreground",
											children: [
												"(",
												t.organizer.teamLimitHint,
												")"
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "number",
									min: 0,
									value: newTeamLimit,
									onChange: (e) => setNewTeamLimit(e.target.value === "" ? 0 : Math.max(0, Math.floor(Number(e.target.value)))),
									className: "font-mono"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: labelCls,
									children: t.organizer.countryLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
									value: newCountryId,
									onChange: (e) => {
										const cid = Number(e.target.value);
										setNewCountryId(cid);
										const firstCity = cities.find((c) => c.country_id === cid);
										setNewCityId(firstCity ? firstCity.id : 0);
									},
									children: countries.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: c.id,
										children: [
											getCountryName(c),
											" (",
											c.iso,
											")"
										]
									}, c.id))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: labelCls,
									children: t.organizer.cityLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CityAutocomplete, {
									mode: "picker",
									countryId: newCountryId,
									selectedCityId: newCityId,
									cities,
									onSelectCity: (city) => {
										mergeCityIntoState(city);
										setNewCountryId(city.country_id);
										setNewCityId(city.id);
									}
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.startDateLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "date",
										value: newStart,
										onChange: (e) => setNewStart(e.target.value),
										className: "font-mono"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.endDateLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "date",
										value: newEnd,
										onChange: (e) => setNewEnd(e.target.value),
										className: "font-mono"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.regStartDateLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "date",
										value: newRegStart,
										onChange: (e) => setNewRegStart(e.target.value),
										className: "font-mono"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.deadlineLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "date",
										value: newDeadline,
										onChange: (e) => setNewDeadline(e.target.value),
										className: "font-mono"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventCoverPicker, {
							format: newFormat,
							imageUrl: newImageUrl,
							mobileImageUrl: newMobileImageUrl,
							onChangeDesktop: setNewImageUrl,
							onChangeMobile: setNewMobileImageUrl
						}),
						(() => {
							const selectedNewCity = cities.find((c) => c.id === newCityId);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VenuePicker, {
								address: newVenueAddress,
								lat: newVenueLat,
								lng: newVenueLng,
								fallbackLat: selectedNewCity?.lat ?? 55.7558,
								fallbackLng: selectedNewCity?.lng ?? 37.6173,
								cityName: selectedNewCity ? lang === "en" && selectedNewCity.name_en ? selectedNewCity.name_en : selectedNewCity.name_ru : void 0,
								onChange: (next) => {
									setNewVenueAddress(next.address);
									setNewVenueLat(next.lat);
									setNewVenueLng(next.lng);
								}
							});
						})(),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-6 pt-2 text-xs font-medium text-foreground/85",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: newAutoAccept,
										onChange: (e) => setNewAutoAccept(e.target.checked),
										className: "accent-primary"
									}), t.organizer.autoAcceptCheck]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: newAllowStaff,
										onChange: (e) => setNewAllowStaff(e.target.checked),
										className: "accent-primary"
									}), t.organizer.allowStaffCheck]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: newInviteOnly,
										onChange: (e) => setNewInviteOnly(e.target.checked),
										className: "accent-primary"
									}), t.organizer.inviteOnlyCheck]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							size: "lg",
							children: t.organizer.createAndPublishBtn
						})
					]
				})
			}, "create-new-event") : events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "p-10 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-base font-semibold text-foreground",
						children: t.organizer.noEventsTitle
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted-foreground",
						children: t.organizer.noEventsDesc
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						className: "mt-4",
						onClick: () => setCreatingNew(true),
						children: t.organizer.createFirstBtn
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-muted-foreground mb-1.5",
							children: t.organizer.managedEventLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							value: selectedEventId || "",
							onChange: (e) => setSelectedEventId(Number(e.target.value)),
							className: "h-[42px] font-semibold",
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
					}), eventDetail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "outline",
							onClick: () => onOpenJudging(eventDetail.id),
							className: "h-[42px]",
							children: t.organizer.judgingBtn
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "outline",
							onClick: () => onOpenStandings(eventDetail.id),
							className: "h-[42px]",
							children: t.organizer.standingsBtn
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsList, {
					className: "w-full justify-start",
					children: [
						{
							id: "settings",
							label: t.organizer.tabSettings
						},
						{
							id: "fields",
							label: `${t.organizer.tabFields} (${fields.length})`
						},
						{
							id: "stages",
							label: `${t.organizer.tabStages} (${stages.length})`
						},
						{
							id: "applications",
							label: `${t.organizer.tabApps} (${applications.length})`
						},
						{
							id: "staff",
							label: `${t.organizer.tabStaff} (${staff.length})`
						},
						{
							id: "season",
							label: t.organizer.tabSeason
						},
						{
							id: "broadcast",
							label: t.organizer.tabBroadcast
						}
					].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsTrigger, {
						active: activeSubTab === tab.id,
						onClick: () => setActiveSubTab(tab.id),
						children: tab.label
					}, tab.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "animate-ios-tab",
					children: [
						eventDetail && activeSubTab === "settings" && (() => {
							const canManageLifecycle = Boolean(eventAccess?.canManageLifecycle);
							const eventStarted = hasEventStarted(eventDetail);
							const eventEnded = hasEventEnded(eventDetail);
							const eventLifecycle = getEventLifecycleState(eventDetail, stages);
							const settingsLocked = !canManageLifecycle || eventStarted;
							const statusLabel = eventDetail.status === "cancelled" ? t.organizer.eventStatusCancelled : eventDetail.status === "hidden" ? t.organizer.eventStatusHidden : eventDetail.status === "draft" ? t.organizer.eventStatusDraft : t.organizer.eventStatusPublished;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
								className: "p-4 sm:p-6 overflow-hidden space-y-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleUpdateSettings,
									className: "space-y-4 min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
												className: "text-base font-bold text-foreground flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "h-4 w-4 text-brand" }), t.organizer.settingsTitle]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
													phase: eventLifecycle.phase,
													kind: "event"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `rounded-md px-2.5 py-1 text-xs font-semibold ${eventDetail.status === "cancelled" ? "bg-red-500/15 text-red-700 dark:text-red-400" : eventDetail.status === "hidden" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"}`,
													children: statusLabel
												})]
											})]
										}),
										eventDetail.status === "cancelled" && eventDetail.cancel_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
											variant: "destructive",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDescription, {
												className: "text-xs",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t.detail.eventCancelReasonLabel }),
													" ",
													eventDetail.cancel_reason
												]
											})
										}),
										!canManageLifecycle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
											variant: "warning",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, {
												className: "text-xs",
												children: t.organizer.lifecyclePermNotice
											})]
										}),
										canManageLifecycle && eventStarted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
											variant: "info",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, {
												className: "text-xs",
												children: t.organizer.eventStartedLockNotice
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
											disabled: settingsLocked,
											className: "space-y-4 min-w-0 disabled:opacity-75",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: labelCls,
																children: t.organizer.nameLabel
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																type: "text",
																value: eventDetail.title,
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	title: e.target.value
																})
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: labelCls,
															children: [
																t.organizer.teamLimitShort,
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-normal text-muted-foreground",
																	children: [
																		"(",
																		t.organizer.teamLimitHint,
																		")"
																	]
																})
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
															type: "number",
															min: 0,
															value: eventDetail.team_limit,
															onChange: (e) => setEventDetail({
																...eventDetail,
																team_limit: e.target.value === "" ? 0 : Math.max(0, Math.floor(Number(e.target.value)))
															}),
															className: "font-mono"
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: labelCls,
															children: t.organizer.countryLabel
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
															value: eventDetail.country_id,
															onChange: (e) => {
																const cid = Number(e.target.value);
																const firstCity = cities.find((c) => c.country_id === cid);
																setEventDetail({
																	...eventDetail,
																	country_id: cid,
																	city_id: firstCity ? firstCity.id : 0
																});
															},
															children: countries.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
																value: c.id,
																children: [
																	getCountryName(c),
																	" (",
																	c.iso,
																	")"
																]
															}, c.id))
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: labelCls,
															children: t.organizer.cityLabel
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CityAutocomplete, {
															mode: "picker",
															countryId: eventDetail.country_id,
															selectedCityId: eventDetail.city_id,
															cities,
															onSelectCity: (city) => {
																mergeCityIntoState(city);
																setEventDetail({
																	...eventDetail,
																	country_id: city.country_id,
																	city_id: city.id,
																	city_name: city.name_ru,
																	city_name_en: city.name_en
																});
															}
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: labelCls,
																children: t.organizer.startDateLabel
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																type: "date",
																value: eventDetail.start_date,
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	start_date: e.target.value
																}),
																className: "font-mono"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: labelCls,
																children: t.organizer.endDateLabel
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																type: "date",
																value: eventDetail.end_date,
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	end_date: e.target.value
																}),
																className: "font-mono"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: labelCls,
																children: t.organizer.regStartDateShort
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																type: "date",
																value: eventDetail.registration_start_date || "",
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	registration_start_date: e.target.value || null
																}),
																className: "font-mono"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: labelCls,
																children: t.organizer.appDeadlineShort
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																type: "date",
																value: eventDetail.application_deadline,
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	application_deadline: e.target.value
																}),
																className: "font-mono"
															})]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventCoverPicker, {
													format: eventDetail.format,
													imageUrl: eventDetail.image_url || "",
													mobileImageUrl: eventDetail.image_mobile_url || "",
													onChangeDesktop: (nextUrl) => setEventDetail({
														...eventDetail,
														image_url: nextUrl
													}),
													onChangeMobile: (nextUrl) => setEventDetail({
														...eventDetail,
														image_mobile_url: nextUrl
													})
												}),
												(() => {
													const selectedCity = cities.find((c) => c.id === eventDetail.city_id);
													return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VenuePicker, {
														address: eventDetail.venue_address || "",
														lat: eventDetail.venue_lat !== void 0 && eventDetail.venue_lat !== null ? Number(eventDetail.venue_lat) : null,
														lng: eventDetail.venue_lng !== void 0 && eventDetail.venue_lng !== null ? Number(eventDetail.venue_lng) : null,
														fallbackLat: selectedCity?.lat ?? eventDetail.lat ?? 55.7558,
														fallbackLng: selectedCity?.lng ?? eventDetail.lng ?? 37.6173,
														cityName: getCityName(eventDetail),
														onChange: (next) => setEventDetail({
															...eventDetail,
															venue_address: next.address,
															venue_lat: next.lat,
															venue_lng: next.lng
														})
													});
												})(),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap gap-6 pt-2 text-xs font-medium text-foreground/85",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "inline-flex items-center gap-2 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: Boolean(eventDetail.auto_accept),
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	auto_accept: e.target.checked ? 1 : 0
																}),
																className: "accent-primary"
															}), t.organizer.autoAcceptCheck]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "inline-flex items-center gap-2 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: Boolean(eventDetail.allow_staff_participation),
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	allow_staff_participation: e.target.checked ? 1 : 0
																}),
																className: "accent-primary"
															}), t.organizer.allowStaffCheck]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "inline-flex items-center gap-2 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: Boolean(eventDetail.invite_only),
																onChange: (e) => setEventDetail({
																	...eventDetail,
																	invite_only: e.target.checked ? 1 : 0
																}),
																className: "accent-primary"
															}), t.organizer.inviteOnlyCheck]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
													type: "submit",
													disabled: settingsLocked,
													children: t.organizer.saveSettingsBtn
												})
											]
										})
									]
								}), canManageLifecycle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-border pt-5 space-y-5",
									children: [eventDetail.status !== "cancelled" && !eventEnded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-sm font-bold text-foreground",
												children: t.organizer.regControlTitle
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2 text-xs",
												children: [eventDetail.registration_override === "open" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "rounded-md bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300",
													children: t.lifecycle.regForcedOpenBadge
												}) : eventDetail.registration_override === "closed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "rounded-md bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-300",
													children: t.lifecycle.regForcedClosedBadge
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "rounded-md bg-muted border border-border px-2 py-0.5 font-medium text-muted-foreground",
													children: t.lifecycle.regAutoScheduleNote
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-muted-foreground tabular-nums",
													children: eventDetail.registration_start_date ? `${t.lifecycle.regOpensPrefix} ${formatDate(eventDetail.registration_start_date)} ${t.lifecycle.regClosesPrefix} ${formatDate(eventDetail.application_deadline)}` : `${t.lifecycle.regOpenUntilPrefix} ${formatDate(eventDetail.application_deadline)}`
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2.5",
											children: [!eventLifecycle.registration.isOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "success",
												disabled: regActionBusy,
												onClick: () => setRegConfirmTarget({
													kind: "event",
													title: eventDetail.title,
													action: "open"
												}),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "h-4 w-4" }), t.organizer.forceOpenRegBtn]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												disabled: regActionBusy,
												onClick: () => setRegConfirmTarget({
													kind: "event",
													title: eventDetail.title,
													action: "close"
												}),
												className: "border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-4 w-4" }), t.organizer.forceCloseRegBtn]
											}), eventDetail.registration_override && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												disabled: regActionBusy,
												onClick: () => setRegConfirmTarget({
													kind: "event",
													title: eventDetail.title,
													action: "auto"
												}),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), t.organizer.resetRegAutoBtn]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-bold text-foreground",
											children: t.organizer.lifecycleSectionTitle
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2.5",
											children: [eventDetail.status === "cancelled" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "success",
												disabled: eventStarted || lifecycleBusy,
												onClick: handleRestoreEvent,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), t.organizer.restoreEventBtn]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												disabled: eventStarted || lifecycleBusy,
												onClick: () => {
													setCancelEventReason("");
													setCancelEventOpen(true);
												},
												className: "border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-4 w-4" }), t.organizer.cancelEventBtn]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "destructive",
												disabled: eventStarted || lifecycleBusy,
												onClick: () => setDeleteEventOpen(true),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-4 w-4" }), t.organizer.deleteEventBtn]
											})]
										})]
									})]
								})]
							});
						})(),
						eventDetail && activeSubTab === "fields" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormBuilderWorkspace, {
							eventDetail,
							fields,
							onReloadEvent: () => loadSelectedEvent(eventDetail.id),
							onFieldsLocalUpdate: setFields,
							onFeedback: (msg) => setFeedback(msg || null),
							onError: (msg) => setError(msg || null)
						}),
						eventDetail && activeSubTab === "stages" && (() => {
							const nearestStage = pickNearestStage(stages, eventDetail);
							const selectedCity = cities.find((c) => c.id === eventDetail.city_id);
							const canManageLifecycle = Boolean(eventAccess?.canManageLifecycle);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
										variant: "info",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, {
											className: "text-xs font-medium",
											children: t.organizer.stageFormatLockedBanner.replace("{format}", getFormatLabel(eventDetail.format))
										})
									}),
									!canManageLifecycle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
										variant: "warning",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, {
											className: "text-xs",
											children: t.organizer.lifecyclePermNotice
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
											className: "lg:col-span-7 p-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "text-base font-bold text-foreground",
												children: t.organizer.stagesTitle
											}), stages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-4 text-sm text-muted-foreground leading-relaxed",
												children: t.organizer.stagesEmpty
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mt-4 divide-y divide-border",
												children: stages.map((st) => {
													const isNearest = nearestStage?.id === st.id;
													const stageStarted = hasStageStarted(st, eventDetail);
													const stageEnded = hasStageEnded(st, eventDetail);
													const stageLifecycle = getStageLifecycleState(st, eventDetail);
													const canMutateStage = canManageLifecycle && !stageStarted;
													const timeWindow = formatStageTimeWindow(st.start_time, st.end_time);
													const dateText = st.start_date ? st.end_date && st.end_date !== st.start_date ? `${formatDate(st.start_date)} – ${formatDate(st.end_date)}` : formatDate(st.start_date) : null;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-col sm:flex-row sm:items-start justify-between gap-3 py-4 text-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0 flex-1 space-y-1.5 break-words",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex flex-wrap items-center gap-2",
																	children: [
																		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "font-mono text-xs text-muted-foreground",
																			children: [String(st.stage_order).padStart(2, "0"), "."]
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: `font-semibold ${st.status === "cancelled" ? "line-through text-muted-foreground" : "text-foreground"}`,
																			children: st.title
																		}),
																		isNearest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "rounded-md bg-[#FF5F00]/15 border border-[#FF5F00]/30 px-2 py-0.5 text-[11px] font-semibold text-brand",
																			children: t.organizer.nearestTag
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifecycleBadge, {
																			phase: stageLifecycle.phase,
																			kind: "stage"
																		}),
																		st.status === "published" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300",
																			children: t.organizer.statusPublished
																		}),
																		st.registration_override === "open" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300",
																			children: t.lifecycle.regForcedOpenBadge
																		}),
																		st.registration_override === "closed" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "rounded-md bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300",
																			children: t.lifecycle.regForcedClosedBadge
																		})
																	]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "text-xs text-muted-foreground",
																	children: [
																		getFormatLabel(eventDetail.format),
																		" · ",
																		getMetricLabel(st.metric_type),
																		" ·",
																		" ",
																		t.organizer.judgesCount,
																		" ",
																		st.judges_count
																	]
																}),
																(dateText || timeWindow || st.venue_address) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/85",
																	children: [
																		dateText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "inline-flex items-center gap-1",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3.5 w-3.5 text-brand shrink-0" }), dateText]
																		}),
																		timeWindow && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "inline-flex items-center gap-1 font-mono",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-3.5 w-3.5 text-brand shrink-0" }), timeWindow]
																		}),
																		st.venue_address && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "inline-flex items-center gap-1",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 text-brand shrink-0" }), st.venue_address]
																		})
																	]
																}),
																(stageLifecycle.registration.effectiveRegStart || stageLifecycle.registration.effectiveDeadline) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "font-mono text-[11px] text-muted-foreground tabular-nums",
																	children: stageLifecycle.registration.effectiveRegStart && stageLifecycle.registration.effectiveDeadline ? `${t.lifecycle.regOpensPrefix} ${formatDate(stageLifecycle.registration.effectiveRegStart)} ${t.lifecycle.regClosesPrefix} ${formatDate(stageLifecycle.registration.effectiveDeadline)}` : stageLifecycle.registration.effectiveRegStart ? `${t.lifecycle.regOpensPrefix} ${formatDate(stageLifecycle.registration.effectiveRegStart)}` : `${t.lifecycle.regOpenUntilPrefix} ${formatDate(stageLifecycle.registration.effectiveDeadline)}`
																}),
																st.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-xs text-muted-foreground leading-relaxed",
																	children: st.description
																}),
																st.status === "cancelled" && st.cancel_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "text-xs text-red-700 dark:text-red-400",
																	children: [
																		t.detail.eventCancelReasonLabel,
																		" ",
																		st.cancel_reason
																	]
																})
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center gap-1.5 shrink-0",
															children: [
																canManageLifecycle && st.status !== "cancelled" && !stageEnded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [!stageLifecycle.registration.isOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
																	type: "button",
																	variant: "outline",
																	size: "sm",
																	disabled: regActionBusy,
																	onClick: () => setRegConfirmTarget({
																		kind: "stage",
																		stageId: st.id,
																		title: st.title,
																		action: "open"
																	}),
																	className: "border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "h-3.5 w-3.5" }), t.organizer.forceOpenStageRegBtn]
																}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
																	type: "button",
																	variant: "outline",
																	size: "sm",
																	disabled: regActionBusy,
																	onClick: () => setRegConfirmTarget({
																		kind: "stage",
																		stageId: st.id,
																		title: st.title,
																		action: "close"
																	}),
																	className: "border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-3.5 w-3.5" }), t.organizer.forceCloseStageRegBtn]
																}), st.registration_override && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
																	type: "button",
																	variant: "ghost",
																	size: "sm",
																	disabled: regActionBusy,
																	onClick: () => setRegConfirmTarget({
																		kind: "stage",
																		stageId: st.id,
																		title: st.title,
																		action: "auto"
																	}),
																	title: t.organizer.resetRegAutoBtn,
																	"aria-label": t.organizer.resetRegAutoBtn,
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" })
																})] }),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
																	type: "button",
																	variant: "outline",
																	size: "sm",
																	disabled: !canMutateStage,
																	onClick: () => openEditStage(st),
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.editStageBtn]
																}),
																st.status !== "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
																	type: "button",
																	variant: "ghost",
																	size: "sm",
																	disabled: !canMutateStage || cancellingStageId === st.id,
																	onClick: () => {
																		setCancelStageReason("");
																		setCancelStageTarget(st);
																	},
																	"aria-label": t.organizer.cancelStageBtnAction,
																	title: t.organizer.cancelStageBtnAction,
																	className: "text-amber-700 dark:text-amber-300 hover:bg-amber-500/10",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-3.5 w-3.5" })
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
																	type: "button",
																	variant: "ghost",
																	size: "sm",
																	disabled: !canMutateStage || deletingStageId === st.id,
																	onClick: () => setDeleteStageTarget(st),
																	"aria-label": t.organizer.deleteStageBtn,
																	title: t.organizer.deleteStageBtn,
																	className: "text-red-600 dark:text-red-400 hover:bg-red-500/10",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
																})
															]
														})]
													}, st.id);
												})
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
											className: "lg:col-span-5 p-6",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
												onSubmit: handleAddStage,
												className: "space-y-3.5",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
													disabled: !canManageLifecycle,
													className: "space-y-3.5 disabled:opacity-70",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "text-sm font-bold text-foreground",
															children: t.organizer.addStageTitle
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: labelCls,
															children: t.organizer.stageTitleLabel
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
															type: "text",
															required: true,
															value: stTitle,
															onChange: (e) => setStTitle(e.target.value),
															placeholder: t.organizer.stageTitlePlaceholder
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: labelCls,
																children: t.organizer.metricTypeLabel
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
																value: stMetric,
																onChange: (e) => setStMetric(e.target.value),
																children: allowedStageMetrics.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: k,
																	children: getMetricLabel(k)
																}, k))
															})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: labelCls,
																children: t.organizer.judgesCountLabel
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																type: "number",
																min: 1,
																max: 10,
																value: stJudges,
																onChange: (e) => setStJudges(Number(e.target.value)),
																className: "font-mono"
															})] })]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																		className: labelCls,
																		children: t.organizer.stageStartDateLabel
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																		type: "date",
																		value: stStartDate,
																		onChange: (e) => setStStartDate(e.target.value),
																		className: "font-mono"
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																		className: labelCls,
																		children: t.organizer.stageEndDateLabel
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																		type: "date",
																		value: stEndDate,
																		onChange: (e) => setStEndDate(e.target.value),
																		className: "font-mono"
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																		className: labelCls,
																		children: t.organizer.stageStartTimeLabel
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																		type: "time",
																		value: stStartTime,
																		onChange: (e) => setStStartTime(e.target.value),
																		className: "font-mono"
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																		className: labelCls,
																		children: t.organizer.stageEndTimeLabel
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																		type: "time",
																		value: stEndTime,
																		onChange: (e) => setStEndTime(e.target.value),
																		className: "font-mono"
																	})]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: labelCls,
																	children: t.organizer.stageRegStartDateLabel
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																	type: "date",
																	value: stRegStartDate,
																	onChange: (e) => setStRegStartDate(e.target.value),
																	className: "font-mono"
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: labelCls,
																	children: t.organizer.stageDeadlineLabel
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
																	type: "date",
																	value: stDeadline,
																	onChange: (e) => setStDeadline(e.target.value),
																	className: "font-mono"
																})]
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: labelCls,
															children: t.organizer.stageStatusLabel
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
															value: stStatus,
															onChange: (e) => setStStatus(e.target.value),
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "active",
																	children: t.organizer.statusActive
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "pending",
																	children: t.organizer.statusPending
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "published",
																	children: t.organizer.statusPublished
																})
															]
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: labelCls,
															children: t.organizer.stageDescLabel
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
															rows: 2,
															value: stDesc,
															onChange: (e) => setStDesc(e.target.value),
															placeholder: t.organizer.stageDescPlaceholder
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: stCustomVenue,
																onChange: (e) => setStCustomVenue(e.target.checked),
																className: "accent-primary"
															}), t.organizer.stageVenueToggle]
														}),
														stCustomVenue && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VenuePicker, {
															address: stVenueAddress,
															lat: stVenueLat,
															lng: stVenueLng,
															fallbackLat: selectedCity?.lat ?? eventDetail.lat ?? 55.7558,
															fallbackLng: selectedCity?.lng ?? eventDetail.lng ?? 37.6173,
															cityName: getCityName(eventDetail),
															onChange: (next) => {
																setStVenueAddress(next.address);
																setStVenueLat(next.lat);
																setStVenueLng(next.lng);
															}
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
															type: "submit",
															disabled: !canManageLifecycle,
															className: "w-full",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), t.organizer.addStageBtn]
														})
													]
												})
											})
										})]
									})
								]
							});
						})(),
						eventDetail && activeSubTab === "applications" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
							className: "p-6 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-base font-bold text-foreground",
									children: [
										t.organizer.appsTitle,
										" (",
										filteredApplications.length,
										appSearch.trim() ? ` / ${applications.length}` : "",
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 w-full lg:w-auto",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative w-full sm:w-64",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "search",
												value: appSearch,
												onChange: (e) => setAppSearch(e.target.value),
												placeholder: t.organizer.appsSearchPlaceholder,
												className: "h-9 pl-8 text-xs"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "outline",
											size: "sm",
											disabled: filteredApplications.length === 0,
											onClick: () => void handleExportApplications("xlsx"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" }), t.organizer.exportXlsx]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "outline",
											size: "sm",
											disabled: filteredApplications.length === 0,
											onClick: () => void handleExportApplications("csv"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.exportCsv]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "outline",
											size: "sm",
											disabled: filteredApplications.length === 0,
											onClick: () => void handleExportApplications("pdf"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.exportPdf]
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-border",
								children: filteredApplications.map((app) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col md:flex-row md:items-center justify-between gap-4 py-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1 break-words",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-sm font-bold text-foreground",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-xs text-muted-foreground mr-1.5",
														children: ["#", app.id]
													}),
													app.participant_name,
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs font-normal text-muted-foreground",
														children: [
															"(",
															app.participant_email,
															")"
														]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-0.5 text-xs text-muted-foreground",
												children: [
													t.organizer.statusPrefix,
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-foreground",
														children: getAppStatusLabel(app.status)
													}),
													app.stage_title ? ` · ${t.cabinet.stageLabel} ${app.stage_title}` : "",
													app.team_name ? ` · ${t.organizer.teamPrefix} «${app.team_name}»` : "",
													app.is_captain ? ` ${t.organizer.captainTag}` : ""
												]
											}),
											app.rejection_reason && app.status === "rejected" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mt-0.5 text-xs text-red-600 dark:text-red-400",
												children: app.rejection_reason
											}),
											app.values && app.values.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground",
												children: app.values.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													v.label,
													": ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-foreground",
														children: v.value
													})
												] }, v.fieldId))
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												size: "sm",
												onClick: () => openEditApplication(app),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5 text-brand" }), t.organizer.editAppBtn]
											}),
											app.status !== "accepted" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "success",
												size: "sm",
												onClick: () => handleReviewApp(app.id, "accepted"),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }), t.organizer.acceptBtn]
											}),
											app.status !== "rejected" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "destructive",
												size: "sm",
												onClick: () => handleReviewApp(app.id, "rejected"),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" }), t.organizer.rejectBtn]
											})
										]
									})]
								}, app.id))
							})]
						}),
						eventDetail && activeSubTab === "staff" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
								className: "lg:col-span-7 p-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-base font-bold text-foreground flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "h-4 w-4 text-brand" }), t.organizer.staffTitle]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-4 divide-y divide-border",
									children: staff.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 py-3 text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1 break-words",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "font-semibold text-foreground",
												children: [
													st.full_name,
													" (",
													st.email,
													")"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-muted-foreground",
												children: getRoleLabel(st.role_code, st.name_ru)
											})]
										}), st.user_id !== user.id && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleRemoveStaff(st.id),
											className: "shrink-0 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
											children: t.organizer.revokeBtn
										})]
									}, st.id))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
								className: "lg:col-span-5 p-6",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleAddStaff,
									className: "space-y-3.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
											className: "text-sm font-bold text-foreground flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-4 w-4 text-brand" }), t.organizer.grantTitle]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: t.organizer.userEmailLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "email",
											required: true,
											value: staffEmail,
											onChange: (e) => setStaffEmail(e.target.value),
											placeholder: "judge@example.ru"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: t.organizer.eventRoleLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
											value: staffRole,
											onChange: (e) => setStaffRole(e.target.value),
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "judge",
													children: t.organizer.roleJudgeOpt
												}),
												eventAccess?.canManageLifecycle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "organizer",
													children: t.organizer.roleOrganizerOpt
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "event_admin",
													children: t.organizer.roleAdminOpt
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "observer",
													children: t.organizer.roleObserverOpt
												})
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "submit",
											className: "w-full",
											children: t.organizer.grantBtn
										})
									]
								})
							})]
						}),
						eventDetail && activeSubTab === "season" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
								className: "lg:col-span-6 p-6 space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "text-base font-bold text-foreground flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-4 w-4 text-brand" }), t.organizer.seasonTitle]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.ruleNameLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										value: ruleName,
										onChange: (e) => setRuleName(e.target.value)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.ruleModeLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
										value: ruleMode,
										onChange: (e) => setRuleMode(e.target.value),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "sum",
												children: t.organizer.modeSum
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "average",
												children: t.organizer.modeAvg
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "best_n",
												children: t.organizer.modeBestN
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "drop_worst",
												children: t.organizer.modeDropWorst
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "formula",
												children: t.organizer.modeFormula
											})
										]
									})] }),
									ruleMode === "best_n" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.bestNLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										min: 1,
										value: ruleBestN,
										onChange: (e) => setRuleBestN(Number(e.target.value)),
										className: "font-mono"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.bonusAllLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										value: ruleBonusAll,
										onChange: (e) => setRuleBonusAll(Number(e.target.value)),
										className: "font-mono"
									})] }),
									ruleMode === "formula" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.formulaLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										value: ruleFormula,
										onChange: (e) => setRuleFormula(e.target.value),
										className: "font-mono"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-2 pt-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "outline",
												onClick: () => handleSeasonRule(true),
												children: t.organizer.previewCalcBtn
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "secondary",
												onClick: () => handleSeasonRule(false),
												children: t.organizer.saveVersionBtn
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "success",
												onClick: handlePublishSeason,
												children: t.organizer.publishSeasonBtn
											})
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
								className: "lg:col-span-6 p-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-bold text-foreground",
									children: t.organizer.previewTitle
								}), !rulePreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 text-xs text-muted-foreground",
									children: t.organizer.previewEmpty
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
											className: "px-0 pr-3",
											children: t.organizer.colPlace
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
											className: "px-0 pr-3",
											children: t.organizer.colParticipant
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
											className: "px-0 text-right",
											children: t.organizer.colPoints
										})
									] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: rulePreview.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
											className: "px-0 py-2.5 pr-3 font-mono font-bold text-foreground tabular-nums",
											children: ["#", r.place]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
											className: "px-0 py-2.5 pr-3 text-foreground",
											children: [r.participant_name, r.is_tie ? ` ${t.organizer.tieTag}` : ""]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
											className: "px-0 py-2.5 text-right font-mono font-bold text-brand tabular-nums",
											children: r.score
										})
									] }, i)) })] })
								})]
							})]
						}),
						eventDetail && activeSubTab === "broadcast" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							className: "max-w-xl p-6",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: handleBroadcast,
								className: "space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "text-base font-bold text-foreground flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4 text-brand" }), t.organizer.broadcastTitle]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.mailSubjectLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										required: true,
										value: mailSubject,
										onChange: (e) => setMailSubject(e.target.value),
										placeholder: t.organizer.mailSubjectPlaceholder
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.mailBodyLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
										rows: 4,
										required: true,
										value: mailBody,
										onChange: (e) => setMailBody(e.target.value)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "submit",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), t.organizer.sendBroadcastBtn]
									})
								]
							})
						})
					]
				}, activeSubTab)
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(editingApp),
				onOpenChange: (o) => !o && setEditingApp(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-xl max-h-[90vh] overflow-y-auto",
					children: editingApp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSaveApplicationEdit,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: [t.organizer.editAppModalTitle, editingApp.id] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, { children: [
								editingApp.participant_name,
								" (",
								editingApp.participant_email,
								")"
							] })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.editAppStatusLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
										value: editAppStatus,
										onChange: (e) => setEditAppStatus(e.target.value),
										children: [
											"draft",
											"submitted",
											"accepted",
											"rejected"
										].map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: st,
											children: getAppStatusLabel(st)
										}, st))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: labelCls,
									children: t.organizer.editAppTeamLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "text",
									value: editAppTeamName,
									onChange: (e) => setEditAppTeamName(e.target.value),
									placeholder: t.applicationModal.teamPlaceholder
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: editAppIsCaptain,
									onChange: (e) => setEditAppIsCaptain(e.target.checked),
									className: "accent-primary"
								}), t.organizer.editAppCaptainCheck]
							}),
							editAppStatus === "rejected" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: labelCls,
								children: t.organizer.editAppRejectionLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "text",
								value: editAppRejection,
								onChange: (e) => setEditAppRejection(e.target.value)
							})] }),
							fields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3 border-t border-border pt-3",
								children: fields.map((field) => {
									const key = String(field.id);
									const val = editAppValues[key] ?? "";
									let opts = [];
									if (field.options_json) try {
										const parsed = JSON.parse(field.options_json);
										if (Array.isArray(parsed)) opts = parsed.map(String);
									} catch {
										opts = [];
									}
									if (field.type === "select" || field.type === "radio") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: field.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
										value: val,
										onChange: (e) => setEditAppValues((prev) => ({
											...prev,
											[key]: e.target.value
										})),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: t.applicationModal.selectPlaceholder
										}), opts.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: opt,
											children: opt
										}, opt))]
									})] }, field.id);
									if (field.type === "multiselect") {
										const selectedList = val.split(",").map((s) => s.trim()).filter(Boolean);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: field.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-2",
											children: opts.map((opt) => {
												const active = selectedList.includes(opt);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														checked: active,
														onChange: (e) => {
															const next = e.target.checked ? [...selectedList, opt] : selectedList.filter((item) => item !== opt);
															setEditAppValues((prev) => ({
																...prev,
																[key]: next.join(", ")
															}));
														},
														className: "accent-primary"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt })]
												}, opt);
											})
										})] }, field.id);
									}
									if (field.type === "checkbox") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: val === "true",
											onChange: (e) => setEditAppValues((prev) => ({
												...prev,
												[key]: e.target.checked ? "true" : "false"
											})),
											className: "accent-primary"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: field.label })]
									}, field.id);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: field.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: field.type === "number" ? "number" : field.type === "date" ? "date" : "text",
											value: val,
											onChange: (e) => setEditAppValues((prev) => ({
												...prev,
												[key]: e.target.value
											}))
										})]
									}, field.id);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap justify-end gap-2 pt-2 border-t border-border",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setEditingApp(null),
									children: t.organizer.editAppCancelBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									disabled: savingAppEdit,
									children: t.organizer.editAppSaveBtn
								})]
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(editingStage),
				onOpenChange: (o) => !o && setEditingStage(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-2xl max-h-[90vh] overflow-y-auto",
					children: editingStage && eventDetail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSaveStageEdit,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: t.organizer.editStageModalTitle }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: t.organizer.stageFormatLockedBanner.replace("{format}", getFormatLabel(eventDetail.format)) })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-12 gap-3.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-9",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.stageTitleLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										required: true,
										value: editStTitle,
										onChange: (e) => setEditStTitle(e.target.value),
										placeholder: t.organizer.stageTitlePlaceholder
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.stageOrderLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										min: 1,
										value: editStOrder,
										onChange: (e) => setEditStOrder(Math.max(1, Number(e.target.value))),
										className: "font-mono"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-3.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.stageStatusLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
										value: editStStatus,
										onChange: (e) => setEditStStatus(e.target.value),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "pending",
												children: t.organizer.statusPending
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "active",
												children: t.organizer.statusActive
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "published",
												children: t.organizer.statusPublished
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "cancelled",
												children: t.organizer.statusCancelled
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.metricTypeLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
										value: editStMetric,
										onChange: (e) => setEditStMetric(e.target.value),
										children: allowedStageMetrics.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: k,
											children: getMetricLabel(k)
										}, k))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.judgesCountLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "number",
										min: 1,
										max: 10,
										value: editStJudges,
										onChange: (e) => setEditStJudges(Math.max(1, Number(e.target.value))),
										className: "font-mono"
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: t.organizer.stageStartDateLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "date",
											value: editStStartDate,
											onChange: (e) => setEditStStartDate(e.target.value),
											className: "font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: t.organizer.stageEndDateLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "date",
											value: editStEndDate,
											onChange: (e) => setEditStEndDate(e.target.value),
											className: "font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: t.organizer.stageRegStartDateLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "date",
											value: editStRegStartDate,
											onChange: (e) => setEditStRegStartDate(e.target.value),
											className: "font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: labelCls,
											children: t.organizer.stageDeadlineLabel
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "date",
											value: editStDeadline,
											onChange: (e) => setEditStDeadline(e.target.value),
											className: "font-mono"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.stageStartTimeLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "time",
										value: editStStartTime,
										onChange: (e) => setEditStStartTime(e.target.value),
										className: "font-mono"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: labelCls,
										children: t.organizer.stageEndTimeLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "time",
										value: editStEndTime,
										onChange: (e) => setEditStEndTime(e.target.value),
										className: "font-mono"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: labelCls,
								children: t.organizer.stageDescLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								rows: 2,
								value: editStDesc,
								onChange: (e) => setEditStDesc(e.target.value),
								placeholder: t.organizer.stageDescPlaceholder
							})] }),
							(() => {
								const selectedCity = cities.find((c) => c.id === eventDetail.city_id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VenuePicker, {
									address: editStVenueAddress,
									lat: editStVenueLat,
									lng: editStVenueLng,
									fallbackLat: selectedCity?.lat ?? eventDetail.lat ?? 55.7558,
									fallbackLng: selectedCity?.lng ?? eventDetail.lng ?? 37.6173,
									cityName: getCityName(eventDetail),
									onChange: (next) => {
										setEditStVenueAddress(next.address);
										setEditStVenueLat(next.lat);
										setEditStVenueLng(next.lng);
									}
								});
							})(),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap justify-end gap-2 pt-2 border-t border-border",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setEditingStage(null),
									children: t.organizer.cancelStageBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									disabled: savingStageEdit,
									children: t.organizer.saveStageBtn
								})]
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: cancelEventOpen,
				onOpenChange: (o) => !o && setCancelEventOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-md",
					children: eventDetail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCancelEvent,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: t.organizer.cancelEventModalTitle }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: t.organizer.cancelEventModalDesc })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: labelCls,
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
									onClick: () => setCancelEventOpen(false),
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
				open: deleteEventOpen,
				onOpenChange: (o) => !o && setDeleteEventOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-md",
					children: eventDetail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: t.organizer.deleteEventModalTitle }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: t.organizer.deleteEventModalDesc })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground",
								children: eventDetail.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setDeleteEventOpen(false),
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
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(cancelStageTarget),
				onOpenChange: (o) => !o && setCancelStageTarget(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-md",
					children: cancelStageTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCancelStage,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: t.organizer.cancelStageModalTitle }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: t.organizer.cancelStageModalDesc })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground",
								children: cancelStageTarget.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: labelCls,
								children: t.organizer.cancelReasonLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								rows: 2,
								value: cancelStageReason,
								onChange: (e) => setCancelStageReason(e.target.value),
								placeholder: t.organizer.cancelReasonPlaceholder
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setCancelStageTarget(null),
									children: t.organizer.cancelStageBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "submit",
									variant: "destructive",
									disabled: cancellingStageId === cancelStageTarget.id,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "h-4 w-4" }), t.organizer.confirmCancelBtn]
								})]
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(deleteStageTarget),
				onOpenChange: (o) => !o && setDeleteStageTarget(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-md",
					children: deleteStageTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: t.organizer.deleteStageModalTitle }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: t.organizer.deleteStageModalDesc })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground",
								children: deleteStageTarget.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setDeleteStageTarget(null),
									children: t.organizer.cancelStageBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									variant: "destructive",
									disabled: deletingStageId === deleteStageTarget.id,
									onClick: () => handleDeleteStage(deleteStageTarget.id),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-4 w-4" }), t.organizer.confirmDeleteBtn]
								})]
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: Boolean(regConfirmTarget),
				onOpenChange: (o) => !o && !regActionBusy && setRegConfirmTarget(null),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
					className: "max-w-md",
					children: regConfirmTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: regConfirmTarget.action === "open" ? t.organizer.confirmRegTitleOpen : regConfirmTarget.action === "close" ? t.organizer.confirmRegTitleClose : t.organizer.confirmRegTitleAuto }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: regConfirmTarget.action === "auto" ? t.organizer.confirmRegDescAuto : regConfirmTarget.kind === "event" ? regConfirmTarget.action === "open" ? t.organizer.confirmRegDescOpenEvent : t.organizer.confirmRegDescCloseEvent : regConfirmTarget.action === "open" ? t.organizer.confirmRegDescOpenStage : t.organizer.confirmRegDescCloseStage })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground",
								children: regConfirmTarget.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									disabled: regActionBusy,
									onClick: () => setRegConfirmTarget(null),
									children: t.organizer.cancelStageBtn
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									variant: regConfirmTarget.action === "open" ? "success" : "default",
									disabled: regActionBusy,
									onClick: handleConfirmRegistrationOverride,
									children: [regConfirmTarget.action === "open" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "h-4 w-4" }) : regConfirmTarget.action === "close" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), regConfirmTarget.action === "open" ? t.organizer.confirmRegConfirmOpen : regConfirmTarget.action === "close" ? t.organizer.confirmRegConfirmClose : t.organizer.confirmRegConfirmAuto]
								})]
							})
						]
					})
				})
			})
		]
	});
};
export { OrganizerStudioView };
