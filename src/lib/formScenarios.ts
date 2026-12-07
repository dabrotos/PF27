import type {FormFieldItem} from '../types';

export interface FieldValidationRule {
  min?: number;
  max?: number;
  regex?: string;
  dateMin?: string;
  dateMax?: string;
  countryIso?: string;
}

export function parseFieldOptions(optionsJson: string | null): string[] {
  if (!optionsJson) return [];
  try {
    const parsed = JSON.parse(optionsJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function parseValidationRule(ruleJson: string | null): FieldValidationRule {
  if (!ruleJson) return {};
  try {
    const parsed = JSON.parse(ruleJson);
    return parsed && typeof parsed === 'object' ? (parsed as FieldValidationRule) : {};
  } catch {
    return {};
  }
}

export function matchesConditionValue(
  parentVal: string,
  expected: string,
  parentType?: FormFieldItem['type'],
): boolean {
  const allowed = expected
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.length === 0) return parentVal === expected;
  if (parentType === 'multiselect') {
    const selected = parentVal
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return allowed.some((a) => selected.includes(a));
  }
  return allowed.includes(parentVal);
}

export function isFieldVisible(
  field: FormFieldItem,
  fieldByKey: Map<string, FormFieldItem>,
  valueByKey: Record<string, string>,
  visited = new Set<string>(),
): boolean {
  if (!field.depends_on_key) return true;
  if (visited.has(field.field_key)) return false;
  visited.add(field.field_key);

  const parent = fieldByKey.get(field.depends_on_key);
  if (parent && !isFieldVisible(parent, fieldByKey, valueByKey, visited)) {
    return false;
  }
  const parentVal = valueByKey[field.depends_on_key] ?? '';
  if (field.depends_on_value !== null && field.depends_on_value !== '') {
    return matchesConditionValue(parentVal, field.depends_on_value, parent?.type);
  }
  return parentVal !== '';
}
