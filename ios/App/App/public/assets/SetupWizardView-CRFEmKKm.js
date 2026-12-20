import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { Et as CircleCheck, N as Rocket, O as Server, T as ShieldCheck, Y as LoaderCircle, dt as Eye, et as KeyRound, ft as EyeOff, ht as Database, q as Lock } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { M as useLanguage, O as Button, P as apiRequest, b as Input } from "./index-QR6csA99.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/SetupWizardView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function SetupWizardView({ status, onInstalled, onBackToPortal }) {
	const { t, lang } = useLanguage();
	const [host, setHost] = (0, import_react.useState)("localhost");
	const [port, setPort] = (0, import_react.useState)("5432");
	const [database, setDatabase] = (0, import_react.useState)("");
	const [user, setUser] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [ssl, setSsl] = (0, import_react.useState)(false);
	const [showDbPassword, setShowDbPassword] = (0, import_react.useState)(false);
	const [ownerName, setOwnerName] = (0, import_react.useState)("PlaceFest Admin");
	const [ownerEmail, setOwnerEmail] = (0, import_react.useState)("");
	const [ownerPassword, setOwnerPassword] = (0, import_react.useState)("");
	const [showOwnerPassword, setShowOwnerPassword] = (0, import_react.useState)(false);
	const [includeDemo, setIncludeDemo] = (0, import_react.useState)(true);
	const [testing, setTesting] = (0, import_react.useState)(false);
	const [testResult, setTestResult] = (0, import_react.useState)(null);
	const [installing, setInstalling] = (0, import_react.useState)(false);
	const [installError, setInstallError] = (0, import_react.useState)(null);
	if (status.locked) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mx-auto max-w-xl py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-8 backdrop-blur-2xl text-center space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-7 w-7" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl font-bold tracking-tight",
						children: t.setup.lockedTitle
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground leading-relaxed",
						children: t.setup.lockedDesc
					})]
				}),
				onBackToPortal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					onClick: onBackToPortal,
					className: "rounded-full px-6",
					children: t.setup.backToPortal
				})
			]
		})
	});
	const handleTestDb = async () => {
		setTesting(true);
		setTestResult(null);
		setInstallError(null);
		try {
			const res = await apiRequest("/setup/test-db", {
				method: "POST",
				body: JSON.stringify({
					host,
					port: Number(port || 5432),
					database,
					user,
					password,
					ssl
				})
			});
			const shortVersion = res.version.split(" on ")[0] || res.version;
			setTestResult({
				ok: true,
				hasExistingTables: res.hasExistingTables,
				message: `${shortVersion} · DB «${res.databaseName}»`
			});
		} catch (err) {
			setTestResult({
				ok: false,
				message: err instanceof Error ? err.message : lang === "en" ? "Database connection failed" : "Не удалось подключиться к базе данных"
			});
		} finally {
			setTesting(false);
		}
	};
	const handleInstall = async (e) => {
		e.preventDefault();
		setInstallError(null);
		setInstalling(true);
		try {
			const res = await apiRequest("/setup/install", {
				method: "POST",
				body: JSON.stringify({
					host,
					port: Number(port || 5432),
					database,
					user,
					password,
					ssl,
					ownerName,
					ownerEmail,
					ownerPassword,
					includeDemo
				})
			});
			onInstalled(res.token, res.user);
		} catch (err) {
			setInstallError(err instanceof Error ? err.message : lang === "en" ? "Database installation failed" : "Ошибка во время установки базы данных");
		} finally {
			setInstalling(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-3xl py-4 sm:py-8 space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-6 sm:p-8 backdrop-blur-2xl",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: "/logo.png",
						alt: "PlaceFest",
						className: "h-12 w-12 rounded-2xl object-cover bg-white shadow-sm"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-2xl sm:text-3xl font-extrabold tracking-tight",
								children: t.setup.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "rounded-md bg-[#FF5F00]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FF5F00]",
								children: "PostgreSQL 14.15"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-muted-foreground",
							children: t.setup.subtitle
						})]
					})]
				}), !status.setupRequired && onBackToPortal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					variant: "outline",
					size: "sm",
					className: "rounded-full",
					onClick: onBackToPortal,
					children: t.setup.returnPortal
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleInstall,
			className: "space-y-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-6 sm:p-8 backdrop-blur-2xl space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 border-b border-black/10 dark:border-white/15 pb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF5F00]/15 text-[#FF5F00]",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, { className: "h-5 w-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-bold",
							children: t.setup.step1Title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: t.setup.step1Desc
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-4 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-3 space-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "text-xs font-semibold text-foreground/85 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "h-3.5 w-3.5 text-[#FF5F00]" }), t.setup.hostLabel]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: host,
									onChange: (e) => setHost(e.target.value),
									placeholder: "localhost",
									required: true
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-muted-foreground",
									children: t.setup.hostHint
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-xs font-semibold text-foreground/85",
								children: t.setup.portLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "number",
								min: 1,
								max: 65535,
								value: port,
								onChange: (e) => setPort(e.target.value),
								placeholder: "5432",
								required: true
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-xs font-semibold text-foreground/85",
								children: t.setup.dbLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: database,
								onChange: (e) => setDatabase(e.target.value),
								placeholder: "a123456_placefest",
								required: true
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-xs font-semibold text-foreground/85",
								children: t.setup.userLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: user,
								onChange: (e) => setUser(e.target.value),
								placeholder: "a123456_user",
								required: true
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-4 items-end",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-xs font-semibold text-foreground/85",
								children: t.setup.passLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: showDbPassword ? "text" : "password",
									value: password,
									onChange: (e) => setPassword(e.target.value),
									placeholder: t.setup.passPlaceholder,
									className: "pr-10"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setShowDbPassword((v) => !v),
									className: "absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer",
									children: showDbPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-4 w-4" })
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2.5 rounded-2xl border border-black/10 dark:border-white/20 bg-white/40 dark:bg-white/5 px-4 py-2.5 text-xs font-medium cursor-pointer select-none",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: ssl,
								onChange: (e) => setSsl(e.target.checked),
								className: "h-4 w-4 accent-[#FF5F00]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.setup.sslLabel })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "outline",
							onClick: handleTestDb,
							disabled: testing || !host.trim() || !database.trim() || !user.trim(),
							className: "rounded-full",
							children: testing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "mr-2 h-4 w-4 animate-spin" }), t.setup.testingBtn] }) : t.setup.testBtn
						}), testResult && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-medium ${testResult.ok ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30" : "bg-destructive/15 text-destructive border border-destructive/30"}`,
							children: [testResult.ok && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: testResult.message })]
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-6 sm:p-8 backdrop-blur-2xl space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 border-b border-black/10 dark:border-white/15 pb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF5F00]/15 text-[#FF5F00]",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-5 w-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-bold",
							children: t.setup.step2Title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: t.setup.step2Desc
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-3 gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-semibold text-foreground/85",
									children: t.setup.ownerName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: ownerName,
									onChange: (e) => setOwnerName(e.target.value),
									required: true
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-semibold text-foreground/85",
									children: t.setup.ownerEmail
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "email",
									value: ownerEmail,
									onChange: (e) => setOwnerEmail(e.target.value),
									placeholder: "admin@yourdomain.ru",
									required: true
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "text-xs font-semibold text-foreground/85 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-3.5 w-3.5 text-[#FF5F00]" }), t.setup.ownerPass]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: showOwnerPassword ? "text" : "password",
										minLength: 6,
										value: ownerPassword,
										onChange: (e) => setOwnerPassword(e.target.value),
										className: "pr-10",
										required: true
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowOwnerPassword((v) => !v),
										className: "absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer",
										children: showOwnerPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-4 w-4" })
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-start gap-3 rounded-2xl border border-black/10 dark:border-white/20 bg-white/40 dark:bg-white/5 p-4 text-xs cursor-pointer select-none",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: includeDemo,
							onChange: (e) => setIncludeDemo(e.target.checked),
							className: "mt-0.5 h-4 w-4 accent-[#FF5F00]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "font-semibold text-foreground",
							children: t.setup.includeDemoTitle
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-muted-foreground mt-0.5",
							children: t.setup.includeDemoDesc
						})] })]
					}),
					installError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-destructive/40 bg-destructive/15 px-4 py-3 text-xs font-medium text-destructive",
						children: installError
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-4 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-muted-foreground max-w-md",
							children: t.setup.footerHint
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							disabled: installing,
							className: "rounded-full px-7 py-5 text-sm font-bold shadow-lg",
							children: installing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "mr-2 h-4 w-4 animate-spin" }), t.setup.installingBtn] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rocket, { className: "mr-2 h-4 w-4" }), t.setup.installBtn] })
						})]
					})
				]
			})]
		})]
	});
}
export { SetupWizardView };
