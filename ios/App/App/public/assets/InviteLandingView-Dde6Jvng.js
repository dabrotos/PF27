import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { Et as CircleCheck, _ as TriangleAlert, d as Users } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { A as AlertDescription, M as useLanguage, N as ApiError, O as Button, P as apiRequest, k as Alert, t as Card } from "./index-QR6csA99.js";
import { t as ApplicationModal } from "./ApplicationModal-COvV4r8V.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/InviteLandingView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var InviteLandingView = ({ token, user, onAuthenticated, onOpenAuth, onDone }) => {
	const { t, formatDate } = useLanguage();
	const [data, setData] = (0, import_react.useState)(null);
	const [eventDetail, setEventDetail] = (0, import_react.useState)(null);
	const [applyOpen, setApplyOpen] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		setLoading(true);
		apiRequest(`/invites/${encodeURIComponent(token)}`).then(async (res) => {
			setData(res);
			const ev = await apiRequest(`/events/${res.invite.event_id}`);
			setEventDetail(ev);
		}).catch((err) => setError(err instanceof ApiError ? err.message : t.invite.invalidLink)).finally(() => setLoading(false));
	}, [token, t.invite.invalidLink]);
	const handleDirectAccept = async () => {
		if (!data) return;
		setError(null);
		try {
			await apiRequest(`/invites/${encodeURIComponent(token)}/accept`, { method: "POST" });
			onDone(data.invite.event_id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.invite.acceptError);
		}
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-8 text-sm text-muted-foreground",
		children: t.invite.checking
	});
	if (error && !data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
		variant: "destructive",
		className: "mx-auto max-w-lg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })
	});
	if (!data) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "mx-auto max-w-xl p-6 sm:p-8 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "inline-flex items-center gap-2 text-xs font-semibold text-brand",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4" }), t.invite.badge]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "text-2xl font-extrabold text-foreground",
				children: [
					t.invite.teamPrefix,
					" «",
					data.invite.team_name,
					"»"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted-foreground",
				children: [
					t.invite.eventLabel,
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "text-foreground",
						children: data.invite.event_title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
					t.invite.captainLabel,
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "text-foreground",
						children: data.invite.captain_name
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
					t.invite.rosterLabel,
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono tabular-nums",
						children: data.invite.team_limit > 0 ? `${data.invite.members_count}/${data.invite.team_limit}` : data.invite.members_count
					}),
					" ",
					"· ",
					t.invite.validUntil,
					" ",
					formatDate(data.invite.expires_at)
				]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
				variant: "destructive",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDescription, { children: error })]
			}),
			!data.valid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				variant: "warning",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDescription, { children: [
					t.invite.cannotJoin,
					" ",
					data.reason
				] })
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row gap-3 pt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					variant: "default",
					size: "lg",
					onClick: () => setApplyOpen(true),
					className: "flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), t.invite.applyToTeam]
				}), user && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					variant: "outline",
					size: "lg",
					onClick: handleDirectAccept,
					children: t.invite.acceptDirect
				})]
			}),
			eventDetail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApplicationModal, {
				open: applyOpen,
				onClose: () => setApplyOpen(false),
				event: eventDetail.event,
				stages: eventDetail.stages,
				defaultStageId: eventDetail.event.nearest_stage?.id ?? null,
				fields: eventDetail.fields,
				user,
				inviteContext: {
					token,
					teamName: data.invite.team_name,
					captainName: data.invite.captain_name
				},
				onOpenLogin: () => {
					setApplyOpen(false);
					onOpenAuth();
				},
				onSuccess: (authUpdate) => {
					if (authUpdate) onAuthenticated(authUpdate.token, authUpdate.user);
					onDone(data.invite.event_id);
				}
			})
		]
	});
};
export { InviteLandingView };
