export type AppView =
  | 'catalog'
  | 'event_detail'
  | 'standings'
  | 'cabinet'
  | 'organizer'
  | 'judging'
  | 'analytics'
  | 'admin'
  | 'invite'
  | 'setup';

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  email_verified: number;
  banned: number;
  is_demo?: number;
  two_fa_enabled?: number;
}

export interface UserRolesPayload {
  globalRoles: Array<{role_code: string; scope: string; name_ru: string}>;
  eventRoles: Array<{
    role_code: string;
    scope: string;
    event_id: number;
    event_title: string;
    event_status: string;
    name_ru: string;
  }>;
  participationRoles: Array<{
    event_id: number;
    event_title: string;
    application_id: number;
    application_status: string;
    team_name: string | null;
    is_captain: boolean;
    role_code: string;
    name_ru: string;
  }>;
}

export interface EventItem {
  id: number;
  owner_id: number;
  title: string;
  description: string;
  format: 'car_audio' | 'tuning_expo' | 'city_quest' | 'quiz' | 'sport';
  country_id: number;
  city_id: number;
  country_name: string;
  country_name_en?: string | null;
  country_iso: string;
  city_name: string;
  city_name_en?: string | null;
  lat: number;
  lng: number;
  organizer_name: string;
  start_date: string;
  end_date: string;
  application_deadline: string;
  auto_accept: number;
  team_limit: number;
  allow_staff_participation: number;
  status: 'draft' | 'published' | 'hidden';
  invite_only: number;
  image_url: string | null;
  image_mobile_url?: string | null;
  venue_address?: string | null;
  venue_lat?: number | null;
  venue_lng?: number | null;
  applications_count?: number;
  stages_count?: number;
}

export interface FormFieldItem {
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

export interface StageItem {
  id: number;
  event_id: number;
  stage_order: number;
  title: string;
  metric_type: 'db' | 'points' | 'time' | 'vote';
  judges_count: number;
  status: 'pending' | 'active' | 'published';
  published_at: string | null;
}

export interface EffectiveAccess {
  isOwner: boolean;
  staffRoles: string[];
  canManageEvent: boolean;
  canJudge: boolean;
  canObserve: boolean;
  canViewAnalytics: boolean;
  canViewAudit: boolean;
  canParticipate: boolean;
  staffConflictBlocked: boolean;
  myApplication?: ApplicationRow | null;
}

export interface ApplicationRow {
  id: number;
  event_id: number;
  user_id: number;
  status: 'draft' | 'submitted' | 'accepted' | 'rejected';
  team_name: string | null;
  is_captain: number;
  rejection_reason: string | null;
  created_at: string;
  submitted_at: string | null;
  event_title?: string;
  event_format?: string;
  start_date?: string;
  application_deadline?: string;
  team_limit?: number;
  city_name?: string;
  city_name_en?: string | null;
  country_name?: string;
  country_name_en?: string | null;
  participant_name?: string;
  participant_email?: string;
  values?: Array<{fieldId: number; key: string; label: string; value: string}>;
}

export interface DictionaryCountry {
  id: number;
  iso: string;
  name_ru: string;
  name_en?: string | null;
}

export interface DictionaryCity {
  id: number;
  country_id: number;
  name_ru: string;
  name_en?: string | null;
  lat: number;
  lng: number;
  country_iso?: string;
  country_name?: string;
  country_name_en?: string | null;
}

export interface CitySearchCandidate {
  existingCityId: number | null;
  countryId: number;
  countryIso: string;
  countryNameRu: string;
  countryNameEn: string;
  nameRu: string;
  nameEn: string;
  region: string | null;
  lat: number;
  lng: number;
  source: 'db' | 'geocoder';
}

export interface DictionaryPhoneCode {
  id: number;
  country_id: number;
  code: string;
  mask: string;
  min_digits: number;
  max_digits: number;
  example: string;
  country_iso: string;
  country_name: string;
  country_name_en?: string | null;
}

export interface DictionaryPlateFormat {
  id: number;
  country_id: number;
  name_ru: string;
  regex: string;
  mask: string;
  example: string;
  country_iso: string;
  country_name: string;
  country_name_en?: string | null;
}
