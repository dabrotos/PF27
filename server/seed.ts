import {assignUserRole, dbGet, dbRun} from './db.ts';

export async function seedDictionaries(): Promise<void> {
  const rolesData: Array<[string, string]> = [
    ['participant', 'Участник'],
    ['captain', 'Капитан команды'],
    ['organizer', 'Организатор'],
    ['judge', 'Судья / секретарь'],
    ['event_admin', 'Администратор мероприятия'],
    ['observer', 'Наблюдатель'],
    ['owner', 'Владелец портала'],
  ];

  for (const [code, nameRu] of rolesData) {
    await dbRun(
      `INSERT INTO roles (code, name_ru) VALUES (?, ?) ON CONFLICT (code) DO NOTHING`,
      code,
      nameRu,
    );
  }

  // Keep only the 4 canonical countries: Russia, Belarus, Kazakhstan, Serbia (safely skip any referenced by legacy events)
  await dbRun(
    `DELETE FROM countries
     WHERE iso NOT IN ('RU', 'BY', 'KZ', 'RS')
       AND id NOT IN (SELECT DISTINCT country_id FROM events)`,
  );

  const countries: Array<[string, string, string, string, string, number, number, string]> = [
    ['RU', 'Россия', 'Russia', '+7', '+7 (999) 000-00-00', 11, 11, '+7 (916) 450-12-34'],
    ['BY', 'Беларусь', 'Belarus', '+375', '+375 (29) 000-00-00', 12, 12, '+375 (29) 612-34-56'],
    ['KZ', 'Казахстан', 'Kazakhstan', '+7', '+7 (701) 000-00-00', 11, 11, '+7 (701) 555-12-34'],
    ['RS', 'Сербия', 'Serbia', '+381', '+381 (60) 000-0000', 11, 12, '+381 (60) 123-4567'],
  ];

  const countryIdByIso = new Map<string, number>();
  for (const [iso, nameRu, nameEn, code, mask, minD, maxD, example] of countries) {
    const existing = await dbGet<{id: number}>(
      `SELECT id FROM countries WHERE iso = ?`,
      iso,
    );
    let cid: number;
    if (existing) {
      cid = existing.id;
      await dbRun(
        `UPDATE countries SET name_ru = ?, name_en = ? WHERE id = ?`,
        nameRu,
        nameEn,
        cid,
      );
    } else {
      const res = await dbRun(
        `INSERT INTO countries (iso, name_ru, name_en) VALUES (?, ?, ?)`,
        iso,
        nameRu,
        nameEn,
      );
      cid = Number(res.lastInsertRowid);
    }
    countryIdByIso.set(iso, cid);

    const existingPhone = await dbGet<{id: number}>(
      `SELECT id FROM phone_codes WHERE country_id = ?`,
      cid,
    );
    if (!existingPhone) {
      await dbRun(
        `INSERT INTO phone_codes (country_id, code, mask, min_digits, max_digits, example)
         VALUES (?, ?, ?, ?, ?, ?)`,
        cid,
        code,
        mask,
        minD,
        maxD,
        example,
      );
    }
  }

  const cities: Array<[string, string, string, number, number]> = [
    // Russia
    ['RU', 'Москва', 'Moscow', 55.7558, 37.6173],
    ['RU', 'Санкт-Петербург', 'Saint Petersburg', 59.9343, 30.3351],
    ['RU', 'Казань', 'Kazan', 55.7961, 49.1064],
    ['RU', 'Екатеринбург', 'Yekaterinburg', 56.8389, 60.6057],
    ['RU', 'Новосибирск', 'Novosibirsk', 55.0084, 82.9357],
    ['RU', 'Нижний Новгород', 'Nizhny Novgorod', 56.3269, 44.0059],
    ['RU', 'Самара', 'Samara', 53.1959, 50.1002],
    ['RU', 'Ростов-на-Дону', 'Rostov-on-Don', 47.2357, 39.7015],
    ['RU', 'Краснодар', 'Krasnodar', 45.0355, 38.9753],
    ['RU', 'Сочи', 'Sochi', 43.5855, 39.7231],
    ['RU', 'Уфа', 'Ufa', 54.7388, 55.9721],
    ['RU', 'Челябинск', 'Chelyabinsk', 55.1644, 61.4368],
    ['RU', 'Пермь', 'Perm', 58.0105, 56.2502],
    ['RU', 'Воронеж', 'Voronezh', 51.672, 39.1843],
    ['RU', 'Волгоград', 'Volgograd', 48.708, 44.5133],
    ['RU', 'Красноярск', 'Krasnoyarsk', 56.0153, 92.8932],
    ['RU', 'Калининград', 'Kaliningrad', 54.7104, 20.4522],
    ['RU', 'Владивосток', 'Vladivostok', 43.1155, 131.8855],
    ['RU', 'Тюмень', 'Tyumen', 57.1522, 65.5272],
    ['RU', 'Тольятти', 'Tolyatti', 53.5078, 49.4204],
    // Belarus
    ['BY', 'Минск', 'Minsk', 53.9006, 27.559],
    ['BY', 'Гомель', 'Gomel', 52.4412, 30.9878],
    ['BY', 'Брест', 'Brest', 52.0976, 23.7341],
    ['BY', 'Гродно', 'Grodno', 53.6694, 23.8131],
    ['BY', 'Витебск', 'Vitebsk', 55.1904, 30.2049],
    ['BY', 'Могилёв', 'Mogilev', 53.8981, 30.3325],
    // Kazakhstan
    ['KZ', 'Алматы', 'Almaty', 43.2389, 76.8897],
    ['KZ', 'Астана', 'Astana', 51.1694, 71.4491],
    ['KZ', 'Шымкент', 'Shymkent', 42.3417, 69.5901],
    ['KZ', 'Караганда', 'Karaganda', 49.8047, 73.1094],
    ['KZ', 'Актобе', 'Aktobe', 50.2839, 57.167],
    ['KZ', 'Атырау', 'Atyrau', 47.0945, 51.9238],
    // Serbia
    ['RS', 'Белград', 'Belgrade', 44.7866, 20.4489],
    ['RS', 'Нови-Сад', 'Novi Sad', 45.2671, 19.8335],
    ['RS', 'Ниш', 'Nis', 43.3209, 21.8958],
    ['RS', 'Крагуевац', 'Kragujevac', 44.0128, 20.9114],
    ['RS', 'Суботица', 'Subotica', 46.1005, 19.6651],
  ];

  for (const [iso, cityRu, cityEn, lat, lng] of cities) {
    const cid = countryIdByIso.get(iso);
    if (!cid) continue;
    await dbRun(
      `INSERT INTO cities (country_id, name_ru, name_en, lat, lng)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (country_id, name_ru) DO UPDATE SET name_en = COALESCE(cities.name_en, EXCLUDED.name_en)`,
      cid,
      cityRu,
      cityEn,
      lat,
      lng,
    );
  }

  const plates: Array<[string, string, string, string, string]> = [
    [
      'RU',
      'РФ стандартный (А123ВС777)',
      '^[АВЕКМНОРСТУХABEKMHOPCTYX]\\d{3}[АВЕКМНОРСТУХABEKMHOPCTYX]{2}\\d{2,3}$',
      'A000AA000',
      'А123ВС777',
    ],
    [
      'BY',
      'РБ стандартный (1234AB-7)',
      '^\\d{4}[ABEKMHOPCTXАВЕКМНОРСТХ]{2}-?[1-7]$',
      '0000AA-0',
      '1234AB-7',
    ],
    [
      'KZ',
      'РК стандартный (123ABC02)',
      '^\\d{3}[A-Z]{2,3}\\d{2}$',
      '000AAA00',
      '123ABC02',
    ],
    [
      'RS',
      'РС стандартный (BG 123-AB)',
      '^[A-ZŠĐČĆŽ]{2}-?\\d{3,4}-?[A-ZŠĐČĆŽ]{2}$',
      'AA-000-AA',
      'BG 123-AB',
    ],
  ];

  for (const [iso, nameRu, regex, mask, ex] of plates) {
    const cid = countryIdByIso.get(iso);
    if (!cid) continue;
    const existingPlate = await dbGet<{id: number}>(
      `SELECT id FROM license_plate_formats WHERE country_id = ?`,
      cid,
    );
    if (!existingPlate) {
      await dbRun(
        `INSERT INTO license_plate_formats (country_id, name_ru, regex, mask, example)
         VALUES (?, ?, ?, ?, ?)`,
        cid,
        nameRu,
        regex,
        mask,
        ex,
      );
    }
  }
}

