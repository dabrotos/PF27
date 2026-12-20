// src/lib/formScenarios.ts
function parseFieldOptions(optionsJson) {
	if (!optionsJson) return [];
	try {
		const parsed = JSON.parse(optionsJson);
		return Array.isArray(parsed) ? parsed.map(String) : [];
	} catch {
		return [];
	}
}
function parseValidationRule(ruleJson) {
	if (!ruleJson) return {};
	try {
		const parsed = JSON.parse(ruleJson);
		return parsed && typeof parsed === "object" ? parsed : {};
	} catch {
		return {};
	}
}
function matchesConditionValue(parentVal, expected, parentType) {
	const allowed = expected.split("||").map((s) => s.trim()).filter(Boolean);
	if (allowed.length === 0) return parentVal === expected;
	if (parentType === "multiselect") {
		const selected = parentVal.split(",").map((s) => s.trim()).filter(Boolean);
		return allowed.some((a) => selected.includes(a));
	}
	return allowed.includes(parentVal);
}
function isFieldVisible(field, fieldByKey, valueByKey, visited = /* @__PURE__ */ new Set()) {
	if (!field.depends_on_key) return true;
	if (visited.has(field.field_key)) return false;
	visited.add(field.field_key);
	const parent = fieldByKey.get(field.depends_on_key);
	if (parent && !isFieldVisible(parent, fieldByKey, valueByKey, visited)) return false;
	const parentVal = valueByKey[field.depends_on_key] ?? "";
	if (field.depends_on_value !== null && field.depends_on_value !== "") return matchesConditionValue(parentVal, field.depends_on_value, parent?.type);
	return parentVal !== "";
}
export { parseFieldOptions as n, parseValidationRule as r, isFieldVisible as t };
