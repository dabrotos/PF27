import {dbAll} from './db.ts';

export interface FormFieldRow {
  id: number;
  event_id: number;
  field_key: string;
  type:
    | 'text'
    | 'number'
    | 'select'
    | 'multiselect'
    | 'date'
    | 'phone'
    | 'license_plate'
    | 'checkbox'
    | 'radio';
  label: string;
  required: number;
  validation_rule: string | null;
  options_json: string | null;
  field_order: number;
  depends_on_key: string | null;
  depends_on_value: string | null;
}

export interface ValidationRule {
  min?: number;
  max?: number;
  regex?: string;
  dateMin?: string;
  dateMax?: string;
  countryIso?: string;
}

export interface FieldValidationError {
  fieldId: number;
  fieldKey: string;
  label: string;
  message: string;
}

function matchesConditionValue(parentVal: string, expected: string, parentType?: string): boolean {
  const allowed = expected
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.length === 0) return parentVal === expected;
  if (parentType === 'multiselect') {
    const selected = parentVal.split(',').map((s) => s.trim()).filter(Boolean);
    return allowed.some((a) => selected.includes(a));
  }
  return allowed.includes(parentVal);
}

function isFormFieldVisible(
  field: FormFieldRow,
  fieldByKey: Map<string, FormFieldRow>,
  valueByKey: Record<string, string>,
  visited = new Set<string>(),
): boolean {
  if (!field.depends_on_key) return true;
  if (visited.has(field.field_key)) return false;
  visited.add(field.field_key);

  const parent = fieldByKey.get(field.depends_on_key);
  if (parent && !isFormFieldVisible(parent, fieldByKey, valueByKey, visited)) {
    return false;
  }
  const parentVal = valueByKey[field.depends_on_key] ?? '';
  if (field.depends_on_value !== null && field.depends_on_value !== '') {
    return matchesConditionValue(parentVal, field.depends_on_value, parent?.type);
  }
  return parentVal !== '';
}

