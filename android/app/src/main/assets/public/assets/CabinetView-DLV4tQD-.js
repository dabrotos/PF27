import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { D as Settings, Et as CircleCheck, F as Plus, K as LogOut, O as Server, P as RefreshCw, Pt as Bell, Q as Link2, T as ShieldCheck, V as MessageSquare, W as Mail, _t as Copy, at as Globe, d as Users, et as KeyRound, k as Send, pt as ExternalLink, q as Lock, v as Trash2, w as Shield } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { A as AlertDescription, I as setAuthToken, M as useLanguage, N as ApiError, O as Button, P as apiRequest, b as Input, k as Alert, t as Card, v as TabsList, x as Select, y as TabsTrigger } from "./index-QR6csA99.js";
import { a as TableHeader, i as TableHead, n as TableBody, o as TableRow, r as TableCell, t as Table } from "./table-DIeM6rNz.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/CabinetView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var CabinetView = ({ user, onOpenAuth, onLogout, onSelectEvent, onOpenOrganizer, onCreateEvent, onOpenJudging, onOpenAdmin, onOpenTwoFa, onUserUpdated }) => {
	const { t, formatDate, getFormatLabel, getAppStatusLabel, getRoleLabel, getCityName } = useLanguage();
	const [roles, setRoles] = (0, import_react.useState)(null);
	const [applications, setApplications] = (0, import_react.useState)([]);
	const [notifications, setNotifications] = (0, import_react.useState)([]);
	const [teamDetails, setTeamDetails] = (0, import_react.useState)({});
	const [verifyCode, setVerifyCode] = (0, import_react.useState)("");
	const [verifyResending, setVerifyResending] = (0, import_react.useState)(false);
	const [verifyCooldown, setVerifyCooldown] = (0, import_react.useState)(0);
	const [newTeamInput, setNewTeamInput] = (0, import_react.useState)({});
	const [inviteLimit, setInviteLimit] = (0, import_react.useState)(5);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [currentPassword, setCurrentPassword] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [changingPassword, setChangingPassword] = (0, import_react.useState)(false);
	const [messengerProviders, setMessengerProviders] = (0, import_react.useState)(null);
	const [messengerLinks, setMessengerLinks] = (0, import_react.useState)([]);
	const [linkDrafts, setLinkDrafts] = (0, import_react.useState)({});
	const [messengerBusy, setMessengerBusy] = (0, import_react.useState)(null);
	const [ownerIntStatus, setOwnerIntStatus] = (0, import_react.useState)(null);
	const [ownerIntTab, setOwnerIntTab] = (0, import_react.useState)("bots");
	const [ownerIntSaving, setOwnerIntSaving] = (0, import_react.useState)(false);
	const [ownerSyncingWebhooks, setOwnerSyncingWebhooks] = (0, import_react.useState)(false);
	const [ownerTestingEmail, setOwnerTestingEmail] = (0, import_react.useState)(false);
	const [webhookBaseUrl, setWebhookBaseUrl] = (0, import_react.useState)(() => typeof window !== "undefined" ? window.location.origin : "");
	const [webhookSyncResult, setWebhookSyncResult] = (0, import_react.useState)(null);
	const [tgUsername, setTgUsername] = (0, import_react.useState)("");
	const [tgToken, setTgToken] = (0, import_react.useState)("");
	const [tgWebhookSecret, setTgWebhookSecret] = (0, import_react.useState)("");
	const [maxUsername, setMaxUsername] = (0, import_react.useState)("");
	const [maxToken, setMaxToken] = (0, import_react.useState)("");
	const [maxWebhookSecret, setMaxWebhookSecret] = (0, import_react.useState)("");
	const [vkScreenName, setVkScreenName] = (0, import_react.useState)("");
	const [vkGroupId, setVkGroupId] = (0, import_react.useState)("");
	const [vkToken, setVkToken] = (0, import_react.useState)("");
	const [vkConfirmCode, setVkConfirmCode] = (0, import_react.useState)("");
	const [vkCallbackSecret, setVkCallbackSecret] = (0, import_react.useState)("");
	const [emailPreferredProvider, setEmailPreferredProvider] = (0, import_react.useState)("auto");
	const [brevoKey, setBrevoKey] = (0, import_react.useState)("");
	const [resendKey, setResendKey] = (0, import_react.useState)("");
	const [smtpHost, setSmtpHost] = (0, import_react.useState)("");
	const [smtpPort, setSmtpPort] = (0, import_react.useState)("587");
	const [smtpSecure, setSmtpSecure] = (0, import_react.useState)(false);
	const [smtpUser, setSmtpUser] = (0, import_react.useState)("");
	const [smtpPass, setSmtpPass] = (0, import_react.useState)("");
	const [smtpFrom, setSmtpFrom] = (0, import_react.useState)("");
	const [smtpReplyTo, setSmtpReplyTo] = (0, import_react.useState)("");
	const [smtpArchiveBcc, setSmtpArchiveBcc] = (0, import_react.useState)("");
	const [imapSaveSent, setImapSaveSent] = (0, import_react.useState)(true);
	const [imapHost, setImapHost] = (0, import_react.useState)("");
	const [imapPort, setImapPort] = (0, import_react.useState)("993");
	const [imapSecure, setImapSecure] = (0, import_react.useState)(true);
	const [imapUser, setImapUser] = (0, import_react.useState)("");
	const [imapPass, setImapPass] = (0, import_react.useState)("");
	const [imapSentFolder, setImapSentFolder] = (0, import_react.useState)("");
	const [emailLogs, setEmailLogs] = (0, import_react.useState)([]);
	const [emailLogsLoading, setEmailLogsLoading] = (0, import_react.useState)(false);
	const [testEmailTo, setTestEmailTo] = (0, import_react.useState)(user?.email || "");
	const hydrateOwnerForm = (data) => {
		setOwnerIntStatus(data);
		setTgUsername(data.messengers.telegram.publicHandle || "");
		setMaxUsername(data.messengers.max.publicHandle || "");
		setVkScreenName(data.messengers.vk.publicHandle || "");
		setVkGroupId(data.messengers.vk.groupId || "");
		setEmailPreferredProvider(data.email.preferredProvider || "auto");
		setSmtpHost(data.email.smtpHost || "");
		setSmtpPort(String(data.email.smtpPort || 587));
		setSmtpSecure(Boolean(data.email.smtpSecure));
		setSmtpUser(data.email.smtpUser || "");
		setSmtpFrom(data.email.smtpFrom || "");
		setSmtpReplyTo(data.email.smtpReplyTo || "");
		setSmtpArchiveBcc(data.email.smtpArchiveBcc || "");
		setImapSaveSent(data.email.imapSaveSent !== false);
		setImapHost(data.email.imapHost || "");
		setImapPort(String(data.email.imapPort || 993));
		setImapSecure(data.email.imapSecure !== false);
		setImapUser(data.email.imapUser || "");
		setImapSentFolder(data.email.imapSentFolder || "");
	};
	const loadOwnerEmailLogs = async () => {
		setEmailLogsLoading(true);
		try {
			const res = await apiRequest("/admin/integrations/email/logs");
			setEmailLogs(res.items || []);
		} catch {} finally {
			setEmailLogsLoading(false);
		}
	};
	const loadCabinet = async () => {
		if (!user) return;
		try {
			const [meRes, appsRes, teamsRes, msgRes] = await Promise.all([
				apiRequest("/users/me"),
				apiRequest("/users/me/applications"),
				apiRequest("/users/me/teams"),
				apiRequest("/users/me/messengers").catch(() => null)
			]);
			setRoles({
				globalRoles: meRes.globalRoles,
				eventRoles: meRes.eventRoles,
				participationRoles: meRes.participationRoles
			});
			setNotifications(meRes.notifications || []);
			setApplications(appsRes.items);
			if (msgRes) {
				setMessengerProviders(msgRes.providers);
				setMessengerLinks(msgRes.links || []);
			}
			if (meRes.globalRoles.some((r) => r.role_code === "owner")) {
				const ownerRes = await apiRequest("/admin/integrations/status").catch(() => null);
				if (ownerRes) hydrateOwnerForm(ownerRes);
				loadOwnerEmailLogs();
			} else {
				setOwnerIntStatus(null);
				setEmailLogs([]);
			}
			const teamsMap = {};
			for (const td of teamsRes.items || []) teamsMap[td.team.id] = td;
			setTeamDetails(teamsMap);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		}
	};
	(0, import_react.useEffect)(() => {
		loadCabinet();
	}, [user?.id]);
	(0, import_react.useEffect)(() => {
		if (verifyCooldown <= 0) return;
		const timer = window.setInterval(() => {
			setVerifyCooldown((prev) => prev > 1 ? prev - 1 : 0);
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [verifyCooldown]);
	const hasPendingBotDrafts = Object.keys(linkDrafts).length > 0;
	(0, import_react.useEffect)(() => {
		if (!user?.id || !hasPendingBotDrafts) return;
		const timer = window.setInterval(async () => {
			try {
				const msgRes = await apiRequest("/users/me/messengers");
				setMessengerProviders(msgRes.providers);
				const nextLinks = msgRes.links || [];
				setMessengerLinks(nextLinks);
				setLinkDrafts((prev) => {
					let changed = false;
					const copy = { ...prev };
					for (const l of nextLinks) if (copy[l.provider]) {
						delete copy[l.provider];
						changed = true;
					}
					return changed ? copy : prev;
				});
			} catch {}
		}, 3500);
		return () => window.clearInterval(timer);
	}, [user?.id, hasPendingBotDrafts]);
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
		className: "mx-auto max-w-lg p-8 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-bold text-foreground",
				children: t.cabinet.title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: t.cabinet.guestDesc
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				size: "lg",
				onClick: onOpenAuth,
				className: "mt-5",
				children: t.cabinet.guestBtn
			})
		]
	});
	const handleSubmitDraft = async (appId) => {
		setError(null);
		setFeedback(null);
		try {
			await apiRequest(`/applications/${appId}/submit`, { method: "POST" });
			setFeedback(t.cabinet.msgDraftSubmitted);
			loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errSubmit);
		}
	};
	const handleCreateInvite = async (eventId) => {
		setError(null);
		try {
			const res = await apiRequest(`/events/${eventId}/invites`, {
				method: "POST",
				body: JSON.stringify({ usageLimit: inviteLimit })
			});
			setFeedback(`${t.cabinet.msgInviteCreated} ${res.token} (${t.cabinet.msgValidUntil} ${formatDate(res.expiresAt)})`);
			loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errInvite);
		}
	};
	const handleKickMember = async (teamId, memberUserId) => {
		setError(null);
		try {
			await apiRequest(`/teams/${teamId}/members/${memberUserId}`, { method: "DELETE" });
			setFeedback(t.cabinet.msgKicked);
			loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errKick);
		}
	};
	const handleLeaveOrSwitchTeam = async (teamId, newName) => {
		setError(null);
		try {
			await apiRequest(`/teams/${teamId}/leave`, {
				method: "POST",
				body: JSON.stringify({ newTeamName: newName || void 0 })
			});
			setFeedback(newName ? `${t.cabinet.msgSwitched} «${newName}»` : t.cabinet.msgLeft);
			loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errSwitch);
		}
	};
	const handleVerifyEmail = async (e) => {
		e.preventDefault();
		setError(null);
		setFeedback(null);
		try {
			await apiRequest("/auth/verify-email", {
				method: "POST",
				body: JSON.stringify({ code: verifyCode.replace(/\D/g, "").slice(0, 6) })
			});
			setFeedback(t.cabinet.msgEmailOk);
			setVerifyCode("");
			onUserUpdated();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errVerify);
		}
	};
	const handleResendVerifyEmail = async () => {
		setError(null);
		setFeedback(null);
		setVerifyResending(true);
		try {
			const res = await apiRequest("/auth/verify-email/resend", { method: "POST" });
			if (res.alreadyVerified) {
				setFeedback(t.cabinet.msgEmailOk);
				onUserUpdated();
				return;
			}
			setFeedback(res.sent ? t.cabinet.verifyResentOk : t.cabinet.verifyResentInbox);
			setVerifyCooldown(res.cooldownSeconds || 45);
			await loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errVerify);
		} finally {
			setVerifyResending(false);
		}
	};
	const handleChangePassword = async (e) => {
		e.preventDefault();
		setError(null);
		setFeedback(null);
		if (newPassword.length < 6) {
			setError(t.cabinet.errPasswordShort);
			return;
		}
		if (newPassword !== confirmPassword) {
			setError(t.cabinet.errPasswordMismatch);
			return;
		}
		if (newPassword === currentPassword) {
			setError(t.cabinet.errPasswordSame);
			return;
		}
		setChangingPassword(true);
		try {
			const res = await apiRequest("/auth/change-password", {
				method: "POST",
				body: JSON.stringify({
					currentPassword,
					newPassword
				})
			});
			if (res.token) setAuthToken(res.token);
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
			setFeedback(res.message || t.cabinet.msgPasswordChanged);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errPasswordChange);
		} finally {
			setChangingPassword(false);
		}
	};
	const handleGenerateBotLink = async (provider) => {
		setError(null);
		setFeedback(null);
		setMessengerBusy(provider);
		try {
			const res = await apiRequest("/users/me/messengers/link-token", {
				method: "POST",
				body: JSON.stringify({ provider })
			});
			setLinkDrafts((prev) => ({
				...prev,
				[provider]: res
			}));
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setMessengerBusy(null);
		}
	};
	const handleToggleBot = async (provider, enabled) => {
		setError(null);
		setMessengerBusy(provider);
		try {
			await apiRequest(`/users/me/messengers/${provider}`, {
				method: "PATCH",
				body: JSON.stringify({ enabled })
			});
			await loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setMessengerBusy(null);
		}
	};
	const handleTestBot = async (provider) => {
		setError(null);
		setFeedback(null);
		setMessengerBusy(provider);
		try {
			await apiRequest(`/users/me/messengers/${provider}/test`, { method: "POST" });
			setFeedback(t.cabinet.messengerTestSent);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setMessengerBusy(null);
		}
	};
	const handleDisconnectBot = async (provider) => {
		setError(null);
		setMessengerBusy(provider);
		try {
			await apiRequest(`/users/me/messengers/${provider}`, { method: "DELETE" });
			setLinkDrafts((prev) => {
				if (!prev[provider]) return prev;
				const copy = { ...prev };
				delete copy[provider];
				return copy;
			});
			await loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setMessengerBusy(null);
		}
	};
	const handleSaveOwnerBots = async (e) => {
		e.preventDefault();
		setError(null);
		setFeedback(null);
		setOwnerIntSaving(true);
		try {
			const res = await apiRequest("/admin/integrations/messengers", {
				method: "PUT",
				body: JSON.stringify({
					telegram: {
						username: tgUsername,
						...tgToken.trim() ? { token: tgToken.trim() } : {},
						...tgWebhookSecret.trim() ? { webhookSecret: tgWebhookSecret.trim() } : {}
					},
					max: {
						username: maxUsername,
						...maxToken.trim() ? { token: maxToken.trim() } : {},
						...maxWebhookSecret.trim() ? { webhookSecret: maxWebhookSecret.trim() } : {}
					},
					vk: {
						screenName: vkScreenName,
						groupId: vkGroupId,
						...vkToken.trim() ? { token: vkToken.trim() } : {},
						...vkConfirmCode.trim() ? { confirmationCode: vkConfirmCode.trim() } : {},
						...vkCallbackSecret.trim() ? { callbackSecret: vkCallbackSecret.trim() } : {}
					}
				})
			});
			setTgToken("");
			setTgWebhookSecret("");
			setMaxToken("");
			setMaxWebhookSecret("");
			setVkToken("");
			setVkConfirmCode("");
			setVkCallbackSecret("");
			if (ownerIntStatus) setOwnerIntStatus({
				...ownerIntStatus,
				messengers: res.messengers
			});
			setFeedback(t.cabinet.ownerIntBotsSaved);
			await loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setOwnerIntSaving(false);
		}
	};
	const handleClearOwnerBotSecret = async (payload) => {
		setError(null);
		setFeedback(null);
		setOwnerIntSaving(true);
		try {
			await apiRequest("/admin/integrations/messengers", {
				method: "PUT",
				body: JSON.stringify(payload)
			});
			setFeedback(t.cabinet.ownerIntBotsSaved);
			await loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setOwnerIntSaving(false);
		}
	};
	const handleSyncWebhooks = async () => {
		setError(null);
		setFeedback(null);
		setOwnerSyncingWebhooks(true);
		try {
			const res = await apiRequest("/admin/integrations/sync-webhooks", {
				method: "POST",
				body: JSON.stringify({ baseUrl: webhookBaseUrl })
			});
			setWebhookSyncResult(res.result);
			setFeedback(t.cabinet.ownerIntSyncDone);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setOwnerSyncingWebhooks(false);
		}
	};
	const handleSaveOwnerEmail = async (e) => {
		e.preventDefault();
		setError(null);
		setFeedback(null);
		setOwnerIntSaving(true);
		try {
			const res = await apiRequest("/admin/integrations/email", {
				method: "PUT",
				body: JSON.stringify({
					preferredProvider: emailPreferredProvider,
					...brevoKey.trim() ? { brevoApiKey: brevoKey.trim() } : {},
					...resendKey.trim() ? { resendApiKey: resendKey.trim() } : {},
					smtpHost,
					smtpPort: Number(smtpPort || 587),
					smtpSecure,
					smtpUser,
					...smtpPass.trim() ? { smtpPass: smtpPass.trim() } : {},
					smtpFrom,
					smtpReplyTo,
					smtpArchiveBcc,
					imapSaveSent,
					imapHost,
					imapPort: Number(imapPort || 993),
					imapSecure,
					imapUser,
					...imapPass.trim() ? { imapPass: imapPass.trim() } : {},
					imapSentFolder
				})
			});
			setBrevoKey("");
			setResendKey("");
			setSmtpPass("");
			setImapPass("");
			if (ownerIntStatus) setOwnerIntStatus({
				...ownerIntStatus,
				email: res.email
			});
			setFeedback(t.cabinet.ownerIntEmailSaved);
			await loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setOwnerIntSaving(false);
		}
	};
	const handleClearOwnerEmailSecret = async (flag) => {
		setError(null);
		setFeedback(null);
		setOwnerIntSaving(true);
		try {
			await apiRequest("/admin/integrations/email", {
				method: "PUT",
				body: JSON.stringify({ [flag]: true })
			});
			setFeedback(t.cabinet.ownerIntEmailSaved);
			await loadCabinet();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
		} finally {
			setOwnerIntSaving(false);
		}
	};
	const handleSendOwnerTestEmail = async () => {
		setError(null);
		setFeedback(null);
		setOwnerTestingEmail(true);
		try {
			const res = await apiRequest("/admin/integrations/test-email", {
				method: "POST",
				body: JSON.stringify({ to: testEmailTo || user.email })
			});
			const imapNote = res.imapSaved ? ` ${t.cabinet.ownerIntTestEmailImapOk}` : res.imapError ? ` ${t.cabinet.ownerIntTestEmailImapWarn} ${res.imapError})` : "";
			setFeedback(`${t.cabinet.ownerIntTestEmailSent} ${res.to}${imapNote}`);
			loadOwnerEmailLogs();
		} catch (err) {
			setError(err instanceof ApiError ? err.message : t.cabinet.errProfile);
			loadOwnerEmailLogs();
		} finally {
			setOwnerTestingEmail(false);
		}
	};
	const isOwner = Boolean(roles?.globalRoles.some((r) => r.role_code === "owner"));
	const canCreateEvent = Boolean(roles && (roles.globalRoles.some((r) => r.role_code === "owner" || r.role_code === "organizer" || r.role_code === "event_admin") || roles.eventRoles.some((er) => er.role_code === "event_admin" || er.role_code === "organizer")));
	const isPrivilegedRole = Boolean(roles && (roles.globalRoles.some((r) => [
		"owner",
		"event_admin",
		"organizer",
		"judge"
	].includes(r.role_code)) || roles.eventRoles.some((er) => [
		"event_admin",
		"organizer",
		"judge"
	].includes(er.role_code))));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8 animate-ios-tab",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "matte",
				interactive: true,
				className: "p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 animate-ios-card",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1 break-words",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "font-mono text-xs font-semibold text-brand",
							children: t.cabinet.badge
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-1.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground break-words",
							children: user.full_name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-muted-foreground break-all",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: user.email }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: user.email_verified ? "text-emerald-700 dark:text-emerald-400 font-semibold" : "text-brand font-semibold",
									children: user.email_verified ? t.cabinet.emailVerified : t.cabinet.emailNotVerified
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3 sm:gap-4 shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-4 sm:border-r sm:border-slate-900/12 dark:sm:border-white/20 sm:pr-4 text-left sm:text-right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-mono text-[11px] text-muted-foreground",
								children: t.cabinet.appsStat
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-display text-xl font-extrabold text-foreground tabular-nums",
								children: applications.length
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-mono text-[11px] text-muted-foreground",
								children: t.cabinet.teamsStat
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-display text-xl font-extrabold text-brand tabular-nums",
								children: Object.keys(teamDetails).length
							})] })]
						}),
						canCreateEvent && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							onClick: onCreateEvent,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), t.cabinet.createEventBtn]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "outline",
							onClick: onLogout,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "h-4 w-4" }), t.cabinet.logout]
						})
					]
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
			!user.email_verified && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleVerifyEmail,
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-primary/45 bg-primary/10 p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-xs text-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t.cabinet.verifyBannerTitle }),
						" ",
						t.cabinet.verifyBannerDesc
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							type: "text",
							inputMode: "numeric",
							autoComplete: "one-time-code",
							maxLength: 6,
							pattern: "[0-9]{6}",
							value: verifyCode,
							onChange: (e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6)),
							placeholder: t.cabinet.verifyCodePlaceholder,
							className: "min-h-[36px] w-32 py-1 text-center text-sm font-mono tracking-[0.2em]"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							size: "sm",
							disabled: verifyCode.length !== 6,
							children: t.cabinet.verifyBtn
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							size: "sm",
							variant: "outline",
							disabled: verifyResending || verifyCooldown > 0,
							onClick: handleResendVerifyEmail,
							children: verifyCooldown > 0 ? `${t.cabinet.verifyResendCooldown} ${verifyCooldown}s` : t.cabinet.verifyResendBtn
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "framed",
				className: "p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4 text-brand shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-bold text-foreground",
								children: t.twoFa.cardTitle
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${user.two_fa_enabled ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : isPrivilegedRole ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"}`,
								children: user.two_fa_enabled ? t.twoFa.enabledStatus : t.twoFa.disabledStatus
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs leading-relaxed text-muted-foreground max-w-2xl",
						children: isPrivilegedRole ? t.twoFa.cardDescPrivileged : t.twoFa.cardDescUser
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					variant: user.two_fa_enabled ? "outline" : "default",
					onClick: () => onOpenTwoFa(user.two_fa_enabled ? "disable" : "setup"),
					className: "shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-4 w-4" }), user.two_fa_enabled ? t.twoFa.disableBtn : t.twoFa.enableBtn]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "framed",
				className: "p-6 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-4 w-4 text-brand shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-bold text-foreground",
							children: t.cabinet.passwordCardTitle
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs leading-relaxed text-muted-foreground max-w-2xl",
						children: user.is_demo ? t.cabinet.passwordDemoHint : t.cabinet.passwordCardDesc
					})]
				}), !user.is_demo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleChangePassword,
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-3 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "cabinet-current-password",
									className: "block text-xs font-medium text-muted-foreground",
									children: t.cabinet.currentPasswordLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: "cabinet-current-password",
									type: "password",
									autoComplete: "current-password",
									required: true,
									value: currentPassword,
									onChange: (e) => setCurrentPassword(e.target.value),
									className: "text-sm"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "cabinet-new-password",
									className: "block text-xs font-medium text-muted-foreground",
									children: t.cabinet.newPasswordLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: "cabinet-new-password",
									type: "password",
									autoComplete: "new-password",
									required: true,
									minLength: 6,
									value: newPassword,
									onChange: (e) => setNewPassword(e.target.value),
									className: "text-sm"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "cabinet-confirm-password",
									className: "block text-xs font-medium text-muted-foreground",
									children: t.cabinet.confirmPasswordLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: "cabinet-confirm-password",
									type: "password",
									autoComplete: "new-password",
									required: true,
									minLength: 6,
									value: confirmPassword,
									onChange: (e) => setConfirmPassword(e.target.value),
									className: "text-sm"
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-end",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "submit",
							disabled: changingPassword,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-4 w-4" }), changingPassword ? t.cabinet.changingPasswordBtn : t.cabinet.changePasswordBtn]
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "framed",
				className: "p-6 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "h-4 w-4 text-brand shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base font-bold text-foreground",
									children: t.cabinet.messengerCardTitle
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs leading-relaxed text-muted-foreground max-w-2xl",
								children: t.cabinet.messengerCardDesc
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "outline",
							size: "sm",
							onClick: loadCabinet,
							className: "shrink-0 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), t.cabinet.messengerRefreshBtn]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-3 gap-3",
						children: [
							{
								id: "telegram",
								label: t.cabinet.messengerTelegram
							},
							{
								id: "max",
								label: t.cabinet.messengerMax
							},
							{
								id: "vk",
								label: t.cabinet.messengerVk
							}
						].map((item) => {
							const link = messengerLinks.find((l) => l.provider === item.id);
							const status = messengerProviders?.[item.id];
							const draft = !link ? linkDrafts[item.id] : void 0;
							const isBusy = messengerBusy === item.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-border bg-muted/35 p-4 flex flex-col justify-between gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5 text-sm font-bold text-foreground",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-4 w-4 text-brand shrink-0" }), item.label]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${link ? link.enabled ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"}`,
												children: link ? link.enabled ? t.cabinet.messengerConnected : t.cabinet.messengerPaused : t.cabinet.messengerNotConnected
											})]
										}),
										link?.external_username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-mono text-[11px] text-muted-foreground truncate",
											children: ["@", link.external_username]
										}),
										!status?.configured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] text-amber-600 dark:text-amber-400",
											children: t.cabinet.messengerBotOffline
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2.5 min-w-0",
									children: !link ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										size: "sm",
										variant: draft ? "outline" : "default",
										disabled: isBusy,
										onClick: () => handleGenerateBotLink(item.id),
										className: "w-full whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "h-3.5 w-3.5" }), t.cabinet.messengerConnectBtn]
									}), draft && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-brand/40 bg-brand/10 p-3 space-y-2 text-xs min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-foreground font-medium leading-snug",
												children: t.cabinet.messengerTokenHint
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
												className: "block w-full rounded-lg border border-border bg-background px-2.5 py-2 text-center font-mono text-xs sm:text-sm font-bold text-foreground select-all break-all",
												children: draft.command
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [draft.deepLinkUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: draft.deepLinkUrl,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "flex-1 min-w-[135px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 whitespace-nowrap",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3.5 w-3.5 shrink-0" }), t.cabinet.messengerOpenBotBtn]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
													type: "button",
													size: "sm",
													variant: "outline",
													onClick: () => {
														navigator.clipboard?.writeText(draft.command);
														setFeedback(t.cabinet.messengerCmdCopied);
													},
													className: "flex-1 min-w-[100px] whitespace-nowrap",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5 shrink-0" }), t.cabinet.messengerCopyCmdBtn]
												})]
											})
										]
									})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "outline",
												disabled: isBusy,
												onClick: () => handleToggleBot(item.id, !link.enabled),
												className: "whitespace-nowrap",
												children: link.enabled ? t.cabinet.messengerPauseBtn : t.cabinet.messengerResumeBtn
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												size: "sm",
												variant: "outline",
												disabled: isBusy || !link.enabled || !status?.configured,
												onClick: () => handleTestBot(item.id),
												className: "whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), t.cabinet.messengerTestBtn]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												variant: "ghost",
												disabled: isBusy,
												onClick: () => handleDisconnectBot(item.id),
												className: "text-red-600 dark:text-red-400 whitespace-nowrap",
												children: t.cabinet.messengerDisconnectBtn
											})
										]
									})
								})]
							}, item.id);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-[11px] text-muted-foreground",
						children: t.cabinet.messengerBotCommandsHint
					})
				]
			}),
			isOwner && ownerIntStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "framed",
				className: "p-6 space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "h-4 w-4 text-brand shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-bold text-foreground",
								children: t.cabinet.ownerIntTitle
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted-foreground max-w-3xl",
							children: t.cabinet.ownerIntDesc
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsList, {
						className: "w-full lg:w-auto shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							active: ownerIntTab === "bots",
							onClick: () => setOwnerIntTab("bots"),
							className: "flex-1 lg:flex-initial whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-3.5 w-3.5" }), t.cabinet.ownerIntTabBots]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TabsTrigger, {
							active: ownerIntTab === "email",
							onClick: () => setOwnerIntTab("email"),
							className: "flex-1 lg:flex-initial whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "h-3.5 w-3.5" }), t.cabinet.ownerIntTabEmail]
						})]
					})]
				}), ownerIntTab === "bots" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveOwnerBots,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 lg:grid-cols-3 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-border bg-muted/30 p-4 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm font-bold text-foreground",
												children: t.cabinet.messengerTelegram
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${ownerIntStatus.messengers.telegram.configured ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`,
												children: ownerIntStatus.messengers.telegram.configured ? t.cabinet.ownerIntConfigured : t.cabinet.ownerIntNotConfigured
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-medium text-muted-foreground",
												children: t.cabinet.ownerIntTgUsername
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "text",
												value: tgUsername,
												onChange: (e) => setTgUsername(e.target.value),
												placeholder: "PlaceFest_bot",
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntTgToken
												}), ownerIntStatus.messengers.telegram.configured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: ownerIntSaving,
													onClick: () => handleClearOwnerBotSecret({ telegram: { clearToken: true } }),
													className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
													children: t.cabinet.ownerIntClearSecretBtn
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "password",
												autoComplete: "off",
												value: tgToken,
												onChange: (e) => setTgToken(e.target.value),
												placeholder: ownerIntStatus.messengers.telegram.configured ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntWebhookSecret
												}), ownerIntStatus.messengers.telegram.hasWebhookSecret && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: ownerIntSaving,
													onClick: () => handleClearOwnerBotSecret({ telegram: { clearWebhookSecret: true } }),
													className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
													children: t.cabinet.ownerIntClearSecretBtn
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "password",
												autoComplete: "off",
												value: tgWebhookSecret,
												onChange: (e) => setTgWebhookSecret(e.target.value),
												placeholder: ownerIntStatus.messengers.telegram.hasWebhookSecret ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
												className: "text-xs font-mono"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-border bg-muted/30 p-4 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm font-bold text-foreground",
												children: t.cabinet.messengerMax
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${ownerIntStatus.messengers.max.configured ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`,
												children: ownerIntStatus.messengers.max.configured ? t.cabinet.ownerIntConfigured : t.cabinet.ownerIntNotConfigured
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-medium text-muted-foreground",
												children: t.cabinet.ownerIntMaxUsername
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "text",
												value: maxUsername,
												onChange: (e) => setMaxUsername(e.target.value),
												placeholder: "placefest_bot",
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntMaxToken
												}), ownerIntStatus.messengers.max.configured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: ownerIntSaving,
													onClick: () => handleClearOwnerBotSecret({ max: { clearToken: true } }),
													className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
													children: t.cabinet.ownerIntClearSecretBtn
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "password",
												autoComplete: "off",
												value: maxToken,
												onChange: (e) => setMaxToken(e.target.value),
												placeholder: ownerIntStatus.messengers.max.configured ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntWebhookSecret
												}), ownerIntStatus.messengers.max.hasWebhookSecret && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: ownerIntSaving,
													onClick: () => handleClearOwnerBotSecret({ max: { clearWebhookSecret: true } }),
													className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
													children: t.cabinet.ownerIntClearSecretBtn
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "password",
												autoComplete: "off",
												value: maxWebhookSecret,
												onChange: (e) => setMaxWebhookSecret(e.target.value),
												placeholder: ownerIntStatus.messengers.max.hasWebhookSecret ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
												className: "text-xs font-mono"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-border bg-muted/30 p-4 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm font-bold text-foreground",
												children: t.cabinet.messengerVk
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${ownerIntStatus.messengers.vk.configured ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`,
												children: ownerIntStatus.messengers.vk.configured ? t.cabinet.ownerIntConfigured : t.cabinet.ownerIntNotConfigured
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntVkScreenName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "text",
													value: vkScreenName,
													onChange: (e) => setVkScreenName(e.target.value),
													placeholder: "placefest",
													className: "text-xs font-mono"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntVkGroupId
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "text",
													value: vkGroupId,
													onChange: (e) => setVkGroupId(e.target.value),
													placeholder: "123456789",
													className: "text-xs font-mono"
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntVkToken
												}), ownerIntStatus.messengers.vk.configured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: ownerIntSaving,
													onClick: () => handleClearOwnerBotSecret({ vk: { clearToken: true } }),
													className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
													children: t.cabinet.ownerIntClearSecretBtn
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "password",
												autoComplete: "off",
												value: vkToken,
												onChange: (e) => setVkToken(e.target.value),
												placeholder: ownerIntStatus.messengers.vk.configured ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-[11px] font-medium text-muted-foreground truncate",
														children: t.cabinet.ownerIntVkConfirm
													}), ownerIntStatus.messengers.vk.hasConfirmationCode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: ownerIntSaving,
														onClick: () => handleClearOwnerBotSecret({ vk: { clearConfirmationCode: true } }),
														className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer shrink-0",
														children: t.cabinet.ownerIntClearSecretBtn
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "password",
													autoComplete: "off",
													value: vkConfirmCode,
													onChange: (e) => setVkConfirmCode(e.target.value),
													placeholder: ownerIntStatus.messengers.vk.hasConfirmationCode ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
													className: "text-xs font-mono"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-[11px] font-medium text-muted-foreground truncate",
														children: t.cabinet.ownerIntVkSecret
													}), ownerIntStatus.messengers.vk.hasCallbackSecret && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: ownerIntSaving,
														onClick: () => handleClearOwnerBotSecret({ vk: { clearCallbackSecret: true } }),
														className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer shrink-0",
														children: t.cabinet.ownerIntClearSecretBtn
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													type: "password",
													autoComplete: "off",
													value: vkCallbackSecret,
													onChange: (e) => setVkCallbackSecret(e.target.value),
													placeholder: ownerIntStatus.messengers.vk.hasCallbackSecret ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
													className: "text-xs font-mono"
												})]
											})]
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: ownerIntSaving,
								className: "whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), ownerIntSaving ? t.cabinet.ownerIntSavingBtn : t.cabinet.ownerIntSaveBotsBtn]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border bg-muted/20 p-4 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 text-xs font-semibold text-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-3.5 w-3.5 text-brand shrink-0" }), t.cabinet.ownerIntWebhookSyncTitle]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-muted-foreground",
									children: t.cabinet.ownerIntWebhookSyncHint
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "url",
										value: webhookBaseUrl,
										onChange: (e) => setWebhookBaseUrl(e.target.value),
										placeholder: "https://portal.example.ru",
										className: "text-xs font-mono flex-1"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										disabled: ownerSyncingWebhooks,
										onClick: handleSyncWebhooks,
										className: "shrink-0 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), t.cabinet.ownerIntSyncWebhooksBtn]
									})]
								}),
								webhookSyncResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1",
									children: Object.entries(webhookSyncResult).map(([prov, res]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-border bg-background/60 px-3 py-2 text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-mono font-bold uppercase text-foreground",
											children: [
												prov,
												": ",
												res.ok ? "OK" : "—"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-muted-foreground break-words mt-0.5",
											children: res.detail
										})]
									}, prov))
								})
							]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveOwnerEmail,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-muted-foreground",
										children: t.cabinet.ownerIntEmailProviderLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${ownerIntStatus.email.configured ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`,
										children: ownerIntStatus.email.configured ? ownerIntStatus.email.activeProvider.toUpperCase() : t.cabinet.ownerIntNotConfigured
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
									value: emailPreferredProvider,
									onChange: (e) => setEmailPreferredProvider(e.target.value),
									className: "text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "auto",
											children: t.cabinet.ownerIntEmailProviderAuto
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "brevo",
											children: t.cabinet.ownerIntEmailProviderBrevo
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "resend",
											children: t.cabinet.ownerIntEmailProviderResend
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "smtp",
											children: t.cabinet.ownerIntEmailProviderSmtp
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-muted-foreground",
									children: t.cabinet.ownerIntSmtpFrom
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "text",
									value: smtpFrom,
									onChange: (e) => setSmtpFrom(e.target.value),
									placeholder: "PlaceFest <noreply@placefest.ru>",
									className: "text-xs font-mono"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-3 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-muted-foreground",
											children: t.cabinet.ownerIntBrevoKey
										}), ownerIntStatus.email.hasBrevoKey && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: ownerIntSaving,
											onClick: () => handleClearOwnerEmailSecret("clearBrevoKey"),
											className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
											children: t.cabinet.ownerIntClearSecretBtn
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "password",
										autoComplete: "off",
										value: brevoKey,
										onChange: (e) => setBrevoKey(e.target.value),
										placeholder: ownerIntStatus.email.hasBrevoKey ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
										className: "text-xs font-mono"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-muted-foreground",
											children: t.cabinet.ownerIntResendKey
										}), ownerIntStatus.email.hasResendKey && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: ownerIntSaving,
											onClick: () => handleClearOwnerEmailSecret("clearResendKey"),
											className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
											children: t.cabinet.ownerIntClearSecretBtn
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "password",
										autoComplete: "off",
										value: resendKey,
										onChange: (e) => setResendKey(e.target.value),
										placeholder: ownerIntStatus.email.hasResendKey ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
										className: "text-xs font-mono"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-muted-foreground",
										children: t.cabinet.ownerIntSmtpReplyTo
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "email",
										value: smtpReplyTo,
										onChange: (e) => setSmtpReplyTo(e.target.value),
										placeholder: "support@placefest.ru",
										className: "text-xs font-mono"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border bg-muted/25 p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-4 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2 space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-muted-foreground",
											children: t.cabinet.ownerIntSmtpHost
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "text",
											value: smtpHost,
											onChange: (e) => setSmtpHost(e.target.value),
											placeholder: "smtp.yandex.ru",
											className: "text-xs font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-muted-foreground",
											children: t.cabinet.ownerIntSmtpPort
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											min: 1,
											max: 65535,
											value: smtpPort,
											onChange: (e) => setSmtpPort(e.target.value),
											className: "text-xs font-mono"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-end pb-2",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: smtpSecure,
												onChange: (e) => setSmtpSecure(e.target.checked),
												className: "h-4 w-4 accent-primary rounded"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.cabinet.ownerIntSmtpSecure })]
										})
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-medium text-muted-foreground",
										children: t.cabinet.ownerIntSmtpUser
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										value: smtpUser,
										onChange: (e) => setSmtpUser(e.target.value),
										placeholder: "noreply@yourdomain.ru",
										className: "text-xs font-mono"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-muted-foreground",
											children: t.cabinet.ownerIntSmtpPass
										}), ownerIntStatus.email.hasSmtpPass && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: ownerIntSaving,
											onClick: () => handleClearOwnerEmailSecret("clearSmtpPass"),
											className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
											children: t.cabinet.ownerIntClearSecretBtn
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "password",
										autoComplete: "off",
										value: smtpPass,
										onChange: (e) => setSmtpPass(e.target.value),
										placeholder: ownerIntStatus.email.hasSmtpPass ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
										className: "text-xs font-mono"
									})]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border bg-muted/25 p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-semibold text-foreground",
										children: t.cabinet.ownerIntImapSectionTitle
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${ownerIntStatus.email.imapConfigured ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`,
										children: ownerIntStatus.email.imapConfigured ? t.cabinet.ownerIntImapActive : t.cabinet.ownerIntImapInactive
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-muted-foreground",
									children: t.cabinet.ownerIntImapSectionHint
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: imapSaveSent,
										onChange: (e) => setImapSaveSent(e.target.checked),
										className: "h-4 w-4 accent-primary rounded"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.cabinet.ownerIntImapSaveSent })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-4 gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "sm:col-span-2 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-medium text-muted-foreground",
												children: t.cabinet.ownerIntImapHost
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "text",
												value: imapHost,
												onChange: (e) => setImapHost(e.target.value),
												placeholder: ownerIntStatus.email.imapEffectiveHost || "imap.yandex.ru",
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-medium text-muted-foreground",
												children: t.cabinet.ownerIntImapPort
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "number",
												min: 1,
												max: 65535,
												value: imapPort,
												onChange: (e) => setImapPort(e.target.value),
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex items-end pb-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: imapSecure,
													onChange: (e) => setImapSecure(e.target.checked),
													className: "h-4 w-4 accent-primary rounded"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.cabinet.ownerIntImapSecure })]
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-3 gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-medium text-muted-foreground",
												children: t.cabinet.ownerIntImapUser
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "text",
												value: imapUser,
												onChange: (e) => setImapUser(e.target.value),
												placeholder: ownerIntStatus.email.smtpUser || "noreply@yourdomain.ru",
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-medium text-muted-foreground",
													children: t.cabinet.ownerIntImapPass
												}), ownerIntStatus.email.hasImapPass && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: ownerIntSaving,
													onClick: () => handleClearOwnerEmailSecret("clearImapPass"),
													className: "text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
													children: t.cabinet.ownerIntClearSecretBtn
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "password",
												autoComplete: "off",
												value: imapPass,
												onChange: (e) => setImapPass(e.target.value),
												placeholder: ownerIntStatus.email.hasImapPass ? t.cabinet.ownerIntSecretSavedHint : t.cabinet.ownerIntEnterTokenPlaceholder,
												className: "text-xs font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-medium text-muted-foreground",
												children: t.cabinet.ownerIntImapFolder
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												type: "text",
												value: imapSentFolder,
												onChange: (e) => setImapSentFolder(e.target.value),
												placeholder: "Sent",
												className: "text-xs font-mono"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1 pt-1 border-t border-border/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-muted-foreground",
											children: t.cabinet.ownerIntArchiveBcc
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "text",
											value: smtpArchiveBcc,
											onChange: (e) => setSmtpArchiveBcc(e.target.value),
											placeholder: "archive@yourdomain.ru",
											className: "text-xs font-mono"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-muted-foreground",
											children: t.cabinet.ownerIntArchiveBccHint
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: ownerIntSaving,
								className: "whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), ownerIntSaving ? t.cabinet.ownerIntSavingBtn : t.cabinet.ownerIntSaveEmailBtn]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border bg-muted/20 p-4 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-xs font-semibold text-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3.5 w-3.5 text-brand shrink-0" }), t.cabinet.ownerIntTestEmailTitle]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "email",
									value: testEmailTo,
									onChange: (e) => setTestEmailTo(e.target.value),
									placeholder: user.email,
									className: "text-xs font-mono flex-1"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									variant: "outline",
									disabled: ownerTestingEmail || !ownerIntStatus.email.configured,
									onClick: handleSendOwnerTestEmail,
									className: "shrink-0 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), t.cabinet.ownerIntTestEmailBtn]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border bg-muted/15 p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-semibold text-foreground",
									children: t.cabinet.ownerIntLogsTitle
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-muted-foreground mt-0.5",
									children: t.cabinet.ownerIntLogsDesc
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									variant: "outline",
									size: "sm",
									disabled: emailLogsLoading,
									onClick: () => void loadOwnerEmailLogs(),
									className: "shrink-0 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `h-3.5 w-3.5 ${emailLogsLoading ? "animate-spin" : ""}` }), t.cabinet.ownerIntLogsRefresh]
								})]
							}), emailLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: t.cabinet.ownerIntLogsEmpty
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
										className: "px-0 pr-3 text-[11px]",
										children: t.cabinet.ownerIntLogColDate
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
										className: "px-0 pr-3 text-[11px]",
										children: t.cabinet.ownerIntLogColTo
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
										className: "px-0 pr-3 text-[11px]",
										children: t.cabinet.ownerIntLogColSubject
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
										className: "px-0 pr-3 text-[11px]",
										children: t.cabinet.ownerIntLogColStatus
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
										className: "px-0 text-[11px] text-right",
										children: t.cabinet.ownerIntLogColImap
									})
								] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableBody, { children: emailLogs.map((log) => {
									const statusBadgeClass = log.delivery_status === "sent" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : log.delivery_status === "failed" ? "bg-red-500/15 text-red-700 dark:text-red-400" : "bg-muted text-muted-foreground";
									const statusLabel = log.delivery_status === "sent" ? t.cabinet.ownerIntLogStatusSent : log.delivery_status === "failed" ? t.cabinet.ownerIntLogStatusFailed : log.delivery_status === "not_configured" ? t.cabinet.ownerIntLogStatusSkipped : t.cabinet.ownerIntLogStatusQueued;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
											className: "px-0 pr-3 text-[11px] font-mono text-muted-foreground whitespace-nowrap",
											children: (log.sent_at || "").slice(0, 16).replace("T", " ")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
											className: "px-0 pr-3 text-xs font-mono text-foreground whitespace-nowrap",
											children: log.recipient_email
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
											className: "px-0 pr-3 text-xs text-foreground min-w-[160px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: log.subject }), log.delivery_error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] text-red-600 dark:text-red-400 break-words mt-0.5",
												children: log.delivery_error
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
											className: "px-0 pr-3 text-[11px] whitespace-nowrap",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `inline-flex items-center px-2 py-0.5 rounded-full font-semibold ${statusBadgeClass}`,
												children: [statusLabel, log.delivery_provider && log.delivery_provider !== "none" ? ` · ${log.delivery_provider.toUpperCase()}` : ""]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
											className: "px-0 text-[11px] text-right whitespace-nowrap text-muted-foreground",
											children: log.imap_saved ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-emerald-700 dark:text-emerald-400 font-semibold",
												children: t.cabinet.ownerIntLogImapSaved
											}) : "—"
										})
									] }, log.id);
								}) })] })
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				variant: "framed",
				className: "p-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "h-4 w-4 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-bold text-foreground",
							children: t.cabinet.rolesTitle
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-muted-foreground",
						children: t.cabinet.rolesDesc
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Table, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
								className: "px-0 pr-4",
								children: t.cabinet.colScope
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
								className: "px-0 pr-4",
								children: t.cabinet.colRole
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
								className: "px-0 pr-4",
								children: t.cabinet.colEvent
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableHead, {
								className: "px-0 text-right",
								children: t.cabinet.colAction
							})
						] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableBody, { children: [
							roles?.globalRoles.map((gr, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 text-xs font-mono text-muted-foreground",
									children: t.cabinet.scopePortal
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 font-semibold text-foreground",
									children: getRoleLabel(gr.role_code, gr.name_ru)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 text-muted-foreground",
									children: t.cabinet.allEvents
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 text-right text-xs",
									children: gr.role_code === "owner" && onOpenAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: onOpenAdmin,
										className: "font-semibold text-brand hover:underline cursor-pointer",
										children: t.cabinet.openAdmin
									}) : gr.role_code === "organizer" || gr.role_code === "event_admin" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onOpenOrganizer(0),
										className: "font-semibold text-brand hover:underline cursor-pointer",
										children: t.cabinet.openOrganizer
									}) : gr.role_code === "judge" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onOpenJudging(0),
										className: "font-semibold text-brand hover:underline cursor-pointer",
										children: t.cabinet.openJudging
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted-foreground",
										children: t.cabinet.global
									})
								})
							] }, `g-${idx}`)),
							roles?.eventRoles.map((er, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 text-xs font-mono text-muted-foreground",
									children: t.cabinet.scopeStaff
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 font-semibold text-brand",
									children: getRoleLabel(er.role_code, er.name_ru)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 text-foreground",
									children: er.event_title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 text-right",
									children: er.role_code === "event_admin" || er.role_code === "organizer" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onOpenOrganizer(er.event_id),
										className: "text-xs font-semibold text-brand hover:underline cursor-pointer",
										children: t.cabinet.openOrganizer
									}) : er.role_code === "judge" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onOpenJudging(er.event_id),
										className: "text-xs font-semibold text-brand hover:underline cursor-pointer",
										children: t.cabinet.openJudging
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onSelectEvent(er.event_id),
										className: "text-xs font-semibold text-muted-foreground hover:underline cursor-pointer",
										children: t.cabinet.viewEvent
									})
								})
							] }, `e-${idx}`)),
							roles?.participationRoles.map((pr, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableRow, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 text-xs font-mono text-muted-foreground",
									children: t.cabinet.scopePart
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 pr-4 font-semibold text-emerald-700 dark:text-emerald-400",
									children: getRoleLabel(pr.role_code, pr.name_ru)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TableCell, {
									className: "px-0 pr-4 text-foreground",
									children: [pr.event_title, pr.team_name ? ` · ${t.cabinet.teamQuote} «${pr.team_name}»` : ""]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableCell, {
									className: "px-0 text-right",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onSelectEvent(pr.event_id),
										className: "text-xs font-semibold text-brand hover:underline cursor-pointer",
										children: t.cabinet.eventCard
									})
								})
							] }, `p-${idx}`))
						] })] })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "font-display text-base font-bold text-foreground",
					children: [
						t.cabinet.myAppsTitle,
						" (",
						applications.length,
						")"
					]
				}), applications.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted-foreground",
					children: t.cabinet.noApps
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 divide-y divide-border",
					children: applications.map((app) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted-foreground",
								children: [
									getFormatLabel(app.event_format || ""),
									" ·",
									" ",
									getCityName({
										city_name: app.city_name,
										city_name_en: app.city_name_en
									}),
									" ·",
									" ",
									formatDate(app.start_date)
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => onSelectEvent(app.event_id),
								className: "mt-0.5 text-left text-sm font-bold text-foreground hover:text-brand cursor-pointer",
								children: app.event_title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 text-xs text-muted-foreground",
								children: [
									t.cabinet.appNum,
									app.id,
									app.stage_title ? ` · ${t.cabinet.stageLabel} «${app.stage_title}»` : "",
									app.team_name ? ` · ${t.cabinet.teamLabel} «${app.team_name}»` : "",
									app.is_captain ? ` · ${t.cabinet.captainBadge}` : ""
								]
							}),
							app.event_status === "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 text-xs font-semibold text-red-700 dark:text-red-400",
								children: [t.cabinet.eventCancelledBadge, app.event_cancel_reason ? ` — ${app.event_cancel_reason}` : ""]
							}),
							app.event_status !== "cancelled" && app.stage_status === "cancelled" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300",
								children: [t.cabinet.stageCancelledBadge, app.stage_cancel_reason ? ` — ${app.stage_cancel_reason}` : ""]
							}),
							app.rejection_reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 text-xs text-red-700 dark:text-red-400",
								children: [
									t.cabinet.rejectionReason,
									" ",
									app.rejection_reason
								]
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-xs font-bold ${app.status === "accepted" ? "text-emerald-700 dark:text-emerald-400" : app.status === "rejected" ? "text-red-700 dark:text-red-400" : app.status === "submitted" ? "text-brand" : "text-muted-foreground"}`,
								children: getAppStatusLabel(app.status)
							}), app.status === "draft" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								size: "sm",
								onClick: () => handleSubmitDraft(app.id),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), t.cabinet.submitDraftBtn]
							})]
						})]
					}, app.id))
				})]
			}),
			Object.values(teamDetails).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "font-display text-base font-bold text-foreground flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4 text-brand" }), t.cabinet.teamsSection]
				}), Object.values(teamDetails).map((td) => {
					const isCaptain = td.team.captain_user_id === user.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						variant: "framed",
						className: "p-6 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono text-xs text-brand",
									children: isCaptain ? t.cabinet.youAreCaptain : t.cabinet.teamMember
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "mt-0.5 font-display text-lg font-bold text-foreground",
									children: td.team.name
								})] }), isCaptain ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-xs text-muted-foreground",
											children: t.cabinet.inviteLimitLabel
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											type: "number",
											min: 1,
											max: 20,
											value: inviteLimit,
											onChange: (e) => setInviteLimit(Number(e.target.value)),
											className: "w-16 min-h-[36px] px-2 py-1 text-xs font-mono"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											size: "sm",
											onClick: () => handleCreateInvite(td.team.event_id),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "h-3.5 w-3.5" }), t.cabinet.createInviteBtn]
										})
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "text",
										value: newTeamInput[td.team.id] || "",
										onChange: (e) => setNewTeamInput({
											...newTeamInput,
											[td.team.id]: e.target.value
										}),
										placeholder: t.cabinet.newTeamPlaceholder,
										className: "w-44 min-h-[36px] px-3 py-1 text-xs"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										variant: "outline",
										size: "sm",
										onClick: () => handleLeaveOrSwitchTeam(td.team.id, newTeamInput[td.team.id]),
										children: newTeamInput[td.team.id] ? t.cabinet.switchTeamBtn : t.cabinet.leaveTeamBtn
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-border",
								children: td.members.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between py-2.5 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-foreground",
										children: m.full_name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-2 text-xs text-muted-foreground",
										children: m.user_id === td.team.captain_user_id ? t.cabinet.roleCaptain : m.source === "invite" ? t.cabinet.roleByInvite : t.cabinet.roleDirect
									})] }), isCaptain && m.user_id !== user.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleKickMember(td.team.id, m.user_id),
										className: "inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), t.cabinet.kickBtn]
									})]
								}, m.id))
							}),
							isCaptain && td.invites.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-border pt-4 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-semibold text-foreground/85",
									children: t.cabinet.inviteLinksTitle
								}), td.invites.map((inv) => {
									const url = `${window.location.origin}/?invite=${inv.token}`;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 break-all font-mono text-foreground",
											children: [
												inv.token,
												" · ",
												t.cabinet.usedCount,
												" ",
												inv.used_count,
												"/",
												inv.usage_limit,
												" ·",
												" ",
												t.cabinet.until,
												" ",
												formatDate(inv.expires_at)
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												navigator.clipboard?.writeText(url);
												setFeedback(`${t.cabinet.msgLinkCopied} ${url}`);
											},
											className: "shrink-0 inline-flex items-center gap-1 font-semibold text-brand hover:underline cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), t.cabinet.copyLink]
										})]
									}, inv.id);
								})]
							})
						]
					}, td.team.id);
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				className: "p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4 text-brand" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-bold text-foreground",
						children: t.cabinet.emailLogTitle
					})]
				}), notifications.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted-foreground",
					children: t.cabinet.noNotifications
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 divide-y divide-border",
					children: notifications.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-semibold text-foreground flex items-center gap-1.5 min-w-0 break-words",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" }),
									n.channel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground",
										children: n.channel
									}),
									n.subject
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "shrink-0 text-xs font-mono text-muted-foreground tabular-nums",
								children: n.sent_at.slice(0, 16).replace("T", " ")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-muted-foreground whitespace-pre-line break-words",
							children: n.body
						})]
					}, n.id))
				})]
			})
		]
	});
};
export { CabinetView };