export async function seedDemoData(): Promise<void> {
  const existingEvents = await dbGet<{cnt: number | string}>(
    `SELECT COUNT(*) AS cnt FROM events`,
  );
  if (Number(existingEvents?.cnt ?? 0) > 0) {
    await dbRun(
      `UPDATE users SET email = replace(email, '@startliga.ru', '@placefest.ru')
       WHERE is_demo = 1 AND email LIKE '%@startliga.ru'`,
    );
    await dbRun(
      `UPDATE notifications SET recipient_email = replace(recipient_email, '@startliga.ru', '@placefest.ru')
       WHERE recipient_email LIKE '%@startliga.ru'`,
    );
    const demoVenues: Array<[string, string, number, number]> = [
      ['Кубок Поволжья по автозвуку SPL', 'г. Казань, пр-т Ямашева, 115А (Ак Барс Арена)', 55.8209, 49.1605],
      ['Московский Тайм-Аттак Спринт', 'г. Москва, ул. Лужники, 24', 55.7158, 37.5537],
      ['Ночной маршрут: Белые ночи', 'г. Санкт-Петербург, Дворцовая площадь, 1', 59.9390, 30.3159],
      ['Выставка кастом-проектов «Юг-Авто»', 'г. Сочи, Триумфальная ул., 26', 43.4057, 39.9557],
      ['Интеллектуальный кубок «Лига Эрудитов»', 'г. Минск, пр-т Победителей, 111 (Минск-Арена)', 53.9362, 27.4819],
    ];
    for (const [title, addr, lat, lng] of demoVenues) {
      await dbRun(
        `UPDATE events SET venue_address = ?, venue_lat = ?, venue_lng = ?
         WHERE title = ? AND (venue_address IS NULL OR TRIM(venue_address) = '')`,
        addr,
        lat,
        lng,
        title,
      );
    }
    const demoStageSchedules: Array<[string, string, string, string, string, string, string]> = [
      ['Замер звукового давления (SPL)', '2027-05-15', '2027-05-15', '10:00', '15:00', '2027-05-10', 'Ак Барс Арена, Сектор SPL-A'],
      ['Качество инсталляции (баллы)', '2027-05-16', '2027-05-16', '11:00', '17:00', '2027-05-12', 'Ак Барс Арена, ПавильонSQ'],
      ['Этап 1: Конфигурация А (время, сек)', '2027-06-05', '2027-06-05', '09:30', '14:00', '2027-06-01', 'Лужники, Южное ядро'],
      ['Этап 2: Супер-слалом (время, сек)', '2027-06-06', '2027-06-06', '10:00', '16:30', '2027-06-03', 'Лужники, Площадка Р18'],
      ['Этап 1: Исторический центр', '2027-06-20', '2027-06-20', '21:00', '23:55', '2027-06-18', 'Дворцовая площадь, 1 (старт)'],
      ['Этап 2: Ночные мосты', '2027-06-21', '2027-06-21', '00:15', '03:00', '2027-06-18', 'Стрелка Васильевского острова'],
      ['Оценка жюри и зрителей', '2027-07-11', '2027-07-12', '12:00', '19:00', '2027-07-05', 'Сириус Автодром, Главная аллея'],
      ['Отборочный тур', '2027-04-25', '2027-04-25', '17:00', '20:30', '2027-04-22', 'Минск-Арена, Конференц-зал А'],
    ];
    for (const [stTitle, sDate, eDate, sTime, eTime, ddl, vAddr] of demoStageSchedules) {
      await dbRun(
        `UPDATE stages
         SET start_date = ?, end_date = ?, start_time = ?, end_time = ?,
             application_deadline = ?, venue_address = ?
         WHERE title = ? AND (start_date IS NULL OR TRIM(start_date) = '')`,
        sDate,
        eDate,
        sTime,
        eTime,
        ddl,
        vAddr,
        stTitle,
      );
    }
    return;
  }

  const insertDemoUser = async (email: string, fullName: string): Promise<number> => {
    const existing = await dbGet<{id: number}>(
      `SELECT id FROM users WHERE email = ?`,
      email,
    );
    if (existing) return existing.id;
    const res = await dbRun(
      `INSERT INTO users (email, full_name, password_hash, email_verified, pdn_consent, banned, is_demo)
       VALUES (?, ?, 'DEMO_ACCOUNT_USE_DEMO_LOGIN', 1, 1, 0, 1)`,
      email,
      fullName,
    );
    return res.lastInsertRowid;
  };

  const alexeyId = await insertDemoUser('alexey.org@placefest.ru', 'Алексей Соколов');
  const mariaId = await insertDemoUser('maria.judge@placefest.ru', 'Мария Волкова');
  const dmitryId = await insertDemoUser('dmitry.cap@placefest.ru', 'Дмитрий Орлов');
  const elenaId = await insertDemoUser('elena.racer@placefest.ru', 'Елена Морозова');
  const igorId = await insertDemoUser('igor.driver@placefest.ru', 'Игорь Кузнецов');
  const sergeyId = await insertDemoUser('sergey.team@placefest.ru', 'Сергей Белов');

  for (const uid of [alexeyId, mariaId, dmitryId, elenaId, igorId, sergeyId]) {
    await assignUserRole(uid, 'participant', 'global', null);
  }

  const getCityId = async (name: string) =>
    (await dbGet<{id: number; country_id: number}>(
      `SELECT id, country_id FROM cities WHERE name_ru = ?`,
      name,
    )) ?? {id: 1, country_id: 1};

  const [moscow, kazan, spb, sochi, minsk] = await Promise.all([
    getCityId('Москва'),
    getCityId('Казань'),
    getCityId('Санкт-Петербург'),
    getCityId('Сочи'),
    getCityId('Минск'),
  ]);

  const insertEvent = async (
    ownerId: number,
    title: string,
    description: string,
    format: string,
    countryId: number,
    cityId: number,
    startDate: string,
    endDate: string,
    deadline: string,
    autoAccept: number,
    teamLimit: number,
    allowStaff: number,
    inviteOnly: number,
    imageUrl: string,
    venueAddress: string,
    venueLat: number,
    venueLng: number,
  ) => {
    const res = await dbRun(
      `INSERT INTO events (
         owner_id, title, description, format, country_id, city_id,
         start_date, end_date, application_deadline, auto_accept, team_limit,
         allow_staff_participation, status, invite_only, image_url,
         venue_address, venue_lat, venue_lng
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?)`,
      ownerId,
      title,
      description,
      format,
      countryId,
      cityId,
      startDate,
      endDate,
      deadline,
      autoAccept,
      teamLimit,
      allowStaff,
      inviteOnly,
      imageUrl,
      venueAddress,
      venueLat,
      venueLng,
    );
    return res.lastInsertRowid;
  };

  const event1Id = await insertEvent(
    alexeyId,
    'Кубок Поволжья по автозвуку SPL',
    'Двухэтапное первенство по звуковому давлению (дБ) и качеству инсталляции. Несколько судей на площадке, открытый зачёт команд и личный зачёт.',
    'car_audio',
    kazan.country_id,
    kazan.id,
    '2027-05-15',
    '2027-05-16',
    '2027-05-10',
    1,
    4,
    0,
    0,
    '/src/assets/images/event_car_audio_1796582853863.jpg',
    'г. Казань, пр-т Ямашева, 115А (Ак Барс Арена)',
    55.8209,
    49.1605,
  );

  const event2Id = await insertEvent(
    dmitryId,
    'Московский Тайм-Аттак Спринт',
    'Серия хронометрируемых заездов на асфальтовой площадке со слаломными воротами. Суммирование сезонных баллов по лучшим этапам.',
    'sport',
    moscow.country_id,
    moscow.id,
    '2027-06-05',
    '2027-06-06',
    '2027-06-01',
    0,
    3,
    1,
    0,
    '/src/assets/images/event_motorsport_sprint_1796582854963.jpg',
    'г. Москва, ул. Лужники, 24',
    55.7158,
    37.5537,
  );

  const event3Id = await insertEvent(
    alexeyId,
    'Ночной маршрут: Белые ночи',
    'Городской командный квест по историческому центру Санкт-Петербурга. Последовательное прохождение контрольных точек с подсчётом баллов.',
    'city_quest',
    spb.country_id,
    spb.id,
    '2027-06-20',
    '2027-06-20',
    '2027-06-18',
    1,
    5,
    0,
    0,
    '/src/assets/images/event_city_quest_1796582855138.jpg',
    'г. Санкт-Петербург, Дворцовая площадь, 1',
    59.939,
    30.3159,
  );

  const event4Id = await insertEvent(
    elenaId,
    'Выставка кастом-проектов «Юг-Авто»',
    'Открытая выставка стенс-проектов и классических автомобилей в Сочи с экспертным и зрительским голосованием.',
    'tuning_expo',
    sochi.country_id,
    sochi.id,
    '2027-07-10',
    '2027-07-12',
    '2027-07-05',
    0,
    4,
    0,
    0,
    '/src/assets/images/event_auto_exhibition_1796582855289.jpg',
    'г. Сочи, Триумфальная ул., 26',
    43.4057,
    39.9557,
  );

  const event5Id = await insertEvent(
    mariaId,
    'Интеллектуальный кубок «Лига Эрудитов»',
    'Командный турнир из трёх раундов по логике, истории науки и автоспорту. Один день, строгий лимит состава до 6 человек.',
    'quiz',
    minsk.country_id,
    minsk.id,
    '2027-04-25',
    '2027-04-25',
    '2027-04-22',
    1,
    6,
    0,
    0,
    '/src/assets/images/event_quiz_arena_1796582855751.jpg',
    'г. Минск, пр-т Победителей, 111 (Минск-Арена)',
    53.9362,
    27.4819,
  );

  await assignUserRole(alexeyId, 'event_admin', 'event', event1Id);
  await assignUserRole(alexeyId, 'event_admin', 'event', event3Id);
  await assignUserRole(alexeyId, 'observer', 'event', event2Id);

  await assignUserRole(mariaId, 'judge', 'event', event1Id);
  await assignUserRole(mariaId, 'event_admin', 'event', event5Id);

  await assignUserRole(dmitryId, 'event_admin', 'event', event2Id);
  await assignUserRole(dmitryId, 'observer', 'event', event1Id);

  await assignUserRole(elenaId, 'event_admin', 'event', event4Id);
  await assignUserRole(elenaId, 'judge', 'event', event2Id);

  const insertField = async (
    eventId: number,
    fieldKey: string,
    type: string,
    label: string,
    required: number,
    validationRule: string | null,
    optionsJson: string | null,
    fieldOrder: number,
    dependsOnKey: string | null,
    dependsOnValue: string | null,
  ) => {
    const r = await dbRun(
      `INSERT INTO form_fields (
         event_id, field_key, type, label, required, validation_rule, options_json, field_order, depends_on_key, depends_on_value
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      eventId,
      fieldKey,
      type,
      label,
      required,
      validationRule,
      optionsJson,
      fieldOrder,
      dependsOnKey,
      dependsOnValue,
    );
    return r.lastInsertRowid;
  };

  const e1f1 = await insertField(event1Id, 'phone', 'phone', 'Контактный телефон', 1, null, null, 1, null, null);
  const e1f2 = await insertField(event1Id, 'plate', 'license_plate', 'Госномер автомобиля', 1, JSON.stringify({countryIso: 'RU'}), null, 2, null, null);
  const e1f3 = await insertField(event1Id, 'spl_class', 'select', 'Класс замера SPL', 1, null, JSON.stringify(['Любитель 2000', 'Профи 5000', 'Экстрим без лимита']), 3, null, null);
  const e1f4 = await insertField(event1Id, 'amp_watts', 'number', 'Суммарная мощность усилителей (Вт)', 1, JSON.stringify({min: 300, max: 35000}), null, 4, null, null);

  const e2f1 = await insertField(event2Id, 'phone', 'phone', 'Телефон пилота', 1, null, null, 1, null, null);
  const e2f2 = await insertField(event2Id, 'plate', 'license_plate', 'Госномер авто', 1, JSON.stringify({countryIso: 'RU'}), null, 2, null, null);
  const e2f3 = await insertField(event2Id, 'car_model', 'text', 'Марка и модель автомобиля', 1, null, null, 3, null, null);
  await insertField(event2Id, 'has_rollcage', 'checkbox', 'Установлен каркас безопасности', 0, null, null, 4, null, null);

  await insertField(event3Id, 'phone', 'phone', 'Телефон капитана / участника', 1, null, null, 1, null, null);
  await insertField(event3Id, 'transport', 'radio', 'Категория передвижения', 1, null, JSON.stringify(['Пешеходы', 'Велосипеды', 'Автомобили']), 2, null, null);
  await insertField(event3Id, 'plate_city', 'license_plate', 'Госномер авто (для авто-зачёта)', 1, JSON.stringify({countryIso: 'RU'}), null, 3, 'transport', 'Автомобили');

  await insertField(event4Id, 'phone', 'phone', 'Телефон владельца проекта', 1, null, null, 1, null, null);
  await insertField(event4Id, 'plate', 'license_plate', 'Госномер экспоната', 1, JSON.stringify({countryIso: 'RU'}), null, 2, null, null);
  await insertField(event4Id, 'build_year', 'number', 'Год выпуска автомобиля', 1, JSON.stringify({min: 1950, max: 2027}), null, 3, null, null);

  await insertField(event5Id, 'phone', 'phone', 'Контактный телефон', 1, null, null, 1, null, null);
  await insertField(event5Id, 'league', 'select', 'Дивизион квиза', 1, null, JSON.stringify(['Открытая лига', 'Корпоративный зачёт', 'Студенческая лига']), 2, null, null);

  const insertStage = async (
    eventId: number,
    order: number,
    title: string,
    metricType: string,
    judgesCount: number,
    status: string,
    publishedAt: string | null,
    schedule?: {
      startDate?: string;
      endDate?: string;
      startTime?: string;
      endTime?: string;
      deadline?: string;
      venueAddress?: string;
    },
  ) => {
    const r = await dbRun(
      `INSERT INTO stages (
        event_id, stage_order, title, metric_type, judges_count, status, published_at,
        start_date, end_date, start_time, end_time, application_deadline, venue_address
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      eventId,
      order,
      title,
      metricType,
      judgesCount,
      status,
      publishedAt,
      schedule?.startDate ?? null,
      schedule?.endDate ?? null,
      schedule?.startTime ?? null,
      schedule?.endTime ?? null,
      schedule?.deadline ?? null,
      schedule?.venueAddress ?? null,
    );
    return r.lastInsertRowid;
  };

  const e1s1 = await insertStage(event1Id, 1, 'Замер звукового давления (SPL)', 'db', 2, 'published', '2026-12-01T18:00:00Z', {
    startDate: '2027-05-15',
    endDate: '2027-05-15',
    startTime: '10:00',
    endTime: '15:00',
    deadline: '2027-05-10',
    venueAddress: 'Ак Барс Арена, Сектор SPL-A',
  });
  const e1s2 = await insertStage(event1Id, 2, 'Качество инсталляции (баллы)', 'points', 2, 'active', null, {
    startDate: '2027-05-16',
    endDate: '2027-05-16',
    startTime: '11:00',
    endTime: '17:00',
    deadline: '2027-05-12',
    venueAddress: 'Ак Барс Арена, Павильон SQ',
  });
  const e2s1 = await insertStage(event2Id, 1, 'Этап 1: Конфигурация А (время, сек)', 'time', 1, 'published', '2026-12-02T17:00:00Z', {
    startDate: '2027-06-05',
    endDate: '2027-06-05',
    startTime: '09:30',
    endTime: '14:00',
    deadline: '2027-06-01',
    venueAddress: 'Лужники, Южное ядро',
  });
  const e2s2 = await insertStage(event2Id, 2, 'Этап 2: Супер-слалом (время, сек)', 'time', 1, 'published', '2026-12-03T17:00:00Z', {
    startDate: '2027-06-06',
    endDate: '2027-06-06',
    startTime: '10:00',
    endTime: '16:30',
    deadline: '2027-06-03',
    venueAddress: 'Лужники, Площадка Р18',
  });

  await insertStage(event3Id, 1, 'Этап 1: Исторический центр', 'points', 1, 'active', null, {
    startDate: '2027-06-20',
    endDate: '2027-06-20',
    startTime: '21:00',
    endTime: '23:55',
    deadline: '2027-06-18',
    venueAddress: 'Дворцовая площадь, 1 (старт)',
  });
  await insertStage(event3Id, 2, 'Этап 2: Ночные мосты', 'points', 1, 'pending', null, {
    startDate: '2027-06-21',
    endDate: '2027-06-21',
    startTime: '00:15',
    endTime: '03:00',
    deadline: '2027-06-18',
    venueAddress: 'Стрелка Васильевского острова',
  });
  await insertStage(event4Id, 1, 'Оценка жюри и зрителей', 'vote', 3, 'active', null, {
    startDate: '2027-07-11',
    endDate: '2027-07-12',
    startTime: '12:00',
    endTime: '19:00',
    deadline: '2027-07-05',
    venueAddress: 'Сириус Автодром, Главная аллея',
  });
  await insertStage(event5Id, 1, 'Отборочный тур', 'points', 1, 'active', null, {
    startDate: '2027-04-25',
    endDate: '2027-04-25',
    startTime: '17:00',
    endTime: '20:30',
    deadline: '2027-04-22',
    venueAddress: 'Минск-Арена, Конференц-зал А',
  });

  const insertApp = async (
    eventId: number,
    userId: number,
    status: string,
    teamName: string,
    isCaptain: number,
  ) => {
    const r = await dbRun(
      `INSERT INTO applications (event_id, user_id, status, team_name, is_captain, pdn_consent, submitted_at)
       VALUES (?, ?, ?, ?, ?, 1, datetime('now'))`,
      eventId,
      userId,
      status,
      teamName,
      isCaptain,
    );
    return r.lastInsertRowid;
  };

  const insertVal = (appId: number, fieldId: number, value: string) =>
    dbRun(
      `INSERT INTO application_values (application_id, form_field_id, value) VALUES (?, ?, ?)`,
      appId,
      fieldId,
      value,
    );

  const insertTeam = async (eventId: number, name: string, captainId: number) => {
    const r = await dbRun(
      `INSERT INTO teams (event_id, name, captain_user_id) VALUES (?, ?, ?)`,
      eventId,
      name,
      captainId,
    );
    return r.lastInsertRowid;
  };

  const insertMember = (teamId: number, userId: number, source: string) =>
    dbRun(
      `INSERT INTO team_members (team_id, user_id, source) VALUES (?, ?, ?)`,
      teamId,
      userId,
      source,
    );

  const a1Elena = await insertApp(event1Id, elenaId, 'accepted', 'BassLab Kazan', 1);
  await insertVal(a1Elena, e1f1, '+7 (917) 330-11-22');
  await insertVal(a1Elena, e1f2, 'К777ХН116');
  await insertVal(a1Elena, e1f3, 'Профи 5000');
  await insertVal(a1Elena, e1f4, '4800');

  const a1Igor = await insertApp(event1Id, igorId, 'accepted', 'BassLab Kazan', 0);
  await insertVal(a1Igor, e1f1, '+7 (917) 881-44-09');
  await insertVal(a1Igor, e1f2, 'М450АВ116');
  await insertVal(a1Igor, e1f3, 'Любитель 2000');
  await insertVal(a1Igor, e1f4, '1950');

  const a1Sergey = await insertApp(event1Id, sergeyId, 'accepted', 'ВолгаЗвук', 1);
  await insertVal(a1Sergey, e1f1, '+7 (927) 602-55-10');
  await insertVal(a1Sergey, e1f2, 'О901ТТ716');
  await insertVal(a1Sergey, e1f3, 'Профи 5000');
  await insertVal(a1Sergey, e1f4, '5000');

  const teamBassLab = await insertTeam(event1Id, 'BassLab Kazan', elenaId);
  await insertMember(teamBassLab, elenaId, 'direct');
  await insertMember(teamBassLab, igorId, 'invite');
  const teamVolga = await insertTeam(event1Id, 'ВолгаЗвук', sergeyId);
  await insertMember(teamVolga, sergeyId, 'direct');

  const a2Alexey = await insertApp(event2Id, alexeyId, 'accepted', 'Apex Racing', 1);
  await insertVal(a2Alexey, e2f1, '+7 (916) 450-12-34');
  await insertVal(a2Alexey, e2f2, 'А123ВС777');
  await insertVal(a2Alexey, e2f3, 'BMW M2 Competition');

  const a2Igor = await insertApp(event2Id, igorId, 'accepted', 'Apex Racing', 0);
  await insertVal(a2Igor, e2f1, '+7 (917) 881-44-09');
  await insertVal(a2Igor, e2f2, 'У555КМ799');
  await insertVal(a2Igor, e2f3, 'Subaru WRX STI');

  const a2Dmitry = await insertApp(event2Id, dmitryId, 'accepted', 'ТрекМастер', 1);
  await insertVal(a2Dmitry, e2f1, '+7 (903) 711-09-88');
  await insertVal(a2Dmitry, e2f2, 'Е808РН777');
  await insertVal(a2Dmitry, e2f3, 'Porsche 718 Cayman');

  const a2Sergey = await insertApp(event2Id, sergeyId, 'submitted', 'ТрекМастер', 0);
  await insertVal(a2Sergey, e2f1, '+7 (927) 602-55-10');
  await insertVal(a2Sergey, e2f2, 'Т312МА797');
  await insertVal(a2Sergey, e2f3, 'VW Golf R');

  const teamApex = await insertTeam(event2Id, 'Apex Racing', alexeyId);
  await insertMember(teamApex, alexeyId, 'direct');
  await insertMember(teamApex, igorId, 'invite');
  const teamTrack = await insertTeam(event2Id, 'ТрекМастер', dmitryId);
  await insertMember(teamTrack, dmitryId, 'direct');

  await dbRun(
    `INSERT INTO invites (event_id, team_id, captain_user_id, token, expires_at, usage_limit, used_count)
     VALUES (?, ?, ?, 'APEX-SPRINT-2027', '2027-06-01', 5, 1)`,
    event2Id,
    teamApex,
    alexeyId,
  );

  await dbRun(
    `INSERT INTO invites (event_id, team_id, captain_user_id, token, expires_at, usage_limit, used_count)
     VALUES (?, ?, ?, 'BASSLAB-SPL-2027', '2027-05-10', 4, 1)`,
    event1Id,
    teamBassLab,
    elenaId,
  );

  const insertRes = (
    stageId: number,
    appId: number,
    judgeId: number,
    val: number,
    note: string,
  ) =>
    dbRun(
      `INSERT INTO results (stage_id, application_id, judge_id, metric_value, note) VALUES (?, ?, ?, ?, ?)`,
      stageId,
      appId,
      judgeId,
      val,
      note,
    );

  await insertRes(e1s1, a1Elena, mariaId, 154.6, 'Чистый замер, без клиппинга');
  await insertRes(e1s1, a1Sergey, mariaId, 154.6, 'Ничья по пиковому значению');
  await insertRes(e1s1, a1Igor, mariaId, 149.2, 'Стабильный рез');

  await insertRes(e1s2, a1Elena, mariaId, 92.5, 'Отличная укладка кабеля');
  await insertRes(e1s2, a1Sergey, mariaId, 88.0, 'Мелкие замечания по предохранителям');

  await insertRes(e2s1, a2Alexey, elenaId, 54.18, 'Сухой асфальт');
  await insertRes(e2s1, a2Dmitry, elenaId, 53.85, 'Лучший сектор 2');
  await insertRes(e2s1, a2Igor, elenaId, 56.42, 'Сбит конус (+2с учтено)');

  await insertRes(e2s2, a2Alexey, elenaId, 51.9, 'Чистый круг');
  await insertRes(e2s2, a2Dmitry, elenaId, 52.34, 'Небольшой занос');
  await insertRes(e2s2, a2Igor, elenaId, 54.1, 'Улучшение на 2.3 сек');

  await dbRun(
    `INSERT INTO season_rules (event_id, name, rule_definition, version, active)
     VALUES (?, ?, ?, 1, 1)`,
    event1Id,
    'Сумма очков этапов + бонус за полное участие',
    JSON.stringify({
      mode: 'sum',
      participationBonus: 2,
      allStagesBonus: 5,
    }),
  );

  await dbRun(
    `INSERT INTO season_rules (event_id, name, rule_definition, version, active)
     VALUES (?, ?, ?, 1, 1)`,
    event2Id,
    'Итоговый кубок по формуле (s1 + s2 + bonus)',
    JSON.stringify({
      mode: 'formula',
      participationBonus: 0,
      allStagesBonus: 5,
      formula: 's1 + s2 + bonus',
    }),
  );

  await dbRun(
    `INSERT INTO season_standings (event_id, application_id, score, place, tie_note, rule_version)
     VALUES (?, ?, ?, ?, NULL, 1)`,
    event2Id,
    a2Dmitry,
    48,
    1,
  );
  await dbRun(
    `INSERT INTO season_standings (event_id, application_id, score, place, tie_note, rule_version)
     VALUES (?, ?, ?, ?, NULL, 1)`,
    event2Id,
    a2Alexey,
    48,
    1,
  );
  await dbRun(
    `INSERT INTO season_standings (event_id, application_id, score, place, tie_note, rule_version)
     VALUES (?, ?, ?, ?, NULL, 1)`,
    event2Id,
    a2Igor,
    35,
    3,
  );

  await dbRun(
    `INSERT INTO audit_logs (event_id, entity, entity_id, user_id, action, old_value, new_value)
     VALUES (?, 'result', ?, ?, 'CREATE', NULL, ?)`,
    event1Id,
    a1Elena,
    mariaId,
    JSON.stringify({stageId: e1s1, value: 154.6}),
  );
  await dbRun(
    `INSERT INTO audit_logs (event_id, entity, entity_id, user_id, action, old_value, new_value)
     VALUES (?, 'result', ?, ?, 'UPDATE', ?, ?)`,
    event2Id,
    a2Dmitry,
    elenaId,
    JSON.stringify({stageId: e2s1, value: 54.02}),
    JSON.stringify({stageId: e2s1, value: 53.85}),
  );

  await dbRun(
    `INSERT INTO notifications (user_id, recipient_email, type, channel, subject, body, event_id)
     VALUES (?, ?, 'application_accepted', 'email', ?, ?, ?)`,
    alexeyId,
    'alexey.org@placefest.ru',
    'Заявка принята: Московский Тайм-Аттак Спринт',
    'Ваша заявка #4 в команду «Apex Racing» принята организатором.',
    event2Id,
  );
}

export async function seedDictionariesAndDemoData(options?: {
  includeDemo?: boolean;
}): Promise<void> {
  await seedDictionaries();
  const shouldSeedDemo =
    options?.includeDemo ?? process.env.DISABLE_DEMO_SEED !== 'true';
  if (shouldSeedDemo) {
    await seedDemoData();
  }
}
