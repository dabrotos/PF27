import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Car,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Copy,
  Eye,
  GitBranch,
  GripVertical,
  Hash,
  ListFilter,
  Phone,
  Plus,
  RotateCcw,
  Sliders,
  ToggleLeft,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest} from '../lib/api';
import {
  type FieldValidationRule,
  isFieldVisible,
  parseFieldOptions,
  parseValidationRule,
} from '../lib/formScenarios';
import type {
  DictionaryPhoneCode,
  DictionaryPlateFormat,
  EventItem,
  FormFieldItem,
} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Card} from './ui/card';
import {Input, Select} from './ui/input';

interface FormBuilderWorkspaceProps {
  eventDetail: EventItem;
  fields: FormFieldItem[];
  onReloadEvent: () => void;
  onFieldsLocalUpdate: (next: FormFieldItem[]) => void;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

type DragPayload =
  | {kind: 'palette'; fieldType: FormFieldItem['type']}
  | {kind: 'field'; fieldId: number};

interface DraftFieldState {
  id: number;
  label: string;
  type: FormFieldItem['type'];
  required: boolean;
  options: string[];
  validationRule: FieldValidationRule;
  dependsOnKey: string;
  dependsOnValue: string;
}

const FIELD_TYPES: FormFieldItem['type'][] = [
  'text',
  'number',
  'select',
  'multiselect',
  'radio',
  'checkbox',
  'date',
  'phone',
  'license_plate',
];

function getFieldIcon(type: FormFieldItem['type']) {
  switch (type) {
    case 'number':
      return Hash;
    case 'select':
      return ListFilter;
    case 'multiselect':
      return CheckSquare;
    case 'radio':
      return CircleDot;
    case 'checkbox':
      return ToggleLeft;
    case 'date':
      return Calendar;
    case 'phone':
      return Phone;
    case 'license_plate':
      return Car;
    default:
      return Type;
  }
}

function draftFromField(f: FormFieldItem): DraftFieldState {
  return {
    id: f.id,
    label: f.label,
    type: f.type,
    required: Boolean(f.required),
    options: parseFieldOptions(f.options_json),
    validationRule: parseValidationRule(f.validation_rule),
    dependsOnKey: f.depends_on_key || '',
    dependsOnValue: f.depends_on_value || '',
  };
}

function hasOptionsType(type: FormFieldItem['type']): boolean {
  return type === 'select' || type === 'multiselect' || type === 'radio';
}

export const FormBuilderWorkspace: React.FC<FormBuilderWorkspaceProps> = ({
  eventDetail,
  fields,
  onReloadEvent,
  onFieldsLocalUpdate,
  onFeedback,
  onError,
}) => {
  const {lang, t, getFieldTypeLabel} = useLanguage();

  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [expandedFieldId, setExpandedFieldId] = useState<number | null>(null);
  const [draft, setDraft] = useState<DraftFieldState | null>(null);
  const [saving, setSaving] = useState(false);

  // Live Interactive Preview state
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({});
  const [previewErrors, setPreviewErrors] = useState<Record<number, string>>({});
  const [previewChecked, setPreviewChecked] = useState<null | boolean>(null);
  const [phoneCodes, setPhoneCodes] = useState<DictionaryPhoneCode[]>([]);
  const [plateFormats, setPlateFormats] = useState<DictionaryPlateFormat[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<{items: DictionaryPhoneCode[]}>('/dictionaries/phone-codes'),
      apiRequest<{items: DictionaryPlateFormat[]}>('/dictionaries/plate-formats'),
    ])
      .then(([pc, pf]) => {
        setPhoneCodes(pc.items);
        setPlateFormats(pf.items);
      })
      .catch(() => {});
  }, []);

  // Keep draft synced if expanded field is deleted or event changes
  useEffect(() => {
    setExpandedFieldId(null);
    setDraft(null);
    setPreviewValues({});
    setPreviewErrors({});
    setPreviewChecked(null);
  }, [eventDetail.id]);

  useEffect(() => {
    if (expandedFieldId && !fields.some((f) => f.id === expandedFieldId)) {
      setExpandedFieldId(null);
      setDraft(null);
    }
  }, [fields, expandedFieldId]);

  const openEditorForField = async (field: FormFieldItem) => {
    if (expandedFieldId === field.id) {
      await commitDraftIfDirty();
      setExpandedFieldId(null);
      setDraft(null);
      return;
    }
    if (draft && draft.id !== field.id) {
      await commitDraftIfDirty();
    }
    setExpandedFieldId(field.id);
    setDraft(draftFromField(field));
  };

  const buildPatchPayload = (d: DraftFieldState) => {
    const cleanOptions = hasOptionsType(d.type)
      ? d.options.map((o) => o.trim()).filter(Boolean)
      : null;
    const rule: FieldValidationRule = {};
    if (d.type === 'number') {
      if (d.validationRule.min !== undefined && !Number.isNaN(d.validationRule.min)) {
        rule.min = d.validationRule.min;
      }
      if (d.validationRule.max !== undefined && !Number.isNaN(d.validationRule.max)) {
        rule.max = d.validationRule.max;
      }
    } else if (d.type === 'text' && d.validationRule.regex?.trim()) {
      rule.regex = d.validationRule.regex.trim();
    } else if (d.type === 'date') {
      if (d.validationRule.dateMin) rule.dateMin = d.validationRule.dateMin;
      if (d.validationRule.dateMax) rule.dateMax = d.validationRule.dateMax;
    } else if (d.type === 'license_plate' && d.validationRule.countryIso) {
      rule.countryIso = d.validationRule.countryIso;
    }

    return {
      type: d.type,
      label: d.label.trim() || getFieldTypeLabel(d.type),
      required: d.required,
      options: cleanOptions,
      validationRule: Object.keys(rule).length > 0 ? rule : null,
      dependsOnKey: d.dependsOnKey || null,
      dependsOnValue: d.dependsOnKey ? d.dependsOnValue || null : null,
    };
  };

  const commitDraftIfDirty = async (targetDraft?: DraftFieldState): Promise<boolean> => {
    const d = targetDraft || draft;
    if (!d) return true;
    const orig = fields.find((f) => f.id === d.id);
    if (!orig) return true;

    const origDraft = draftFromField(orig);
    if (JSON.stringify(origDraft) === JSON.stringify(d)) return true;

    setSaving(true);
    onError('');
    try {
      const payload = buildPatchPayload(d);
      const res = await apiRequest<{ok: boolean; items?: FormFieldItem[]}>(
        `/events/${eventDetail.id}/fields/${d.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        },
      );
      if (Array.isArray(res.items)) {
        onFieldsLocalUpdate(res.items);
      } else {
        onFieldsLocalUpdate(
          fields.map((f) =>
            f.id === d.id
              ? {
                  ...f,
                  type: d.type,
                  label: payload.label,
                  required: payload.required ? 1 : 0,
                  options_json: payload.options ? JSON.stringify(payload.options) : null,
                  validation_rule: payload.validationRule
                    ? JSON.stringify(payload.validationRule)
                    : null,
                  depends_on_key: payload.dependsOnKey,
                  depends_on_value: payload.dependsOnValue,
                }
              : f,
          ),
        );
      }
      onFeedback(t.organizer.msgFieldUpdated);
      return true;
    } catch (err) {
      onError(err instanceof ApiError ? err.message : t.organizer.errSave);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const insertPaletteFieldAt = async (
    fieldType: FormFieldItem['type'],
    insertIndex: number,
    branchMeta?: {
      label?: string;
      dependsOnKey?: string;
      dependsOnValue?: string;
      skipCommit?: boolean;
    },
  ) => {
    if (saving) return;
    if (!branchMeta?.skipCommit) {
      const committed = await commitDraftIfDirty();
      if (!committed) return;
    }
    setSaving(true);
    onError('');
    try {
      const defaultOptions = hasOptionsType(fieldType)
        ? lang === 'en'
          ? ['Option 1', 'Option 2']
          : ['Вариант 1', 'Вариант 2']
        : undefined;
      const res = await apiRequest<{id: number; items?: FormFieldItem[]}>(
        `/events/${eventDetail.id}/fields`,
        {
          method: 'POST',
          body: JSON.stringify({
            label: branchMeta?.label || getFieldTypeLabel(fieldType),
            type: fieldType,
            required: true,
            options: defaultOptions,
            fieldOrder: insertIndex + 1,
            dependsOnKey: branchMeta?.dependsOnKey,
            dependsOnValue: branchMeta?.dependsOnValue,
          }),
        },
      );
      const nextFields = Array.isArray(res.items)
        ? res.items
        : (await apiRequest<{fields: FormFieldItem[]}>(`/events/${eventDetail.id}`)).fields;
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

  const handleDuplicateField = async (f: FormFieldItem, index: number) => {
    if (saving) return;
    const committed = await commitDraftIfDirty();
    if (!committed) return;
    setSaving(true);
    onError('');
    try {
      const source = draft && draft.id === f.id ? buildPatchPayload(draft) : null;
      const options = source ? source.options ?? [] : parseFieldOptions(f.options_json);
      const rule = source ? source.validationRule ?? {} : parseValidationRule(f.validation_rule);
      const res = await apiRequest<{id: number; items?: FormFieldItem[]}>(
        `/events/${eventDetail.id}/fields`,
        {
          method: 'POST',
          body: JSON.stringify({
            label: `${source ? source.label : f.label} (${lang === 'en' ? 'copy' : 'копия'})`,
            type: source ? source.type : f.type,
            required: source ? source.required : Boolean(f.required),
            options: options.length > 0 ? options : undefined,
            validationRule: Object.keys(rule).length > 0 ? rule : undefined,
            fieldOrder: index + 2,
            dependsOnKey: (source ? source.dependsOnKey : f.depends_on_key) || undefined,
            dependsOnValue: (source ? source.dependsOnValue : f.depends_on_value) || undefined,
          }),
        },
      );
      const nextFields = Array.isArray(res.items)
        ? res.items
        : (await apiRequest<{fields: FormFieldItem[]}>(`/events/${eventDetail.id}`)).fields;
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

  const handleCreateBranchForOption = async (
    parentDraft: DraftFieldState,
    parentIndex: number,
    optionValue: string,
  ) => {
    const cleanOpt = optionValue.trim();
    if (!cleanOpt || saving) return;
    const ok = await commitDraftIfDirty(parentDraft);
    if (!ok) return;
    const parentField = fields.find((f) => f.id === parentDraft.id);
    if (!parentField) return;
    await insertPaletteFieldAt('select', parentIndex + 1, {
      label: `${t.organizer.newBranchDefaultLabel} (${cleanOpt})`,
      dependsOnKey: parentField.field_key,
      dependsOnValue: cleanOpt,
      skipCommit: true,
    });
  };

  const persistFieldOrder = async (nextFields: FormFieldItem[]) => {
    const prevFields = fields;
    onFieldsLocalUpdate(nextFields);
    onError('');
    try {
      const res = await apiRequest<{ok: boolean; items?: FormFieldItem[]}>(
        `/events/${eventDetail.id}/fields/reorder`,
        {
          method: 'PATCH',
          body: JSON.stringify({orderedIds: nextFields.map((f) => f.id)}),
        },
      );
      if (Array.isArray(res.items)) {
        onFieldsLocalUpdate(res.items);
      }
      onFeedback(t.organizer.msgOrderSaved);
    } catch (err) {
      onFieldsLocalUpdate(prevFields);
      onError(err instanceof ApiError ? err.message : t.organizer.errOrder);
    }
  };

  const moveFieldByStep = async (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= fields.length) return;
    const copy = [...fields];
    const [item] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, item);
    await persistFieldOrder(copy);
  };

  const handleCanvasDropAt = async (targetIdx: number, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    let payload = dragPayload;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData('application/json');
        if (raw) payload = JSON.parse(raw) as DragPayload;
      } catch {
        payload = null;
      }
    }

    setDragPayload(null);
    setDropIndex(null);
    if (!payload) return;

    if (payload.kind === 'palette') {
      await insertPaletteFieldAt(payload.fieldType, targetIdx);
      return;
    }

    if (payload.kind === 'field') {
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

  const handleToggleRequired = async (field: FormFieldItem) => {
    const prevFields = fields;
    const nextReq = !field.required;
    onFieldsLocalUpdate(
      fields.map((f) => (f.id === field.id ? {...f, required: nextReq ? 1 : 0} : f)),
    );
    if (draft && draft.id === field.id) {
      setDraft({...draft, required: nextReq});
    }
    try {
      const res = await apiRequest<{ok: boolean; items?: FormFieldItem[]}>(
        `/events/${eventDetail.id}/fields/${field.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({required: nextReq}),
        },
      );
      if (Array.isArray(res.items)) {
        onFieldsLocalUpdate(res.items);
      }
      onFeedback(t.organizer.msgFieldUpdated);
    } catch (err) {
      onFieldsLocalUpdate(prevFields);
      if (draft && draft.id === field.id) {
        setDraft({...draft, required: Boolean(field.required)});
      }
      onError(err instanceof ApiError ? err.message : t.organizer.errSave);
    }
  };

  const handleDeleteField = async (fieldId: number) => {
    if (saving) return;
    if (draft && draft.id !== fieldId) {
      const ok = await commitDraftIfDirty();
      if (!ok) return;
    }
    const prevFields = fields;
    const removed = fields.find((f) => f.id === fieldId);
    const optimisticNext = fields
      .filter((f) => f.id !== fieldId)
      .map((f) =>
        removed?.field_key && f.depends_on_key === removed.field_key
          ? {...f, depends_on_key: null, depends_on_value: null}
          : f,
      );
    onFieldsLocalUpdate(optimisticNext);
    if (expandedFieldId === fieldId) {
      setExpandedFieldId(null);
      setDraft(null);
    }
    setSaving(true);
    onError('');
    try {
      const res = await apiRequest<{ok: boolean; items?: FormFieldItem[]}>(
        `/events/${eventDetail.id}/fields/${fieldId}`,
        {method: 'DELETE'},
      );
      if (Array.isArray(res.items)) {
        onFieldsLocalUpdate(res.items);
      }
      onFeedback(t.organizer.msgFieldUpdated);
    } catch (err) {
      onFieldsLocalUpdate(prevFields);
      onError(err instanceof ApiError ? err.message : t.organizer.errSave);
    } finally {
      setSaving(false);
    }
  };

  // Merge active draft into fields list so Live Preview updates immediately on every keystroke!
  const liveFields = useMemo(() => {
    if (!draft) return fields;
    return fields.map((f) => {
      if (f.id !== draft.id) return f;
      const cleanOpts = hasOptionsType(draft.type)
        ? draft.options.map((o) => o.trim()).filter(Boolean)
        : null;
      return {
        ...f,
        label: draft.label || f.label,
        type: draft.type,
        required: draft.required ? 1 : 0,
        options_json: cleanOpts ? JSON.stringify(cleanOpts) : null,
        validation_rule: JSON.stringify(draft.validationRule),
        depends_on_key: draft.dependsOnKey || null,
        depends_on_value: draft.dependsOnKey ? draft.dependsOnValue || null : null,
      };
    });
  }, [fields, draft]);

  const liveFieldByKey = useMemo(() => {
    const map = new Map<string, FormFieldItem>();
    for (const f of liveFields) {
      map.set(f.field_key, f);
    }
    return map;
  }, [liveFields]);

  const previewValueByKey = useMemo(() => {
    const map: Record<string, string> = {};
    for (const f of liveFields) {
      map[f.field_key] = (previewValues[String(f.id)] ?? '').trim();
    }
    return map;
  }, [liveFields, previewValues]);

  const visiblePreviewFields = useMemo(
    () =>
      liveFields.filter((f) => isFieldVisible(f, liveFieldByKey, previewValueByKey)),
    [liveFields, liveFieldByKey, previewValueByKey],
  );

  // Exclude self & descendants from parent choices to avoid circular dependencies
  const getValidParentCandidates = (currentField: FormFieldItem) => {
    const descendants = new Set<string>([currentField.field_key]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const f of liveFields) {
        if (f.depends_on_key && descendants.has(f.depends_on_key) && !descendants.has(f.field_key)) {
          descendants.add(f.field_key);
          changed = true;
        }
      }
    }
    return liveFields.filter((f) => !descendants.has(f.field_key));
  };

  const handlePreviewValidate = () => {
    const errs: Record<number, string> = {};
    for (const field of visiblePreviewFields) {
      const raw = (previewValues[String(field.id)] ?? '').trim();
      const rule = parseValidationRule(field.validation_rule);

      if (field.required && (!raw || (field.type === 'checkbox' && raw !== 'true'))) {
        errs[field.id] =
          lang === 'en'
            ? `Field "${field.label}" is required`
            : `Поле «${field.label}» обязательно для заполнения`;
        continue;
      }
      if (!raw) continue;

      if (field.type === 'number') {
        const num = Number(raw);
        if (Number.isNaN(num)) {
          errs[field.id] = lang === 'en' ? 'Must be a number' : 'Введите число';
        } else if (rule.min !== undefined && num < rule.min) {
          errs[field.id] =
            lang === 'en' ? `Minimum: ${rule.min}` : `Минимум: ${rule.min}`;
        } else if (rule.max !== undefined && num > rule.max) {
          errs[field.id] =
            lang === 'en' ? `Maximum: ${rule.max}` : `Максимум: ${rule.max}`;
        }
      } else if (field.type === 'phone') {
        const digits = raw.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 15) {
          errs[field.id] =
            lang === 'en'
              ? 'Phone must contain 10-15 digits with country code'
              : 'Укажите телефон с кодом страны (10–15 цифр)';
        }
      } else if (field.type === 'license_plate') {
        const norm = raw.toUpperCase().replace(/\s+/g, '');
        const targets = rule.countryIso
          ? plateFormats.filter((p) => p.country_iso === rule.countryIso)
          : plateFormats;
        const ok =
          targets.length === 0 ||
          targets.some((p) => {
            try {
              return new RegExp(p.regex, 'i').test(norm);
            } catch {
              return false;
            }
          });
        if (!ok) {
          errs[field.id] =
            lang === 'en'
              ? `Invalid plate format (${targets.map((p) => p.example).join(', ')})`
              : `Неверный формат госномера (${targets.map((p) => p.example).join(', ')})`;
        }
      } else if (field.type === 'text' && rule.regex) {
        try {
          if (!new RegExp(rule.regex).test(raw)) {
            errs[field.id] =
              lang === 'en' ? 'Does not match pattern' : 'Не соответствует шаблону';
          }
        } catch {
          // ignore malformed regex
        }
      }
    }
    setPreviewErrors(errs);
    setPreviewChecked(Object.keys(errs).length === 0);
  };

  return (
    <div className="space-y-6">
      {/* Top Field Type Palette (Google Forms toolbar + Drag & Drop source) */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">{t.organizer.paletteTitle}</h3>
            <p className="text-xs text-muted-foreground">{t.organizer.paletteHint}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {FIELD_TYPES.map((ft) => {
            const Icon = getFieldIcon(ft);
            return (
              <div
                key={ft}
                draggable
                onDragStart={(e) => {
                  const payload: DragPayload = {kind: 'palette', fieldType: ft};
                  setDragPayload(payload);
                  e.dataTransfer.effectAllowed = 'copy';
                  e.dataTransfer.setData('application/json', JSON.stringify(payload));
                }}
                onDragEnd={() => {
                  setDragPayload(null);
                  setDropIndex(null);
                }}
                onClick={() => {
                  const activeIdx = expandedFieldId
                    ? fields.findIndex((f) => f.id === expandedFieldId)
                    : -1;
                  insertPaletteFieldAt(
                    ft,
                    activeIdx >= 0 ? activeIdx + 1 : fields.length,
                  );
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    insertPaletteFieldAt(ft, fields.length);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/60 dark:border-white/20 bg-white/55 dark:bg-white/10 px-3 py-2 text-xs font-semibold text-foreground hover:border-brand hover:bg-white/85 dark:hover:bg-white/20 cursor-grab active:cursor-grabbing transition-colors select-none"
              >
                <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <Icon className="h-3.5 w-3.5 text-brand shrink-0" />
                <span>{getFieldTypeLabel(ft)}</span>
                <Plus className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </div>
            );
          })}
        </div>
      </Card>

      {/* Main Split: Question & Scenario Editor (Left) + Interactive Google-Forms Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Form & Scenario Canvas */}
        <Card
          className="lg:col-span-7 p-5 sm:p-6"
          onDragOver={(e) => {
            e.preventDefault();
            if (dropIndex === null) setDropIndex(fields.length);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDropIndex(null);
            }
          }}
          onDrop={(e) => handleCanvasDropAt(dropIndex ?? fields.length, e)}
        >
          <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-border">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {t.organizer.fieldsTitle}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t.organizer.fieldsDragHint}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {fields.length === 0 ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropIndex(0);
                }}
                onDrop={(e) => handleCanvasDropAt(0, e)}
                className={`rounded-2xl border-2 border-dashed p-10 text-center text-xs transition-colors ${
                  dropIndex === 0
                    ? 'border-brand bg-[#FF5F00]/10 text-foreground font-semibold'
                    : 'border-slate-900/15 dark:border-white/20 text-muted-foreground'
                }`}
              >
                {t.organizer.emptyFields}
              </div>
            ) : (
              <>
                {fields.map((f, idx) => {
                  const isExpanded = expandedFieldId === f.id && draft?.id === f.id;
                  const isDraggingSelf =
                    dragPayload?.kind === 'field' && dragPayload.fieldId === f.id;
                  const showDropBefore = dropIndex === idx;
                  const parentField = f.depends_on_key
                    ? liveFieldByKey.get(f.depends_on_key)
                    : null;
                  const Icon = getFieldIcon(f.type);
                  const validParents = isExpanded ? getValidParentCandidates(f) : [];
                  const selectedParent =
                    isExpanded && draft?.dependsOnKey
                      ? liveFieldByKey.get(draft.dependsOnKey)
                      : null;
                  const parentOptions = selectedParent
                    ? parseFieldOptions(selectedParent.options_json)
                    : [];

                  return (
                    <div key={f.id}>
                      {showDropBefore && (
                        <div className="mb-2 h-1.5 rounded-full bg-brand transition-all" />
                      )}

                      <div
                        draggable={!isExpanded}
                        onDragStart={(e) => {
                          if (isExpanded) return;
                          const payload: DragPayload = {kind: 'field', fieldId: f.id};
                          setDragPayload(payload);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('application/json', JSON.stringify(payload));
                        }}
                        onDragEnd={() => {
                          setDragPayload(null);
                          setDropIndex(null);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const before = e.clientY < rect.top + rect.height / 2;
                          setDropIndex(before ? idx : idx + 1);
                        }}
                        onDrop={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const before = e.clientY < rect.top + rect.height / 2;
                          handleCanvasDropAt(before ? idx : idx + 1, e);
                        }}
                        className={`rounded-2xl border transition-all ${
                          f.depends_on_key ? 'ml-3 sm:ml-5 border-l-4 border-l-brand/70' : ''
                        } ${
                          isDraggingSelf
                            ? 'opacity-45 border-brand bg-[#FF5F00]/10'
                            : isExpanded
                              ? 'border-brand bg-white/75 dark:bg-white/14 shadow-[0_8px_28px_rgba(255,95,0,0.12)]'
                              : 'border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/8 hover:border-brand/55'
                        }`}
                      >
                        {/* Card Header (always visible) */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 text-sm">
                          <div
                            onClick={() => openEditorForField(f)}
                            className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer"
                          >
                            <span
                              className="mt-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-brand shrink-0"
                              onClick={(e) => e.stopPropagation()}
                              title="Drag"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>

                            <div className="min-w-0 flex-1 break-words">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {String(idx + 1).padStart(2, '0')}.
                                </span>
                                <Icon className="h-3.5 w-3.5 text-brand shrink-0" />
                                <span className="font-semibold text-foreground">
                                  {isExpanded && draft ? draft.label || f.label : f.label}
                                </span>
                                {(isExpanded && draft ? draft.required : Boolean(f.required)) && (
                                  <span className="text-brand font-bold">*</span>
                                )}
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                                <span>{getFieldTypeLabel(isExpanded && draft ? draft.type : f.type)}</span>
                                {parentField && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-[#FF5F00]/12 px-1.5 py-0.5 text-[11px] font-medium text-brand">
                                    <GitBranch className="h-3 w-3 shrink-0" />
                                    {t.organizer.scenarioBadgeIf} «{parentField.label}» = «
                                    {f.depends_on_value || '*'}»
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleRequired(f)}
                              className={`rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                                (isExpanded && draft ? draft.required : Boolean(f.required))
                                  ? 'bg-[#FF5F00]/15 text-brand border border-[#FF5F00]/30'
                                  : 'bg-slate-900/5 dark:bg-white/10 text-muted-foreground border border-border'
                              }`}
                            >
                              {(isExpanded && draft ? draft.required : Boolean(f.required))
                                ? t.organizer.requiredBadge
                                : t.organizer.optionalBadge}
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveFieldByStep(idx, -1)}
                              aria-label={t.organizer.moveUpAria}
                              className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === fields.length - 1}
                              onClick={() => moveFieldByStep(idx, 1)}
                              aria-label={t.organizer.moveDownAria}
                              className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditorForField(f)}
                              aria-label={t.organizer.editFieldLabel}
                              className={`rounded-lg p-1.5 cursor-pointer transition-colors ${
                                isExpanded
                                  ? 'bg-brand text-white'
                                  : 'text-muted-foreground hover:text-brand'
                              }`}
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <Sliders className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteField(f.id)}
                              aria-label={t.organizer.deleteField}
                              className="rounded-lg p-1.5 text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Expanded Google-Forms-Style Inline Field Configurator */}
                        {isExpanded && draft && (
                          <div className="border-t border-border/70 p-4 sm:p-5 space-y-5 bg-white/35 dark:bg-black/15 rounded-b-2xl">
                            {/* Label + Answer Type */}
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                              <div className="sm:col-span-7">
                                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                                  {t.organizer.fieldNameLabel}
                                </label>
                                <Input
                                  type="text"
                                  value={draft.label}
                                  onChange={(e) =>
                                    setDraft({...draft, label: e.target.value})
                                  }
                                  placeholder={t.organizer.fieldNamePlaceholder}
                                />
                              </div>
                              <div className="sm:col-span-5">
                                <label className="block text-xs font-semibold text-foreground/85 mb-1">
                                  {t.organizer.fieldTypeLabel}
                                </label>
                                <Select
                                  value={draft.type}
                                  onChange={(e) => {
                                    const nextType = e.target.value as FormFieldItem['type'];
                                    const nextOpts =
                                      hasOptionsType(nextType) && draft.options.length === 0
                                        ? lang === 'en'
                                          ? ['Option 1', 'Option 2']
                                          : ['Вариант 1', 'Вариант 2']
                                        : draft.options;
                                    setDraft({
                                      ...draft,
                                      type: nextType,
                                      options: nextOpts,
                                    });
                                  }}
                                >
                                  {FIELD_TYPES.map((ft) => (
                                    <option key={ft} value={ft}>
                                      {getFieldTypeLabel(ft)}
                                    </option>
                                  ))}
                                </Select>
                              </div>
                            </div>

                            {/* Options List Editor + One-Click Scenario Branching per Option */}
                            {hasOptionsType(draft.type) && (
                              <div className="space-y-2.5 rounded-xl border border-border/70 bg-white/45 dark:bg-white/5 p-3.5">
                                <div className="text-xs font-bold text-foreground">
                                  {t.organizer.optionsSectionTitle}
                                </div>
                                <div className="space-y-2">
                                  {draft.options.map((opt, optIdx) => {
                                    const linkedCount = fields.filter(
                                      (child) =>
                                        child.depends_on_key === f.field_key &&
                                        child.depends_on_value === opt.trim(),
                                    ).length;
                                    return (
                                      <div
                                        key={optIdx}
                                        className="flex flex-wrap items-center gap-2"
                                      >
                                        <span className="font-mono text-[11px] text-muted-foreground w-4 shrink-0">
                                          {optIdx + 1}.
                                        </span>
                                        <Input
                                          type="text"
                                          value={opt}
                                          onChange={(e) => {
                                            const copy = [...draft.options];
                                            copy[optIdx] = e.target.value;
                                            setDraft({...draft, options: copy});
                                          }}
                                          placeholder={t.organizer.optionPlaceholder}
                                          className="flex-1 min-w-[140px] min-h-[34px] py-1 text-xs"
                                        />
                                        <button
                                          type="button"
                                          title={t.organizer.branchTooltip}
                                          onClick={() =>
                                            handleCreateBranchForOption(draft, idx, opt)
                                          }
                                          className="inline-flex items-center gap-1 rounded-lg border border-[#FF5F00]/35 bg-[#FF5F00]/10 px-2.5 py-1.5 text-[11px] font-semibold text-brand hover:bg-[#FF5F00]/20 cursor-pointer shrink-0"
                                        >
                                          <GitBranch className="h-3 w-3" />
                                          {t.organizer.addBranchBtn}
                                          {linkedCount > 0 ? ` (${linkedCount})` : ''}
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={t.organizer.removeOptionAria}
                                          disabled={draft.options.length <= 1}
                                          onClick={() => {
                                            const next = draft.options.filter(
                                              (_, i) => i !== optIdx,
                                            );
                                            setDraft({...draft, options: next});
                                          }}
                                          className="rounded-lg p-1.5 text-muted-foreground hover:text-red-500 disabled:opacity-30 cursor-pointer shrink-0"
                                        >
                                          <X className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setDraft({
                                      ...draft,
                                      options: [
                                        ...draft.options,
                                        lang === 'en'
                                          ? `Option ${draft.options.length + 1}`
                                          : `Вариант ${draft.options.length + 1}`,
                                      ],
                                    })
                                  }
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  {t.organizer.addOptionBtn}
                                </Button>
                              </div>
                            )}

                            {/* Validation Rules by Type */}
                            {(draft.type === 'number' ||
                              draft.type === 'text' ||
                              draft.type === 'date' ||
                              draft.type === 'license_plate') && (
                              <div className="space-y-2 rounded-xl border border-border/70 bg-white/45 dark:bg-white/5 p-3.5">
                                <div className="text-xs font-bold text-foreground">
                                  {t.organizer.validationSectionTitle}
                                </div>
                                {draft.type === 'number' && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <Input
                                      type="number"
                                      value={draft.validationRule.min ?? ''}
                                      onChange={(e) =>
                                        setDraft({
                                          ...draft,
                                          validationRule: {
                                            ...draft.validationRule,
                                            min:
                                              e.target.value === ''
                                                ? undefined
                                                : Number(e.target.value),
                                          },
                                        })
                                      }
                                      placeholder={t.organizer.minPlaceholder}
                                      className="min-h-[34px] text-xs font-mono"
                                    />
                                    <Input
                                      type="number"
                                      value={draft.validationRule.max ?? ''}
                                      onChange={(e) =>
                                        setDraft({
                                          ...draft,
                                          validationRule: {
                                            ...draft.validationRule,
                                            max:
                                              e.target.value === ''
                                                ? undefined
                                                : Number(e.target.value),
                                          },
                                        })
                                      }
                                      placeholder={t.organizer.maxPlaceholder}
                                      className="min-h-[34px] text-xs font-mono"
                                    />
                                  </div>
                                )}
                                {draft.type === 'text' && (
                                  <Input
                                    type="text"
                                    value={draft.validationRule.regex ?? ''}
                                    onChange={(e) =>
                                      setDraft({
                                        ...draft,
                                        validationRule: {
                                          ...draft.validationRule,
                                          regex: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder={t.organizer.regexPlaceholder}
                                    className="min-h-[34px] text-xs font-mono"
                                  />
                                )}
                                {draft.type === 'date' && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <Input
                                      type="date"
                                      value={draft.validationRule.dateMin ?? ''}
                                      onChange={(e) =>
                                        setDraft({
                                          ...draft,
                                          validationRule: {
                                            ...draft.validationRule,
                                            dateMin: e.target.value,
                                          },
                                        })
                                      }
                                      aria-label={t.organizer.dateMinPlaceholder}
                                      className="min-h-[34px] text-xs font-mono"
                                    />
                                    <Input
                                      type="date"
                                      value={draft.validationRule.dateMax ?? ''}
                                      onChange={(e) =>
                                        setDraft({
                                          ...draft,
                                          validationRule: {
                                            ...draft.validationRule,
                                            dateMax: e.target.value,
                                          },
                                        })
                                      }
                                      aria-label={t.organizer.dateMaxPlaceholder}
                                      className="min-h-[34px] text-xs font-mono"
                                    />
                                  </div>
                                )}
                                {draft.type === 'license_plate' && (
                                  <div>
                                    <label className="block text-[11px] text-muted-foreground mb-1">
                                      {t.organizer.plateCountryLabel}
                                    </label>
                                    <Select
                                      value={draft.validationRule.countryIso ?? ''}
                                      onChange={(e) =>
                                        setDraft({
                                          ...draft,
                                          validationRule: {
                                            ...draft.validationRule,
                                            countryIso: e.target.value || undefined,
                                          },
                                        })
                                      }
                                      className="min-h-[34px] text-xs"
                                    >
                                      <option value="">{t.organizer.allCountriesOpt}</option>
                                      <option value="RU">RU</option>
                                      <option value="BY">BY</option>
                                      <option value="KZ">KZ</option>
                                      <option value="RS">RS</option>
                                    </Select>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Scenario / Conditional Logic Builder */}
                            <div className="space-y-2.5 rounded-xl border border-border/70 bg-white/45 dark:bg-white/5 p-3.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
                                  <GitBranch className="h-3.5 w-3.5 text-brand" />
                                  {t.organizer.scenarioSectionTitle}
                                </span>
                                <Select
                                  value={draft.dependsOnKey ? 'conditional' : 'always'}
                                  onChange={(e) => {
                                    if (e.target.value === 'always') {
                                      setDraft({
                                        ...draft,
                                        dependsOnKey: '',
                                        dependsOnValue: '',
                                      });
                                    } else if (validParents.length > 0) {
                                      const firstParent = validParents[0];
                                      const opts = parseFieldOptions(firstParent.options_json);
                                      setDraft({
                                        ...draft,
                                        dependsOnKey: firstParent.field_key,
                                        dependsOnValue:
                                          opts[0] ||
                                          (firstParent.type === 'checkbox' ? 'true' : ''),
                                      });
                                    }
                                  }}
                                  className="w-auto min-h-[32px] py-1 text-xs font-semibold"
                                >
                                  <option value="always">{t.organizer.scenarioAlways}</option>
                                  <option
                                    value="conditional"
                                    disabled={validParents.length === 0}
                                  >
                                    {t.organizer.scenarioConditional}
                                  </option>
                                </Select>
                              </div>

                              {draft.dependsOnKey && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                                      {t.organizer.scenarioParentLabel}
                                    </label>
                                    <Select
                                      value={draft.dependsOnKey}
                                      onChange={(e) => {
                                        const newKey = e.target.value;
                                        const chosen = validParents.find(
                                          (p) => p.field_key === newKey,
                                        );
                                        const opts = chosen
                                          ? parseFieldOptions(chosen.options_json)
                                          : [];
                                        setDraft({
                                          ...draft,
                                          dependsOnKey: newKey,
                                          dependsOnValue:
                                            opts[0] ||
                                            (chosen?.type === 'checkbox' ? 'true' : ''),
                                        });
                                      }}
                                      className="min-h-[36px] text-xs"
                                    >
                                      <option value="">{t.organizer.scenarioSelectParent}</option>
                                      {validParents.map((p) => {
                                        const pIndex = fields.findIndex((x) => x.id === p.id);
                                        return (
                                          <option key={p.id} value={p.field_key}>
                                            {String(pIndex + 1).padStart(2, '0')}. {p.label}
                                          </option>
                                        );
                                      })}
                                    </Select>
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                                      {t.organizer.scenarioValueLabel}
                                    </label>
                                    {parentOptions.length > 0 ? (
                                      <Select
                                        value={draft.dependsOnValue}
                                        onChange={(e) =>
                                          setDraft({
                                            ...draft,
                                            dependsOnValue: e.target.value,
                                          })
                                        }
                                        className="min-h-[36px] text-xs"
                                      >
                                        <option value="">{t.organizer.scenarioSelectValue}</option>
                                        {parentOptions.map((po) => (
                                          <option key={po} value={po}>
                                            {po}
                                          </option>
                                        ))}
                                      </Select>
                                    ) : selectedParent?.type === 'checkbox' ? (
                                      <Select
                                        value={draft.dependsOnValue}
                                        onChange={(e) =>
                                          setDraft({
                                            ...draft,
                                            dependsOnValue: e.target.value,
                                          })
                                        }
                                        className="min-h-[36px] text-xs"
                                      >
                                        <option value="true">{t.organizer.scenarioTrueOpt}</option>
                                        <option value="false">{t.organizer.scenarioFalseOpt}</option>
                                      </Select>
                                    ) : (
                                      <Input
                                        type="text"
                                        value={draft.dependsOnValue}
                                        onChange={(e) =>
                                          setDraft({
                                            ...draft,
                                            dependsOnValue: e.target.value,
                                          })
                                        }
                                        placeholder={t.organizer.scenarioValueInputPlaceholder}
                                        className="min-h-[36px] text-xs"
                                      />
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Bottom Card Bar (Google Forms footer) */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={draft.required}
                                  onChange={(e) =>
                                    setDraft({...draft, required: e.target.checked})
                                  }
                                  className="h-4 w-4 accent-primary"
                                />
                                {t.organizer.requiredCheck}
                              </label>

                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDuplicateField(f, idx)}
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  {t.organizer.duplicateField}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setExpandedFieldId(null);
                                    setDraft(null);
                                  }}
                                >
                                  {t.organizer.cancelInline}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={saving}
                                  onClick={async () => {
                                    await commitDraftIfDirty();
                                    setExpandedFieldId(null);
                                    setDraft(null);
                                  }}
                                >
                                  {t.organizer.saveInline}
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {dropIndex === fields.length && (
                  <div className="h-1.5 rounded-full bg-brand transition-all" />
                )}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDropIndex(fields.length);
                  }}
                  onDrop={(e) => handleCanvasDropAt(fields.length, e)}
                  className={`mt-2 rounded-2xl border border-dashed px-4 py-3 text-center text-xs transition-colors ${
                    dropIndex === fields.length
                      ? 'border-brand bg-[#FF5F00]/10 text-foreground font-semibold'
                      : 'border-slate-900/12 dark:border-white/15 text-muted-foreground'
                  }`}
                >
                  {t.organizer.dropHereHint}
                </div>
              </>
            )}
          </div>
        </Card>

        {/* Right 5 cols: Sticky Interactive Google-Forms-style Live Preview */}
        <Card variant="framed" className="lg:col-span-5 lg:sticky lg:top-24 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3.5">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand">
                <Eye className="h-3.5 w-3.5" />
                {t.organizer.livePreviewTitle}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t.organizer.livePreviewSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="rounded-lg bg-slate-900/6 dark:bg-white/10 px-2 py-1 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                {t.organizer.livePreviewVisibleCount
                  .replace('{v}', String(visiblePreviewFields.length))
                  .replace('{t}', String(liveFields.length))}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPreviewValues({});
                  setPreviewErrors({});
                  setPreviewChecked(null);
                }}
                title={t.organizer.livePreviewResetBtn}
                className="rounded-lg p-1.5 text-muted-foreground hover:text-brand cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/60 dark:border-white/20 bg-white/50 dark:bg-black/20 p-4 space-y-4 max-h-[68vh] overflow-y-auto">
            <div className="border-b border-border/70 pb-3">
              <div className="text-[11px] font-semibold text-brand">
                {t.applicationModal.subtitle}
              </div>
              <div className="mt-0.5 font-display text-base font-bold text-foreground">
                {eventDetail.title}
              </div>
            </div>

            {liveFields.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {t.organizer.livePreviewEmpty}
              </p>
            ) : (
              visiblePreviewFields.map((field) => {
                const val = previewValues[String(field.id)] ?? '';
                const options = parseFieldOptions(field.options_json);
                const fErr = previewErrors[field.id];
                const parentField = field.depends_on_key
                  ? liveFieldByKey.get(field.depends_on_key)
                  : null;

                return (
                  <div
                    key={field.id}
                    className={`space-y-1.5 ${
                      parentField
                        ? 'rounded-xl border border-[#FF5F00]/30 bg-[#FF5F00]/5 p-3'
                        : ''
                    }`}
                  >
                    {parentField && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand">
                        <GitBranch className="h-3 w-3" />
                        {t.organizer.livePreviewBranchNote}: {parentField.label} ={' '}
                        {field.depends_on_value}
                      </div>
                    )}

                    <label className="block text-xs font-semibold text-foreground/90">
                      {field.label}
                      {field.required ? <span className="text-brand ml-1">*</span> : null}
                    </label>

                    {field.type === 'phone' && (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Select
                          onChange={(e) => {
                            const code = e.target.value;
                            if (code && !val.startsWith(code)) {
                              setPreviewValues({...previewValues, [field.id]: `${code} `});
                            }
                          }}
                          className="w-full sm:w-32 shrink-0 text-xs font-mono min-h-[36px]"
                        >
                          <option value="">{t.applicationModal.countryCode}</option>
                          {phoneCodes.map((pc) => (
                            <option key={pc.id} value={pc.code}>
                              {pc.country_iso} ({pc.code})
                            </option>
                          ))}
                        </Select>
                        <Input
                          type="tel"
                          value={val}
                          onChange={(e) =>
                            setPreviewValues({...previewValues, [field.id]: e.target.value})
                          }
                          placeholder={t.organizer.livePreviewPhonePlaceholder}
                          className="font-mono min-h-[36px] text-xs flex-1"
                        />
                      </div>
                    )}

                    {field.type === 'license_plate' && (
                      <div className="space-y-1">
                        <Input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            setPreviewValues({
                              ...previewValues,
                              [field.id]: e.target.value.toUpperCase(),
                            })
                          }
                          placeholder="А123ВС777"
                          className="font-mono uppercase min-h-[36px] text-xs"
                        />
                        <div className="text-[10px] text-muted-foreground">
                          {plateFormats
                            .map((p) => `${p.country_iso}: ${p.example}`)
                            .join(' · ')}
                        </div>
                      </div>
                    )}

                    {field.type === 'text' && (
                      <Input
                        type="text"
                        value={val}
                        onChange={(e) =>
                          setPreviewValues({...previewValues, [field.id]: e.target.value})
                        }
                        className="min-h-[36px] text-xs"
                      />
                    )}

                    {field.type === 'number' && (
                      <Input
                        type="number"
                        value={val}
                        onChange={(e) =>
                          setPreviewValues({...previewValues, [field.id]: e.target.value})
                        }
                        className="min-h-[36px] font-mono text-xs"
                      />
                    )}

                    {field.type === 'date' && (
                      <Input
                        type="date"
                        value={val}
                        onChange={(e) =>
                          setPreviewValues({...previewValues, [field.id]: e.target.value})
                        }
                        className="min-h-[36px] font-mono text-xs"
                      />
                    )}

                    {field.type === 'select' && (
                      <Select
                        value={val}
                        onChange={(e) =>
                          setPreviewValues({...previewValues, [field.id]: e.target.value})
                        }
                        className="min-h-[36px] text-xs"
                      >
                        <option value="">{t.organizer.livePreviewSelectPlaceholder}</option>
                        {options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    )}

                    {field.type === 'radio' && (
                      <div className="flex flex-wrap gap-2">
                        {options.map((opt) => (
                          <label
                            key={opt}
                            className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-white/70 dark:bg-white/10 px-2.5 py-1.5 text-xs font-medium text-foreground cursor-pointer break-words"
                          >
                            <input
                              type="radio"
                              name={`preview-${field.id}`}
                              checked={val === opt}
                              onChange={() =>
                                setPreviewValues({...previewValues, [field.id]: opt})
                              }
                              className="accent-primary shrink-0"
                            />
                            <span className="min-w-0 break-words">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {field.type === 'multiselect' && (
                      <div className="flex flex-wrap gap-1.5">
                        {options.map((opt) => {
                          const selected = val ? val.split(',').filter(Boolean) : [];
                          const isOn = selected.includes(opt);
                          return (
                            <Button
                              key={opt}
                              type="button"
                              size="sm"
                              variant={isOn ? 'default' : 'outline'}
                              className="max-w-full whitespace-normal text-left h-auto py-1 text-xs"
                              onClick={() => {
                                const next = isOn
                                  ? selected.filter((s) => s !== opt)
                                  : [...selected, opt];
                                setPreviewValues({
                                  ...previewValues,
                                  [field.id]: next.join(','),
                                });
                              }}
                            >
                              {opt}
                            </Button>
                          );
                        })}
                      </div>
                    )}

                    {field.type === 'checkbox' && (
                      <label className="inline-flex items-center gap-2 text-xs text-foreground/90 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={val === 'true'}
                          onChange={(e) =>
                            setPreviewValues({
                              ...previewValues,
                              [field.id]: e.target.checked ? 'true' : 'false',
                            })
                          }
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                        <span>{t.organizer.livePreviewCheckboxConfirm}</span>
                      </label>
                    )}

                    {fErr && (
                      <p className="text-[11px] text-red-600 dark:text-red-400">{fErr}</p>
                    )}
                  </div>
                );
              })
            )}

            <div className="border-t border-border/70 pt-3 space-y-1.5 opacity-80">
              <label className="block text-[11px] font-semibold text-muted-foreground">
                {eventDetail.team_limit === 0
                  ? t.organizer.livePreviewTeamUnlimited
                  : t.organizer.livePreviewTeamLabel.replace(
                      '{limit}',
                      String(eventDetail.team_limit),
                    )}
              </label>
              <Input
                type="text"
                disabled
                placeholder={t.organizer.livePreviewTeamPlaceholder}
                className="min-h-[34px] text-xs"
              />
            </div>
          </div>

          {previewChecked !== null && (
            <Alert variant={previewChecked ? 'success' : 'destructive'}>
              <AlertDescription className="text-xs">
                {previewChecked
                  ? t.organizer.livePreviewValidOk
                  : t.organizer.livePreviewValidErr}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              className="flex-1"
              onClick={handlePreviewValidate}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.organizer.livePreviewCheckBtn}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPreviewValues({});
                setPreviewErrors({});
                setPreviewChecked(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.organizer.livePreviewResetBtn}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
