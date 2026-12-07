import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Rocket,
  Server,
  ShieldCheck,
} from 'lucide-react';
import React, {useState} from 'react';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {apiRequest} from '../lib/api';
import type {AuthUser} from '../types';

export interface SetupStatusPayload {
  setupRequired: boolean;
  driver: 'pending' | 'sqlite' | 'postgres';
  locked: boolean;
  hasOwner: boolean;
}

interface SetupWizardViewProps {
  status: SetupStatusPayload;
  onInstalled: (token: string, user: AuthUser) => void;
  onBackToPortal?: () => void;
}

export function SetupWizardView({
  status,
  onInstalled,
  onBackToPortal,
}: SetupWizardViewProps) {
  const [host, setHost] = useState('localhost');
  const [port, setPort] = useState('5432');
  const [database, setDatabase] = useState('');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [ssl, setSsl] = useState(false);
  const [showDbPassword, setShowDbPassword] = useState(false);

  const [ownerName, setOwnerName] = useState('Администратор PlaceFest');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showOwnerPassword, setShowOwnerPassword] = useState(false);
  const [includeDemo, setIncludeDemo] = useState(true);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    hasExistingTables?: boolean;
  } | null>(null);

  const [installing, setInstalling] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);

  if (status.locked) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-8 backdrop-blur-2xl text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500">
            <Lock className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">
              База данных PostgreSQL уже подключена
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Мастер установки автоматически заблокирован для безопасности. Настройки подключения хранятся в файле <code className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">.env</code> на сервере.
            </p>
          </div>
          {onBackToPortal && (
            <Button onClick={onBackToPortal} className="rounded-full px-6">
              Перейти на портал PlaceFest
            </Button>
          )}
        </div>
      </div>
    );
  }

  const handleTestDb = async () => {
    setTesting(true);
    setTestResult(null);
    setInstallError(null);
    try {
      const res = await apiRequest<{
        ok: boolean;
        version: string;
        databaseName: string;
        hasExistingTables: boolean;
      }>('/setup/test-db', {
        method: 'POST',
        body: JSON.stringify({
          host,
          port: Number(port || 5432),
          database,
          user,
          password,
          ssl,
        }),
      });
      const shortVersion = res.version.split(' on ')[0] || res.version;
      setTestResult({
        ok: true,
        hasExistingTables: res.hasExistingTables,
        message: `Успешное подключение: ${shortVersion} · БД «${res.databaseName}»`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message:
          err instanceof Error ? err.message : 'Не удалось подключиться к базе данных',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleInstall = async (e: React.FormEvent) => {
    e.preventDefault();
    setInstallError(null);
    setInstalling(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        token: string;
        user: AuthUser;
      }>('/setup/install', {
        method: 'POST',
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
          includeDemo,
        }),
      });
      onInstalled(res.token, res.user);
    } catch (err) {
      setInstallError(
        err instanceof Error ? err.message : 'Ошибка во время установки базы данных',
      );
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl py-4 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-6 sm:p-8 backdrop-blur-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_adygqdadygqdadyg_d91adb22.png"
              alt="PlaceFest"
              className="h-12 w-12 rounded-2xl object-cover bg-white shadow-sm"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Установка PlaceFest
                </h1>
                <span className="rounded-md bg-[#FF5F00]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FF5F00]">
                  PostgreSQL 14.15
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Укажите параметры базы данных Sprinthost.ru — таблицы и справочники создадутся автоматически.
              </p>
            </div>
          </div>

          {!status.setupRequired && onBackToPortal && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={onBackToPortal}
            >
              Вернуться в портал
            </Button>
          )}
        </div>
      </div>

      <form onSubmit={handleInstall} className="space-y-6">
        {/* Step 1: PostgreSQL Connection */}
        <div className="liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-6 sm:p-8 backdrop-blur-2xl space-y-5">
          <div className="flex items-center gap-3 border-b border-black/10 dark:border-white/15 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF5F00]/15 text-[#FF5F00]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">1. Подключение к PostgreSQL 14.15</h2>
              <p className="text-xs text-muted-foreground">
                Возьмите данные из панели Sprinthost → Раздел «Базы данных» → PostgreSQL
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3 space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85 flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-[#FF5F00]" />
                Адрес сервера БД (Хост)
              </label>
              <Input
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="localhost"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                На Sprinthost при размещении сайта и БД на одном аккаунте обычно используется <code className="font-mono">localhost</code>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85">Порт</label>
              <Input
                type="number"
                min={1}
                max={65535}
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="5432"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85">
                Имя базы данных
              </label>
              <Input
                value={database}
                onChange={(e) => setDatabase(e.target.value)}
                placeholder="a123456_placefest"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85">
                Логин пользователя БД
              </label>
              <Input
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="a123456_user"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85">
                Пароль пользователя БД
              </label>
              <div className="relative">
                <Input
                  type={showDbPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Пароль от базы PostgreSQL"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowDbPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Показать пароль БД"
                >
                  {showDbPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 rounded-2xl border border-black/10 dark:border-white/20 bg-white/40 dark:bg-white/5 px-4 py-2.5 text-xs font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={ssl}
                onChange={(e) => setSsl(e.target.checked)}
                className="h-4 w-4 accent-[#FF5F00]"
              />
              <span>Использовать SSL (только для внешних серверов БД)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleTestDb}
              disabled={testing || !host.trim() || !database.trim() || !user.trim()}
              className="rounded-full"
            >
              {testing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Проверка подключения...
                </>
              ) : (
                'Проверить подключение к БД'
              )}
            </Button>

            {testResult && (
              <div
                className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-medium ${
                  testResult.ok
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-destructive/15 text-destructive border border-destructive/30'
                }`}
              >
                {testResult.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                <span>
                  {testResult.message}
                  {testResult.hasExistingTables
                    ? ' (обнаружены существующие таблицы — будут сохранены)'
                    : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Portal Owner & Initial Seed */}
        <div className="liquid-glass rounded-[28px] border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-6 sm:p-8 backdrop-blur-2xl space-y-5">
          <div className="flex items-center gap-3 border-b border-black/10 dark:border-white/15 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF5F00]/15 text-[#FF5F00]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">2. Учётная запись владельца портала</h2>
              <p className="text-xs text-muted-foreground">
                Этот аккаунт получит полные права управления мероприятиями, ролями и аналитикой
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85">Имя</label>
              <Input
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Алексей Соколов"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85">
                Email для входа
              </label>
              <Input
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="admin@yourdomain.ru"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground/85 flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[#FF5F00]" />
                Пароль (от 6 символов)
              </label>
              <div className="relative">
                <Input
                  type={showOwnerPassword ? 'text' : 'password'}
                  minLength={6}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Надёжный пароль"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowOwnerPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Показать пароль владельца"
                >
                  {showOwnerPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-black/10 dark:border-white/20 bg-white/40 dark:bg-white/5 p-4 text-xs cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeDemo}
              onChange={(e) => setIncludeDemo(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#FF5F00]"
            />
            <div>
              <div className="font-semibold text-foreground">
                Загрузить демо-мероприятия и тестовые профили
              </div>
              <div className="text-muted-foreground mt-0.5">
                Создаст 5 готовых мероприятий (автозвук, спринт, квест, выставка, квиз) для проверки. Снимите галочку, если нужна полностью чистая база только со справочниками стран и форматов номеров.
              </div>
            </div>
          </label>

          {installError && (
            <div className="rounded-2xl border border-destructive/40 bg-destructive/15 px-4 py-3 text-xs font-medium text-destructive">
              {installError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-[11px] text-muted-foreground max-w-md">
              После нажатия данные сохранятся в <code className="font-mono">.env</code> на сервере, создадутся все таблицы PostgreSQL, а мастер установки автоматически заблокируется.
            </p>
            <Button
              type="submit"
              disabled={installing}
              className="rounded-full px-7 py-5 text-sm font-bold shadow-lg"
            >
              {installing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Создаём таблицы и настраиваем...
                </>
              ) : (
                <>
                  <Rocket className="mr-2 h-4 w-4" />
                  Установить и запустить PlaceFest
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