export function isSafeRegexPattern(
  pattern: unknown,
): {ok: true; regex: RegExp} | {ok: false; message: string} {
  if (typeof pattern !== 'string') {
    return {ok: false, message: 'Регулярное выражение должно быть строкой'};
  }
  const trimmed = pattern.trim();
  if (!trimmed) {
    return {ok: false, message: 'Регулярное выражение не может быть пустым'};
  }
  if (trimmed.length > 200) {
    return {ok: false, message: 'Регулярное выражение слишком длинное (максимум 200 символов)'};
  }
  // Reject nested quantifiers / catastrophic backtracking patterns and backreferences in loops
  if (
    /\((?:[^()\\]|\\.)*(?:[*+]|\{\d*,\d*\})(?:[^()\\]|\\.)*\)\s*(?:[*+?{])/.test(trimmed) ||
    /(?:\*\*|\+\+|\+\*|\*\+|\}\s*[*+{])/.test(trimmed) ||
    /\((?:[^()\\]|\\.)*\|(?:[^()\\]|\\.)*\)\s*(?:[*+]|\{\d*,\d*\})/.test(trimmed) ||
    /\\[1-9]/.test(trimmed)
  ) {
    return {
      ok: false,
      message: 'Слишком сложное регулярное выражение (возможен ReDoS при проверке)',
    };
  }
  try {
    return {ok: true, regex: new RegExp(trimmed)};
  } catch {
    return {ok: false, message: 'Некорректный синтаксис регулярного выражения'};
  }
}

export async function validateApplicationValues(
  eventId: number,
  valuesByFieldId: Record<string, string>,
  isDraft: boolean,
): Promise<FieldValidationError[]> {
  const fields = await dbAll<FormFieldRow>(
    `SELECT * FROM form_fields WHERE event_id = ? ORDER BY field_order ASC, id ASC`,
    eventId,
  );

  const valueByKey: Record<string, string> = {};
  const fieldByKey = new Map<string, FormFieldRow>();
  for (const field of fields) {
    valueByKey[field.field_key] = (valuesByFieldId[String(field.id)] ?? '').trim();
    fieldByKey.set(field.field_key, field);
  }

  let cachedPhoneCodes: Array<{code: string; min_digits: number; max_digits: number}> | null = null;
  let cachedFormats: Array<{regex: string; example: string; iso: string}> | null = null;

  const errors: FieldValidationError[] = [];

  for (const field of fields) {
    if (!isFormFieldVisible(field, fieldByKey, valueByKey)) {
      continue;
    }

    const raw = (valuesByFieldId[String(field.id)] ?? '').trim();
    let rule: ValidationRule = {};
    if (field.validation_rule) {
      try {
        rule = JSON.parse(field.validation_rule) as ValidationRule;
      } catch {
        rule = {};
      }
    }

    if (!isDraft && field.required && (!raw || (field.type === 'checkbox' && raw !== 'true'))) {
      errors.push({
        fieldId: field.id,
        fieldKey: field.field_key,
        label: field.label,
        message: `Поле «${field.label}» обязательно для заполнения`,
      });
      continue;
    }

    if (!raw) continue;

    if (raw.length > 5000) {
      errors.push({
        fieldId: field.id,
        fieldKey: field.field_key,
        label: field.label,
        message: `Поле «${field.label}» превышает максимальную длину (5000 символов)`,
      });
      continue;
    }

    if (field.type === 'number') {
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Поле «${field.label}» должно быть числом`,
        });
        continue;
      }
      if (rule.min !== undefined && num < rule.min) {
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Значение «${field.label}» должно быть не меньше ${rule.min}`,
        });
      }
      if (rule.max !== undefined && num > rule.max) {
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Значение «${field.label}» должно быть не больше ${rule.max}`,
        });
      }
    }

    if (field.type === 'date') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Некорректная дата в поле «${field.label}»`,
        });
        continue;
      }
      if (rule.dateMin && raw < rule.dateMin) {
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Дата в поле «${field.label}» не может быть раньше ${rule.dateMin}`,
        });
      }
      if (rule.dateMax && raw > rule.dateMax) {
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Дата в поле «${field.label}» не может быть позже ${rule.dateMax}`,
        });
      }
    }

    if (field.type === 'phone') {
      const digits = raw.replace(/\D/g, '');
      if (!cachedPhoneCodes) {
        cachedPhoneCodes = await dbAll<{code: string; min_digits: number; max_digits: number}>(
          `SELECT code, min_digits, max_digits FROM phone_codes`,
        );
      }
      const matched = cachedPhoneCodes.find((pc) => raw.startsWith(pc.code));
      if (!matched) {
        if (digits.length < 10 || digits.length > 15) {
          errors.push({
            fieldId: field.id,
            fieldKey: field.field_key,
            label: field.label,
            message: `Укажите телефон с кодом страны (10–15 цифр), например +79991234567`,
          });
        }
      } else if (
        digits.length < matched.min_digits ||
        digits.length > matched.max_digits
      ) {
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Для кода ${matched.code} требуется от ${matched.min_digits} до ${matched.max_digits} цифр`,
        });
      }
    }

    if (field.type === 'license_plate') {
      const normalized = raw.toUpperCase().replace(/\s+/g, '');
      if (!cachedFormats) {
        cachedFormats = await dbAll<{regex: string; example: string; iso: string}>(
          `SELECT lpf.regex, lpf.example, c.iso
           FROM license_plate_formats lpf
           JOIN countries c ON c.id = lpf.country_id`,
        );
      }

      const targetFormats = rule.countryIso
        ? cachedFormats.filter((f) => f.iso === rule.countryIso)
        : cachedFormats;

      const isValidPlate = targetFormats.some((f) => {
        try {
          return new RegExp(f.regex, 'i').test(normalized);
        } catch {
          return false;
        }
      });

      if (!isValidPlate) {
        const examples = targetFormats.map((f) => f.example).join(', ');
        errors.push({
          fieldId: field.id,
          fieldKey: field.field_key,
          label: field.label,
          message: `Неверный формат госномера (пример: ${examples || 'А123ВС777'})`,
        });
      }
    }

    if (field.type === 'text' && rule.regex) {
      const regexCheck = isSafeRegexPattern(rule.regex);
      if (regexCheck.ok) {
        if (!regexCheck.regex.test(raw)) {
          errors.push({
            fieldId: field.id,
            fieldKey: field.field_key,
            label: field.label,
            message: `Поле «${field.label}» не соответствует формату`,
          });
        }
      }
    }
  }

  return errors;
}
