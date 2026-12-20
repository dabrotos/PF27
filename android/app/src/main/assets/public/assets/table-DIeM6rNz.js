import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { j as cn } from "./index-QR6csA99.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/ui/table.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var Table = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: "relative w-full overflow-x-auto",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("table", {
		ref,
		className: cn("w-full caption-bottom text-left text-sm", className),
		...props
	})
}));
Table.displayName = "Table";
var TableHeader = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
	ref,
	className: cn("bg-slate-900/5 dark:bg-white/8 border-b border-slate-900/10 dark:border-white/15 text-xs text-muted-foreground", className),
	...props
}));
TableHeader.displayName = "TableHeader";
var TableBody = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
	ref,
	className: cn("divide-y divide-slate-900/10 dark:divide-white/15 [&_tr:last-child]:border-0", className),
	...props
}));
TableBody.displayName = "TableBody";
var TableRow = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
	ref,
	className: cn("transition-colors hover:bg-white/40 dark:hover:bg-white/10", className),
	...props
}));
TableRow.displayName = "TableRow";
var TableHead = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
	ref,
	className: cn("px-5 py-3 text-left align-middle font-semibold text-muted-foreground", className),
	...props
}));
TableHead.displayName = "TableHead";
var TableCell = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
	ref,
	className: cn("px-5 py-3.5 align-middle", className),
	...props
}));
TableCell.displayName = "TableCell";
export { TableHeader as a, TableHead as i, TableBody as n, TableRow as o, TableCell as r, Table as t };
