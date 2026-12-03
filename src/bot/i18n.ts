import type { ClientLanguage } from '@/db/schema';

export const BOT_TEXTS = {
  ru: {
    welcomeChooseLang:
      'Добро пожаловать в <b>COMBO.UZ</b> — производство и установка жалюзи и рулонных штор в Ташкенте.\n\nВыберите язык общения:',
    langSaved: 'Язык установлен: Русский.',
    mainMenuTitle: 'Выберите действие (или откройте Mini App для быстрой записи):',
    btnMiniApp: 'Открыть Mini App · Запись',
    btnOpenMiniAppBookings: 'Открыть «Мои заявки» в Mini App',
    btnBook: 'Вызвать специалиста',
    btnMyBookings: 'Мои заявки',
    btnChangeLang: 'Tilni tanlash (RU / UZ)',
    btnCancelFlow: 'Отменить оформление',
    linkedBooking: (id: number, date: string, slot: string) =>
      `Telegram успешно привязан к вашей заявке <b>#${id}</b> (${date}, ${slot}).\nТеперь вы будете получать уведомления о подтверждении, переносах времени и готовности заказа прямо здесь.`,
    linkedBookingNotFound:
      'Заявка не найдена, но ваш Telegram сохранен. Вы можете оформить новый выезд специалиста ниже.',
    stepSpecialist:
      'Выберите специалиста для выезда (по желанию) или нажмите «Любой свободный специалист»:',
    anySpecialist: 'Любой свободный специалист',
    stepDate: 'Шаг 1/5. Выберите удобную дату выезда специалиста (Ташкент):',
    noDatesAvailable: 'К сожалению, на ближайшие дни свободных слотов нет. Пожалуйста, свяжитесь с нами по телефону.',
    stepSlot: (dateLabel: string) =>
      `Шаг 2/5. Дата: <b>${dateLabel}</b>\nВыберите свободный временной интервал:`,
    noSlotsForDay: 'На эту дату свободных слотов не осталось. Выберите другой день:',
    stepProduct: 'Шаг 3/5. Какие системы жалюзи вас интересуют?',
    stepPhone:
      'Шаг 4/5. Нажмите кнопку ниже, чтобы отправить номер телефона, или введите его вручную в формате <code>+998901234567</code>:',
    btnShareContact: 'Отправить контакт',
    invalidPhone: 'Неверный формат номера. Введите телефон Узбекистана, например: +998901234567',
    stepDistrict: 'Шаг 5/5. Выберите район Ташкента:',
    stepAddress: 'Введите точный адрес (улица, дом, ориентир, квартира) или отправьте геолокацию:',
    confirmTitle: 'Проверьте данные заявки:',
    visitFeeNotice:
      'При заказе — замер, установка и помощь дизайнера бесплатно.\nПри отсутствии заказа услуга выезда специалиста — 100 000 UZS.',
    btnConfirmBooking: 'Подтвердить запись',
    btnRestartBooking: 'Начать заново',
    bookingCreated: (id: number, date: string, slot: string) =>
      `Заявка <b>#${id}</b> успешно оформлена!\nДата выезда: <b>${date}, ${slot}</b>\nСпециалист свяжется и напомнит о визите за 2 часа.`,
    slotTakenError:
      'К сожалению, выбранный слот только что был занят. Пожалуйста, выберите другое время.',
    noBookings: 'У вас пока нет активных или прошлых заявок.',
    myBookingsHeader: '<b>Ваши заявки в COMBO.UZ:</b>',
    btnCancelBooking: 'Отменить заявку',
    btnRequestReschedule: 'Запросить перенос',
    bookingCanceled: (id: number) => `Заявка #${id} отменена.`,
    rescheduleRequested: (id: number) =>
      `Запрос на перенос заявки #${id} отправлен администратору. Мы подберем новое удобное время и сообщим вам.`,
    visitConfirmedByClient: (id: number) =>
      `Спасибо! Вы подтвердили время выезда по заявке #${id}.`,
    flowCanceled: 'Оформление отменено.',
  },
  uz: {
    welcomeChooseLang:
      "<b>COMBO.UZ</b>ga xush kelibsiz — Toshkentda jalyuzi va rulonli pardalar ishlab chiqarish va o'rnatish.\n\nMuloqot tilini tanlang:",
    langSaved: "Til tanlandi: O'zbekcha.",
    mainMenuTitle: 'Kerakli bo‘limni tanlang (yoki tezkor yozilish uchun Mini Appni oching):',
    btnMiniApp: 'Mini App · Tezkor yozilish',
    btnOpenMiniAppBookings: 'Mini Appda «Mening arizalarim»ni ochish',
    btnBook: 'Mutaxassis chaqirish',
    btnMyBookings: 'Mening arizalarim',
    btnChangeLang: 'Язык (RU / UZ)',
    btnCancelFlow: 'Bekor qilish',
    linkedBooking: (id: number, date: string, slot: string) =>
      `Telegram profilingiz <b>#${id}</b>-raqamli arizaga muvaffaqiyatli ulandi (${date}, ${slot}).\nEndi tasdiqlash, vaqt ko'chirilishi va buyurtma holati haqida xabarlarni shu yerda olasiz.`,
    linkedBookingNotFound:
      "Ariza topilmadi, lekin profilingiz saqlandi. Quyida yangi o'lchov chaqiruvini rasmiylashtirishingiz mumkin.",
    stepSpecialist:
      "Tashrif uchun mutaxassisni tanlang (ixtiyoriy) yoki «Istalgan bo'sh mutaxassis» tugmasini bosing:",
    anySpecialist: "Istalgan bo'sh mutaxassis",
    stepDate: '1/5-qadam. Mutaxassis tashrifi uchun qulay sanani tanlang (Toshkent):',
    noDatesAvailable:
      "Afsuski, yaqin kunlarda bo'sh vaqtlar qolmadi. Iltimos, telefon orqali bog'laning.",
    stepSlot: (dateLabel: string) =>
      `2/5-qadam. Sana: <b>${dateLabel}</b>\nBo'sh vaqt oralig'ini tanlang:`,
    noSlotsForDay: "Bu sanada bo'sh vaqt qolmadi. Boshqa kunni tanlang:",
    stepProduct: '3/5-qadam. Qaysi turdagi jalyuzi tizimi sizni qiziqtiradi?',
    stepPhone:
      "4/5-qadam. Telefon raqamingizni yuborish uchun quyidagi tugmani bosing yoki <code>+998901234567</code> shaklida yozing:",
    btnShareContact: 'Kontaktni yuborish',
    invalidPhone: "Raqam formati noto'g'ri. O'zbekiston raqamini kiriting, masalan: +998901234567",
    stepDistrict: '5/5-qadam. Toshkent tumanini tanlang:',
    stepAddress: "Aniq manzilni yozing (ko'cha, uy, mo'ljal) yoki geolokatsiya yuboring:",
    confirmTitle: "Ariza ma'lumotlarini tekshiring:",
    visitFeeNotice:
      "Buyurtma berilganda — o'lchov, o'rnatish va dizayner yordami bepul.\nBuyurtma berilmagan taqdirda mutaxassis tashrifi xizmati — 100 000 UZS.",
    btnConfirmBooking: 'Arizani tasdiqlash',
    btnRestartBooking: 'Qaytadan boshlash',
    bookingCreated: (id: number, date: string, slot: string) =>
      `Ariza <b>#${id}</b> muvaffaqiyatli yaratildi!\nTashrif vaqti: <b>${date}, ${slot}</b>\nTashrifdan 2 soat oldin eslatma yuboramiz.`,
    slotTakenError:
      "Afsuski, tanlangan vaqt hozirgina band bo'ldi. Iltimos, boshqa vaqtni tanlang.",
    noBookings: "Sizda hozircha faol yoki avvalgi arizalar yo'q.",
    myBookingsHeader: '<b>COMBO.UZ dagi arizalaringiz:</b>',
    btnCancelBooking: 'Arizani bekor qilish',
    btnRequestReschedule: "Vaqtni ko'chirish",
    bookingCanceled: (id: number) => `Ariza #${id} bekor qilindi.`,
    rescheduleRequested: (id: number) =>
      `Ariza #${id} bo'yicha vaqtni ko'chirish so'rovi adminga yuborildi. Tez orada sizga yangi vaqt taklif qilamiz.`,
    visitConfirmedByClient: (id: number) =>
      `Rahmat! #${id}-ariza bo'yicha tashrif vaqtini tasdiqladingiz.`,
    flowCanceled: 'Jarayon bekor qilindi.',
  },
} as const;

export function getBotTexts(lang: ClientLanguage) {
  return BOT_TEXTS[lang] ?? BOT_TEXTS.ru;
}
