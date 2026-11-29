import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import '../data/api.dart';

enum PartnerRole {
  director('DIREKTOR', 'Bahrom Jo‘rayev', 519204, 'zomin.direktor@sihhat.uz'),
  reception('RESEPSHN', 'Malika Umarova', 682011, 'zomin.resepshn@sihhat.uz'),
  accountant('HISOBCHI', 'Jamshid Xolmatov', 840192, 'zomin.hisobchi@sihhat.uz');

  final String badge;
  final String defaultName;
  final int defaultPublicId;
  final String defaultLogin;
  const PartnerRole(
    this.badge,
    this.defaultName,
    this.defaultPublicId,
    this.defaultLogin,
  );
}

class PartnerPaymentEntry {
  final String id;
  final String methodLabel;
  final String receiptCode;
  final String timestamp;
  final int amountSom;
  bool confirmedByDirector;
  bool corrected;

  PartnerPaymentEntry({
    required this.id,
    required this.methodLabel,
    required this.receiptCode,
    required this.timestamp,
    required this.amountSom,
    this.confirmedByDirector = true,
    this.corrected = false,
  });
}

class PartnerBooking {
  final String id;
  final String reference; // e.g. BR-48219
  String guestName;
  String phone;
  String passport;
  String pinfl;
  String birthDate;
  String roomCode;
  String roomTitle;
  String placementType; // 'Butun xona' or '1 kishilik koyka'
  int bedNumber; // 0 for whole room, 1..4 for koyka
  String checkIn;
  String checkOut;
  int nights;
  int totalSom;
  int paidSom;
  String source; // 'Mobil ilova', 'Kasaba uyushmasi', 'Telefon bron'
  String sourceDetail;
  String status; // 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'UNPAID'
  final int customerPublicId;
  final List<PartnerPaymentEntry> payments;

  PartnerBooking({
    required this.id,
    required this.reference,
    required this.guestName,
    required this.phone,
    required this.passport,
    required this.pinfl,
    required this.birthDate,
    required this.roomCode,
    required this.roomTitle,
    required this.placementType,
    required this.bedNumber,
    required this.checkIn,
    required this.checkOut,
    required this.nights,
    required this.totalSom,
    required this.paidSom,
    required this.source,
    required this.sourceDetail,
    required this.status,
    required this.customerPublicId,
    required this.payments,
  });

  int get remainingSom => max(0, totalSom - paidSom);
}

class PartnerBedSlot {
  final int bedIndex; // 1..4
  String? bookingRef;
  String? guestName;
  String? sourceLabel;
  String? passport;
  String? dateRange;

  PartnerBedSlot({
    required this.bedIndex,
    this.bookingRef,
    this.guestName,
    this.sourceLabel,
    this.passport,
    this.dateRange,
  });

  bool get isOccupied => guestName != null && guestName!.isNotEmpty;
}

class PartnerRoom {
  final String code;
  final String title;
  final String subtitle;
  final bool isKoykaRoom;
  final String genderLabel; // 'Umumiy', 'Erkaklar xonasi', 'Ayollar xonasi'
  final int capacity;
  final int pricePerNightSom;
  bool inMaintenance;
  String? maintenanceReason;
  final List<PartnerBedSlot> beds;
  final List<String> dayStates; // 6 days: 'BAND', 'KOYKA', 'FREE', 'WAIT', 'MAINT'

  PartnerRoom({
    required this.code,
    required this.title,
    required this.subtitle,
    required this.isKoykaRoom,
    required this.genderLabel,
    required this.capacity,
    required this.pricePerNightSom,
    required this.beds,
    required this.dayStates,
    this.inMaintenance = false,
    this.maintenanceReason,
  });

  int get occupiedBeds => beds.where((b) => b.isOccupied).length;
  int get freeBeds => max(0, capacity - occupiedBeds);
}

class PartnerWaitlistLead {
  final String id;
  final String name;
  final String phone;
  final String requestedDate;
  final String placementPreference;
  final String specialtyNote;
  final bool isSixMonthRecall;
  bool converted;

  PartnerWaitlistLead({
    required this.id,
    required this.name,
    required this.phone,
    required this.requestedDate,
    required this.placementPreference,
    required this.specialtyNote,
    this.isSixMonthRecall = false,
    this.converted = false,
  });
}

class PartnerUnionQuota {
  final String id;
  final String organization;
  final String contractCode;
  final String contactPhone;
  final int totalVouchers;
  int usedVouchers;

  PartnerUnionQuota({
    required this.id,
    required this.organization,
    required this.contractCode,
    required this.contactPhone,
    required this.totalVouchers,
    required this.usedVouchers,
  });

  int get remaining => max(0, totalVouchers - usedVouchers);
  double get ratio =>
      totalVouchers == 0 ? 0 : (usedVouchers / totalVouchers).clamp(0.0, 1.0);
}

class PartnerStaffMember {
  final String id;
  final String name;
  final int publicId;
  final String roleLabel;
  final String permissionsNote;
  final bool isOnline;

  PartnerStaffMember({
    required this.id,
    required this.name,
    required this.publicId,
    required this.roleLabel,
    required this.permissionsNote,
    this.isOnline = true,
  });
}

class PartnerDeviceSession {
  final String id;
  final String title;
  final String subtitle;
  final bool isCurrent;
  final bool isMobile;

  PartnerDeviceSession({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.isCurrent,
    required this.isMobile,
  });
}

class PartnerChatMsg {
  final String sender;
  final String text;
  final String time;
  final bool isStaff;
  final bool isSystem;

  PartnerChatMsg({
    required this.sender,
    required this.text,
    required this.time,
    this.isStaff = false,
    this.isSystem = false,
  });
}

class PartnerTariff {
  final String id;
  String title;
  String included;
  String mode; // 'Butun xona' or '1 kishilik koyka'
  int priceSom;

  PartnerTariff({
    required this.id,
    required this.title,
    required this.included,
    required this.mode,
    required this.priceSom,
  });
}

class PartnerNotificationItem {
  final String id;
  final String title;
  final String body;
  final String time;
  final String icon;
  bool unread;

  PartnerNotificationItem({
    required this.id,
    required this.title,
    required this.body,
    required this.time,
    required this.icon,
    this.unread = true,
  });
}

String formatSom(num amount) {
  final n = amount.round();
  final s = n.abs().toString().replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+(?!\d))'),
    (_) => ' ',
  );
  return '${n < 0 ? '−' : ''}$s so‘m';
}

class PartnerStore extends ChangeNotifier {
  static const MethodChannel _notifChannel = MethodChannel(
    'uz.sihhat/notifications',
  );
  static const MethodChannel _pickerChannel = MethodChannel(
    'uz.sihhat/image_picker',
  );

  final Api api;

  bool isDark = true; // T6 Tungi Aurora default, false = Y6 Kunduzgi
  bool isAuthenticated = false;
  bool biometricEnabled = true;
  bool offlineCacheReady = true;
  bool telegramConnected = true;

  PartnerRole role = PartnerRole.director;
  String staffName = PartnerRole.director.defaultName;
  int staffPublicId = PartnerRole.director.defaultPublicId;
  String staffEmail = PartnerRole.director.defaultLogin;

  int activeTab = 0;
  int cabinetSubTab = 0; // 0: Moliya, 1: Profil, 2: Yordam Chat, 3: Jamoa & Auth
  int todaySubTab = 0; // 0: Keladiganlar, 1: Ketadiganlar, 2: To'lovi qolgan, 3: QR Skaner
  int crmSubTab = 0; // 0: Bronlar, 1: Kutish & CRM, 2: Profsoyuz

  final List<String> sanatoriums = [
    'Zomin Sog‘lomlik Maskani · Jizzax',
    'Chimyon Sanatoriyasi · Farg‘ona',
    'Chortoq Mineral Kurorti · Namangan',
  ];
  String activeSanatorium = 'Zomin Sog‘lomlik Maskani · Jizzax';

  String selectedRoomCode = '104';
  String shaxmatkaRangeLabel = '22-Noyabr — 28-Noyabr 2026';
  int reportPeriodIdx = 3; // 0: Bugun, 1: 7 kun, 2: 30 kun, 3: Noyabr, 4: 90 kun
  bool compareWithPreviousPeriod = true;

  final List<String> activeSpecialties = [
    'Nafas yo‘llari va Tuzli g‘or',
    'Bel va bo‘g‘im (tayanch-harakat)',
    'Asab tizimi va stress',
    'Yurak-qon tomir profilaktikasi',
  ];
  final List<String> allSpecialties = [
    'Nafas yo‘llari va Tuzli g‘or',
    'Bel va bo‘g‘im (tayanch-harakat)',
    'Asab tizimi va stress',
    'Yurak-qon tomir profilaktikasi',
    'Oshqozon-ichak va mineral suv',
    'Bolalar salomatligi',
  ];

  int uploadedPhotosCount = 18;
  final List<String> customPhotoDataUrls = [];

  late final List<PartnerBooking> bookings;
  late final List<PartnerRoom> rooms;
  late final List<PartnerWaitlistLead> waitlist;
  late final List<PartnerUnionQuota> unionQuotas;
  late final List<PartnerStaffMember> staffList;
  late final List<PartnerDeviceSession> devices;
  late final List<PartnerChatMsg> chatMessages;
  late final List<PartnerTariff> tariffs;
  late final List<PartnerNotificationItem> notifications;

  PartnerStore({required this.api}) {
    _seedInitialData();
  }

  void _seedInitialData() {
    bookings = [
      PartnerBooking(
        id: 'bk-48219',
        reference: 'BR-48219',
        guestName: 'Mirsaid Ibrohimov',
        phone: '+998 90 123 45 67',
        passport: 'AD 4829104',
        pinfl: '31408851920041',
        birthDate: '14.08.1995',
        roomCode: '201',
        roomTitle: '201-xona · Standart (Butun xona · 2 kishi)',
        placementType: 'Butun xona',
        bedNumber: 0,
        checkIn: '05.12.2026',
        checkOut: '15.12.2026',
        nights: 10,
        totalSom: 4500000,
        paidSom: 4500000,
        source: 'Mobil ilova',
        sourceDetail: 'TezCheck Onlayn · 0% komissiya',
        status: 'CONFIRMED',
        customerPublicId: 482910,
        payments: [
          PartnerPaymentEntry(
            id: 'pay-1',
            methodLabel: 'Onlayn to‘lov · TezCheck (Uzcard)',
            receiptCode: 'TZ-994821',
            timestamp: '29.11.2026 · 10:14',
            amountSom: 4500000,
            confirmedByDirector: true,
          ),
        ],
      ),
      PartnerBooking(
        id: 'bk-73904',
        reference: 'BR-73904',
        guestName: 'Karimov Rustam Abdullayevich',
        phone: '+998 90 345 11 22',
        passport: 'AD 3190412',
        pinfl: '31408851920041',
        birthDate: '14.08.1985',
        roomCode: '104',
        roomTitle: '104-xona · 1-koyka (Erkaklar xonasi)',
        placementType: '1 kishilik koyka',
        bedNumber: 1,
        checkIn: '22.11.2026',
        checkOut: '29.11.2026',
        nights: 7,
        totalSom: 2660000,
        paidSom: 2660000,
        source: 'Kasaba uyushmasi',
        sourceDetail: 'Navoiy KMK Kasaba uyushmasi (#NKMK-2026/14)',
        status: 'CONFIRMED',
        customerPublicId: 319041,
        payments: [
          PartnerPaymentEntry(
            id: 'pay-2',
            methodLabel: 'Shartnoma / Profsoyuz kvotasi',
            receiptCode: 'PU-88412',
            timestamp: '22.11.2026 · 09:15',
            amountSom: 2000000,
            confirmedByDirector: true,
          ),
          PartnerPaymentEntry(
            id: 'pay-3',
            methodLabel: 'Joyida to‘lov · Terminal (Uzcard)',
            receiptCode: 'Chek #004918',
            timestamp: '22.11.2026 · 09:20',
            amountSom: 660000,
            confirmedByDirector: true,
          ),
        ],
      ),
      PartnerBooking(
        id: 'bk-61520',
        reference: 'BR-61520',
        guestName: 'Dilfuza Saidova',
        phone: '+998 97 400 11 22',
        passport: 'AC 1190442',
        pinfl: '42105901820019',
        birthDate: '21.05.1990',
        roomCode: '105',
        roomTitle: '105-xona · 2-koyka (Ayollar xonasi)',
        placementType: '1 kishilik koyka',
        bedNumber: 2,
        checkIn: '24.11.2026',
        checkOut: '01.12.2026',
        nights: 7,
        totalSom: 2660000,
        paidSom: 2000000,
        source: 'Telefon bron',
        sourceDetail: 'Qabulxona orqali band qilingan',
        status: 'UNPAID',
        customerPublicId: 615204,
        payments: [
          PartnerPaymentEntry(
            id: 'pay-4',
            methodLabel: 'Oldindan o‘tkazma (Click)',
            receiptCode: 'CL-77120',
            timestamp: '24.11.2026 · 11:05',
            amountSom: 2000000,
            confirmedByDirector: true,
          ),
          PartnerPaymentEntry(
            id: 'pay-5',
            methodLabel: 'Joyida terminal (Uzcard) · Kassa qaydi',
            receiptCode: 'Chek #005102',
            timestamp: '29.11.2026 · 11:40',
            amountSom: 660000,
            confirmedByDirector: false,
          ),
        ],
      ),
      PartnerBooking(
        id: 'bk-51209',
        reference: 'BR-51209',
        guestName: 'Otabek Nurmatov',
        phone: '+998 93 512 09 00',
        passport: 'AB 3319021',
        pinfl: '30911881400025',
        birthDate: '09.11.1988',
        roomCode: '104',
        roomTitle: '104-xona · 2-koyka (Erkaklar xonasi)',
        placementType: '1 kishilik koyka',
        bedNumber: 2,
        checkIn: '21.11.2026',
        checkOut: '29.11.2026',
        nights: 8,
        totalSom: 3040000,
        paidSom: 3040000,
        source: 'Mobil ilova',
        sourceDetail: 'Ilova QR-Vaucher',
        status: 'CHECKED_IN',
        customerPublicId: 512093,
        payments: [
          PartnerPaymentEntry(
            id: 'pay-6',
            methodLabel: 'Onlayn to‘lov · Payme',
            receiptCode: 'PM-44109',
            timestamp: '21.11.2026 · 13:10',
            amountSom: 3040000,
            confirmedByDirector: true,
          ),
        ],
      ),
      PartnerBooking(
        id: 'bk-59104',
        reference: 'BR-59104',
        guestName: 'Anvar Qodirov',
        phone: '+998 99 811 22 33',
        passport: 'AD 8820144',
        pinfl: '30204791900012',
        birthDate: '02.04.1979',
        roomCode: '101',
        roomTitle: '101-xona · Standart (Butun xona · 2 kishi)',
        placementType: 'Butun xona',
        bedNumber: 0,
        checkIn: '22.11.2026',
        checkOut: '29.11.2026',
        nights: 7,
        totalSom: 3150000,
        paidSom: 3150000,
        source: 'Telefon bron',
        sourceDetail: 'Qabulxona naqd kassa',
        status: 'CHECKED_IN',
        customerPublicId: 591048,
        payments: [
          PartnerPaymentEntry(
            id: 'pay-7',
            methodLabel: 'Joyida naqd kassa · Kvitansiya #118',
            receiptCode: 'KV-00118',
            timestamp: '29.11.2026 · 09:45',
            amountSom: 1520000,
            confirmedByDirector: false,
          ),
        ],
      ),
    ];

    rooms = [
      PartnerRoom(
        code: '101',
        title: '101 · Standart (Butun xona · 2 kishi)',
        subtitle: '450 000 so‘m/tun · 3 mahal ovqat + muolaja',
        isKoykaRoom: false,
        genderLabel: 'Butun xona (2 kishilik)',
        capacity: 2,
        pricePerNightSom: 450000,
        dayStates: ['BAND', 'BAND', 'BAND', 'FREE', 'FREE', 'BAND'],
        beds: [
          PartnerBedSlot(
            bedIndex: 1,
            bookingRef: 'BR-59104',
            guestName: 'Anvar Qodirov (Butun xona)',
            sourceLabel: 'Telefon bron · 2 kishi',
            passport: 'AD 8820144',
            dateRange: '22.11 — 29.11',
          ),
          PartnerBedSlot(
            bedIndex: 2,
            bookingRef: 'BR-59104',
            guestName: 'Qodirova Saida (Hamroh)',
            sourceLabel: 'Butun xona paketi',
            passport: 'AD 8820145',
            dateRange: '22.11 — 29.11',
          ),
        ],
      ),
      PartnerRoom(
        code: '104',
        title: '104 · Erkaklar koyka-xonasi (4 o‘rin)',
        subtitle: 'Erkaklar xonasi · 380 000 so‘m / koyka-tun',
        isKoykaRoom: true,
        genderLabel: 'Erkaklar 4 o‘rinli koyka-xonasi',
        capacity: 4,
        pricePerNightSom: 380000,
        dayStates: ['KOYKA', 'KOYKA', 'KOYKA', 'KOYKA', 'KOYKA', 'FREE'],
        beds: [
          PartnerBedSlot(
            bedIndex: 1,
            bookingRef: 'BR-73904',
            guestName: 'Rustam Karimov',
            sourceLabel: 'Navoiy KMK Profsoyuz',
            passport: 'AD 4829104',
            dateRange: '22.11 — 29.11',
          ),
          PartnerBedSlot(
            bedIndex: 2,
            bookingRef: 'BR-51209',
            guestName: 'Otabek Nurmatov',
            sourceLabel: 'Mobil ilova (BR-51209)',
            passport: 'AB 3319021',
            dateRange: '21.11 — 27.11',
          ),
          PartnerBedSlot(
            bedIndex: 3,
            bookingRef: 'BR-54810',
            guestName: 'Shavkatbek Mirzayev',
            sourceLabel: 'Telefon bron (BR-54810)',
            passport: 'AC 8820144',
            dateRange: '23.11 — 28.11',
          ),
          PartnerBedSlot(bedIndex: 4),
        ],
      ),
      PartnerRoom(
        code: '105',
        title: '105 · Ayollar koyka-xonasi (4 o‘rin)',
        subtitle: 'Ayollar xonasi · 380 000 so‘m / koyka-tun',
        isKoykaRoom: true,
        genderLabel: 'Ayollar 4 o‘rinli koyka-xonasi',
        capacity: 4,
        pricePerNightSom: 380000,
        dayStates: ['KOYKA', 'KOYKA', 'KOYKA', 'KOYKA', 'FREE', 'FREE'],
        beds: [
          PartnerBedSlot(
            bedIndex: 1,
            bookingRef: 'BR-60112',
            guestName: 'Muhabbat Karimova',
            sourceLabel: 'Kasaba uyushmasi',
            passport: 'AB 1920144',
            dateRange: '22.11 — 29.11',
          ),
          PartnerBedSlot(
            bedIndex: 2,
            bookingRef: 'BR-61520',
            guestName: 'Dilfuza Saidova',
            sourceLabel: 'Telefon bron (BR-61520)',
            passport: 'AC 1190442',
            dateRange: '24.11 — 01.12',
          ),
          PartnerBedSlot(bedIndex: 3),
          PartnerBedSlot(bedIndex: 4),
        ],
      ),
      PartnerRoom(
        code: '201',
        title: '201 · Standart Lyuks (Butun xona · 2 kishi)',
        subtitle: '450 000 so‘m/tun · Tog‘ manzarali balkon',
        isKoykaRoom: false,
        genderLabel: 'Butun xona (2 kishilik)',
        capacity: 2,
        pricePerNightSom: 450000,
        dayStates: ['BAND', 'BAND', 'BAND', 'BAND', 'BAND', 'BAND'],
        beds: [
          PartnerBedSlot(
            bedIndex: 1,
            bookingRef: 'BR-48219',
            guestName: 'Mirsaid Ibrohimov',
            sourceLabel: 'Mobil ilova · BR-48219',
            passport: 'AD 4829104',
            dateRange: '05.12 — 15.12',
          ),
          PartnerBedSlot(
            bedIndex: 2,
            bookingRef: 'BR-48219',
            guestName: 'Band (Butun xona)',
            sourceLabel: 'Mobil ilova · BR-48219',
            passport: 'AD 4829104',
            dateRange: '05.12 — 15.12',
          ),
        ],
      ),
      PartnerRoom(
        code: '202',
        title: '202 · Lyuks Oilaviy Panorama (4 kishilik)',
        subtitle: '690 000 so‘m/tun · 2 xonali + SPA va jakuzi',
        isKoykaRoom: false,
        genderLabel: 'Oilaviy Lyuks (4 kishilik)',
        capacity: 4,
        pricePerNightSom: 690000,
        inMaintenance: true,
        maintenanceReason: 'Santexnika va issiq pol profilaktikasi (22–24 Noyabr)',
        dayStates: ['MAINT', 'MAINT', 'MAINT', 'FREE', 'FREE', 'FREE'],
        beds: [
          PartnerBedSlot(bedIndex: 1),
          PartnerBedSlot(bedIndex: 2),
          PartnerBedSlot(bedIndex: 3),
          PartnerBedSlot(bedIndex: 4),
        ],
      ),
    ];

    waitlist = [
      PartnerWaitlistLead(
        id: 'wl-1',
        name: 'Rustamov Mahmudjon',
        phone: '+998 90 123 45 67',
        requestedDate: '29.11.2026',
        placementPreference: '1 joy (Erkaklar koyka · 104-xona)',
        specialtyNote: 'Nafas yo‘llari va Tuzli g‘or · 7 kun',
      ),
      PartnerWaitlistLead(
        id: 'wl-2',
        name: 'Dilnoza Rahimova',
        phone: '+998 93 555 44 33',
        requestedDate: '02.12.2026',
        placementPreference: 'Butun xona (Standart 2 kishilik)',
        specialtyNote: 'May oyida dam olgan doimiy mijoz · Yurak-qon tomir',
        isSixMonthRecall: true,
      ),
      PartnerWaitlistLead(
        id: 'wl-3',
        name: 'Sabohat Toshpo‘latova',
        phone: '+998 97 701 22 88',
        requestedDate: '03.12.2026',
        placementPreference: '1 joy (Ayollar koyka · 105-xona)',
        specialtyNote: 'Bo‘g‘im va tayanch-harakat · 10 kun',
      ),
    ];

    unionQuotas = [
      PartnerUnionQuota(
        id: 'uq-1',
        organization: 'O‘zbekiston Kasaba uyushmalari federatsiyasi',
        contractCode: 'SH-2026/08',
        contactPhone: '+998 71 256 00 00',
        totalVouchers: 20,
        usedVouchers: 14,
      ),
      PartnerUnionQuota(
        id: 'uq-2',
        organization: 'Navoiy KMK Kasaba uyushmasi qo‘mitasi',
        contractCode: 'NKMK-2026/14',
        contactPhone: '+998 79 223 44 55',
        totalVouchers: 10,
        usedVouchers: 8,
      ),
      PartnerUnionQuota(
        id: 'uq-3',
        organization: 'O‘zbekiston Temir Yo‘llari AJ',
        contractCode: 'TY-2026/03',
        contactPhone: '+998 71 238 80 00',
        totalVouchers: 5,
        usedVouchers: 2,
      ),
    ];

    staffList = [
      PartnerStaffMember(
        id: 'st-1',
        name: 'Bahrom Jo‘rayev',
        publicId: 519204,
        roleLabel: 'DIREKTOR',
        permissionsNote: 'Barcha 24 ta operatsion va moliyaviy ruxsat faol',
        isOnline: true,
      ),
      PartnerStaffMember(
        id: 'st-2',
        name: 'Malika Umarova',
        publicId: 682011,
        roleLabel: 'RESEPSHN',
        permissionsNote: 'Check-in, QR skaner, Shaxmatka, CRM va E-mehmon',
        isOnline: true,
      ),
      PartnerStaffMember(
        id: 'st-3',
        name: 'Jamshid Xolmatov',
        publicId: 840192,
        roleLabel: 'HISOBCHI',
        permissionsNote: 'Faqat Hisobotlar (RepeatableRead) va CSV/PDF eksport',
        isOnline: true,
      ),
    ];

    devices = [
      PartnerDeviceSession(
        id: 'dev-1',
        title: 'Smartfon · Sihhat Hamkor APK v1.0',
        subtitle: 'Android 15 (SM-A165F) · IP: 84.54.72.18 · Hozir faol',
        isCurrent: true,
        isMobile: true,
      ),
      PartnerDeviceSession(
        id: 'dev-2',
        title: 'Kompyuter · Chrome 131 (Windows 11)',
        subtitle: 'IP: 84.54.72.18 · Bugun 09:12 da kirilgan',
        isCurrent: false,
        isMobile: false,
      ),
    ];

    chatMessages = [
      PartnerChatMsg(
        sender: 'Mirsaid Ibrohimov · Mijoz (#482910)',
        text:
            'Assalomu alaykum! BR-48219 bronim bo‘yicha kirish sanasini 6-dekabrga ko‘chira olamizmi? Samolyot reysimiz 1 kunga surildi.',
        time: '14:18',
      ),
      PartnerChatMsg(
        sender: 'Tizim',
        text: 'Bron BR-48219 Shaxmatkada tekshirildi: 201-xona 06–16 Dekabr bo‘sh',
        time: '14:19',
        isSystem: true,
      ),
      PartnerChatMsg(
        sender: 'Malika Umarova · Resepshn (#682011)',
        text:
            'Va alaykum assalom! Ha, albatta. 201-Standart xonangizni 06.12.2026 – 16.12.2026 sanasiga o‘zgartirdik. Yangilangan QR-vaucher ilovangizga yuborildi.',
        time: '14:21',
        isStaff: true,
      ),
      PartnerChatMsg(
        sender: 'Mirsaid Ibrohimov · Mijoz (#482910)',
        text: 'Katta rahmat! Yangilangan QR-vaucher ko‘rindi.',
        time: '14:22',
      ),
    ];

    tariffs = [
      PartnerTariff(
        id: 'tf-1',
        title: 'Standart · 2 kishilik (Butun xona)',
        included: '3 mahal parhez + fizioterapiya + tuz g‘ori',
        mode: 'Butun xona',
        priceSom: 450000,
      ),
      PartnerTariff(
        id: 'tf-2',
        title: 'Erkaklar / Ayollar koyka-o‘rin (4 o‘rinli)',
        included: '1 kishilik joy · 3 mahal ovqat + shifokor ko‘rigi',
        mode: '1 kishilik koyka',
        priceSom: 380000,
      ),
      PartnerTariff(
        id: 'tf-3',
        title: 'Lyuks Oilaviy Panorama (4 kishilik)',
        included: '2 xonali + SPA basseyn + individual shifokor',
        mode: 'Butun xona',
        priceSom: 690000,
      ),
    ];

    notifications = [
      PartnerNotificationItem(
        id: 'nt-1',
        title: 'Yangi onlayn bron · BR-48219',
        body: 'Mirsaid Ibrohimov · 201-xona Standart (10 tun · 4 500 000 so‘m to‘landi)',
        time: '5 daqiqa oldin',
        icon: 'qr-code',
      ),
      PartnerNotificationItem(
        id: 'nt-2',
        title: 'Superadmin murojaat biriktirdi',
        body: 'BR-48219 bo‘yicha mijoz savoli Zomin resepshnga yo‘naltirildi',
        time: '12 daqiqa oldin',
        icon: 'message-square',
      ),
      PartnerNotificationItem(
        id: 'nt-3',
        title: 'Joyida kassa tasdig‘i kutilmoqda',
        body: 'BR-61520 · Dilfuza Saidova · 660 000 so‘m (Terminal Uzcard)',
        time: '25 daqiqa oldin',
        icon: 'credit-card',
      ),
    ];
  }

  PartnerRoom get selectedRoom =>
      rooms.firstWhere((r) => r.code == selectedRoomCode, orElse: () => rooms[1]);

  int get unreadNotificationsCount =>
      notifications.where((n) => n.unread).length;

  int get confirmedRevenueSom => bookings.fold<int>(
    54200000,
    (sum, b) => sum + b.payments.where((p) => p.confirmedByDirector && !p.corrected).fold<int>(0, (s, p) => s + p.amountSom),
  );

  List<PartnerPaymentEntry> get pendingCashierApprovals {
    final list = <PartnerPaymentEntry>[];
    for (final b in bookings) {
      for (final p in b.payments) {
        if (!p.confirmedByDirector && !p.corrected) list.add(p);
      }
    }
    return list;
  }

  PartnerBooking? findBookingByQuery(String raw) {
    final clean = raw.trim().toUpperCase().replaceAll(RegExp(r'^#?BR-?'), '');
    if (clean.isEmpty) return null;
    final code = 'BR-$clean';
    for (final b in bookings) {
      if (b.reference.toUpperCase() == code ||
          b.reference.toUpperCase().contains(clean) ||
          b.guestName.toUpperCase().contains(raw.trim().toUpperCase()) ||
          b.passport.toUpperCase().contains(raw.trim().toUpperCase())) {
        return b;
      }
    }
    return null;
  }

  void toggleTheme() {
    isDark = !isDark;
    notifyListeners();
  }

  void selectRole(PartnerRole newRole) {
    role = newRole;
    staffName = newRole.defaultName;
    staffPublicId = newRole.defaultPublicId;
    staffEmail = newRole.defaultLogin;
    activeTab = 0;
    notifyListeners();
  }

  Future<String?> signIn({
    required String loginOrEmail,
    required String password,
    required PartnerRole selectedRole,
  }) async {
    role = selectedRole;
    staffName = selectedRole.defaultName;
    staffPublicId = selectedRole.defaultPublicId;
    staffEmail = loginOrEmail.trim().isEmpty
        ? selectedRole.defaultLogin
        : loginOrEmail.trim();

    // Attempt live backend login if credentials are provided; gracefully activate session either way
    if (loginOrEmail.trim().isNotEmpty && password.trim().isNotEmpty) {
      try {
        final res = await api.send(
          '/auth/login',
          method: 'POST',
          body: {
            'login': loginOrEmail.trim(),
            'password': password,
          },
          retry: false,
        );
        final map = asJson(res);
        if (map['access_token'] is String) {
          await api.tokens(map);
          final user = map['user'];
          if (user is Map) {
            staffName = (user['name'] ?? staffName).toString();
            if (user['publicId'] is int) {
              staffPublicId = user['publicId'] as int;
            }
          }
        }
      } catch (_) {
        // Proceed with interactive offline-ready Partner session
      }
    }

    isAuthenticated = true;
    activeTab = 0;
    notifyListeners();
    await triggerNativeNotification(
      'Sihhat Hamkor · ${role.badge}',
      '$staffName (#$staffPublicId) sifatida tizimga kirdingiz.',
    );
    return null;
  }

  void signOut() {
    isAuthenticated = false;
    activeTab = 0;
    notifyListeners();
  }

  void setTab(int idx) {
    activeTab = idx;
    notifyListeners();
  }

  void setSanatorium(String name) {
    activeSanatorium = name;
    notifyListeners();
  }

  void selectShaxmatkaRoom(String code) {
    selectedRoomCode = code;
    notifyListeners();
  }

  Future<void> checkInBooking(PartnerBooking booking) async {
    booking.status = 'CHECKED_IN';
    notifications.insert(
      0,
      PartnerNotificationItem(
        id: 'nt-${DateTime.now().millisecondsSinceEpoch}',
        title: 'Mehmon joylashtirildi · ${booking.reference}',
        body: '${booking.guestName} · ${booking.roomTitle}',
        time: 'Hozirgina',
        icon: 'circle-check',
      ),
    );
    notifyListeners();
    await triggerNativeNotification(
      'Check-in tasdiqlandi · ${booking.reference}',
      '${booking.guestName} (${booking.roomTitle}) muvaffaqiyatli joylashtirildi.',
    );
  }

  Future<void> checkOutBooking(PartnerBooking booking) async {
    booking.status = 'CHECKED_OUT';
    notifyListeners();
    await triggerNativeNotification(
      'Check-out yakunlandi · ${booking.reference}',
      '${booking.guestName} xonani topshirdi.',
    );
  }

  Future<void> recordOnsitePayment({
    required PartnerBooking booking,
    required int amountSom,
    required String methodLabel,
    required String receiptCode,
  }) async {
    final autoConfirmed = role == PartnerRole.director;
    booking.payments.add(
      PartnerPaymentEntry(
        id: 'pay-${DateTime.now().millisecondsSinceEpoch}',
        methodLabel: methodLabel,
        receiptCode: receiptCode,
        timestamp: '29.11.2026 · Hozirgina',
        amountSom: amountSom,
        confirmedByDirector: autoConfirmed,
      ),
    );
    booking.paidSom += amountSom;
    if (booking.paidSom >= booking.totalSom && booking.status == 'UNPAID') {
      booking.status = 'CONFIRMED';
    }
    notifyListeners();
    await triggerNativeNotification(
      'Joyida to‘lov qayd etildi · ${booking.reference}',
      '${formatSom(amountSom)} ($methodLabel) — ${autoConfirmed ? "Direktor tasdiqladi" : "Direktor tasdig‘iga yuborildi"}.',
    );
  }

  Future<void> approveCashierPayment(PartnerPaymentEntry entry) async {
    entry.confirmedByDirector = true;
    notifyListeners();
    await triggerNativeNotification(
      'Kassa to‘lovi tasdiqlandi',
      '${formatSom(entry.amountSom)} (${entry.receiptCode}) tasdiqlangan tushumga qo‘shildi.',
    );
  }

  void markCashierPaymentCorrected(PartnerPaymentEntry entry) {
    entry.corrected = true;
    notifyListeners();
  }

  String _generateUniqueBrCode() {
    final rng = Random.secure();
    while (true) {
      final digits = 10000 + rng.nextInt(90000);
      final code = 'BR-$digits';
      if (!bookings.any((b) => b.reference == code)) return code;
    }
  }

  Future<PartnerBooking> createManualBooking({
    required String guestName,
    required String phone,
    required String passport,
    required String pinfl,
    required PartnerRoom room,
    required int bedNumber,
    required int nights,
    required String source,
    required String checkInDate,
  }) async {
    final code = _generateUniqueBrCode();
    final isWhole = !room.isKoykaRoom || bedNumber == 0;
    final total = room.pricePerNightSom * nights;
    final booking = PartnerBooking(
      id: 'bk-${DateTime.now().millisecondsSinceEpoch}',
      reference: code,
      guestName: guestName,
      phone: phone,
      passport: passport,
      pinfl: pinfl.isEmpty ? '31408851920041' : pinfl,
      birthDate: '12.06.1989',
      roomCode: room.code,
      roomTitle: isWhole
          ? '${room.code}-xona · ${room.title}'
          : '${room.code}-xona · $bedNumber-koyka (${room.genderLabel})',
      placementType: isWhole ? 'Butun xona' : '1 kishilik koyka',
      bedNumber: bedNumber,
      checkIn: checkInDate,
      checkOut: '01.12.2026',
      nights: nights,
      totalSom: total,
      paidSom: total,
      source: source,
      sourceDetail: '$source orqali qo‘lda kiritildi',
      status: 'CONFIRMED',
      customerPublicId: 100000 + Random().nextInt(899999),
      payments: [
        PartnerPaymentEntry(
          id: 'pay-${DateTime.now().millisecondsSinceEpoch}',
          methodLabel: source == 'Kasaba uyushmasi'
              ? 'Shartnoma / Profsoyuz kvotasi'
              : 'Joyida kassa (Naqd / Terminal)',
          receiptCode: 'KV-${100 + bookings.length}',
          timestamp: '29.11.2026 · Hozirgina',
          amountSom: total,
          confirmedByDirector: true,
        ),
      ],
    );
    bookings.insert(0, booking);

    // Update bed occupancy in Shaxmatka
    if (bedNumber > 0 && bedNumber <= room.beds.length) {
      final slot = room.beds[bedNumber - 1];
      slot.bookingRef = code;
      slot.guestName = guestName;
      slot.sourceLabel = '$source ($code)';
      slot.passport = passport;
      slot.dateRange = '24.11 — 01.12';
    } else {
      for (final slot in room.beds) {
        slot.bookingRef = code;
        slot.guestName = guestName;
        slot.sourceLabel = '$source ($code)';
        slot.passport = passport;
        slot.dateRange = '24.11 — 01.12';
      }
    }

    notifications.insert(
      0,
      PartnerNotificationItem(
        id: 'nt-${DateTime.now().millisecondsSinceEpoch}',
        title: 'Yangi bron yaratildi · $code',
        body: '$guestName · ${booking.roomTitle} · ${formatSom(total)}',
        time: 'Hozirgina',
        icon: 'calendar-check',
      ),
    );
    notifyListeners();
    await triggerNativeNotification(
      'Yangi bron muhrlandi · $code',
      '$guestName uchun ${booking.roomTitle} band qilindi.',
    );
    return booking;
  }

  void toggleRoomMaintenance(PartnerRoom room, {String? reason}) {
    room.inMaintenance = !room.inMaintenance;
    room.maintenanceReason = room.inMaintenance
        ? (reason ?? 'Texnik ko‘rik va tozalash')
        : null;
    for (var i = 0; i < 3 && i < room.dayStates.length; i++) {
      room.dayStates[i] = room.inMaintenance
          ? 'MAINT'
          : (room.isKoykaRoom ? 'KOYKA' : 'FREE');
    }
    notifyListeners();
  }

  Future<PartnerBooking> convertWaitlistLead(PartnerWaitlistLead lead) async {
    lead.converted = true;
    final targetRoom = rooms.firstWhere(
      (r) => r.isKoykaRoom && r.freeBeds > 0,
      orElse: () => rooms.first,
    );
    final freeBed = targetRoom.beds.firstWhere(
      (b) => !b.isOccupied,
      orElse: () => targetRoom.beds.first,
    );
    return createManualBooking(
      guestName: lead.name,
      phone: lead.phone,
      passport: 'AD 7741209',
      pinfl: '31408851920041',
      room: targetRoom,
      bedNumber: freeBed.bedIndex,
      nights: 7,
      source: lead.isSixMonthRecall ? '6+ oy qayta taklif' : 'Kutish ro‘yxati',
      checkInDate: lead.requestedDate,
    );
  }

  void addWaitlistLead({
    required String name,
    required String phone,
    required String placement,
    required String note,
  }) {
    waitlist.insert(
      0,
      PartnerWaitlistLead(
        id: 'wl-${DateTime.now().millisecondsSinceEpoch}',
        name: name,
        phone: phone,
        requestedDate: '05.12.2026',
        placementPreference: placement,
        specialtyNote: note,
      ),
    );
    notifyListeners();
  }

  void incrementUnionQuota(PartnerUnionQuota quota) {
    if (quota.usedVouchers < quota.totalVouchers) {
      quota.usedVouchers++;
      notifyListeners();
    }
  }

  void addUnionQuota({
    required String organization,
    required String contractCode,
    required String phone,
    required int totalVouchers,
  }) {
    unionQuotas.insert(
      0,
      PartnerUnionQuota(
        id: 'uq-${DateTime.now().millisecondsSinceEpoch}',
        organization: organization,
        contractCode: contractCode,
        contactPhone: phone,
        totalVouchers: totalVouchers,
        usedVouchers: 1,
      ),
    );
    notifyListeners();
  }

  void toggleSpecialty(String s) {
    if (activeSpecialties.contains(s)) {
      if (activeSpecialties.length > 1) activeSpecialties.remove(s);
    } else {
      activeSpecialties.add(s);
    }
    notifyListeners();
  }

  void addTariff({
    required String title,
    required String included,
    required String mode,
    required int priceSom,
  }) {
    tariffs.add(
      PartnerTariff(
        id: 'tf-${DateTime.now().millisecondsSinceEpoch}',
        title: title,
        included: included,
        mode: mode,
        priceSom: priceSom,
      ),
    );
    notifyListeners();
  }

  Future<bool> pickSanatoriumPhoto() async {
    try {
      final res = await _pickerChannel.invokeMethod<String>('pickImage', {
        'maxDim': 1280,
      });
      if (res != null && res.isNotEmpty) {
        customPhotoDataUrls.add(res);
        uploadedPhotosCount = min(30, uploadedPhotosCount + 1);
        notifyListeners();
        return true;
      }
    } catch (_) {}
    return false;
  }

  void sendSupportReply(String text) {
    if (text.trim().isEmpty) return;
    chatMessages.add(
      PartnerChatMsg(
        sender: '$staffName · ${role.badge} (#$staffPublicId)',
        text: text.trim(),
        time: 'Hozirgina',
        isStaff: true,
      ),
    );
    notifyListeners();
  }

  void inviteStaff({
    required String name,
    required String roleLabel,
    required String phone,
  }) {
    staffList.add(
      PartnerStaffMember(
        id: 'st-${DateTime.now().millisecondsSinceEpoch}',
        name: name,
        publicId: 100000 + Random().nextInt(899999),
        roleLabel: roleLabel,
        permissionsNote: roleLabel == 'HISOBCHI'
            ? 'Faqat Hisobotlar va CSV/PDF eksport (Superadmin tasdig‘ida)'
            : 'Check-in, QR skaner, Shaxmatka va E-mehmon ($phone)',
        isOnline: false,
      ),
    );
    notifyListeners();
  }

  void revokeDeviceSession(String id) {
    devices.removeWhere((d) => d.id == id && !d.isCurrent);
    notifyListeners();
  }

  void markAllNotificationsRead() {
    for (final n in notifications) {
      n.unread = false;
    }
    notifyListeners();
  }

  Future<void> triggerNativeNotification(String title, String body) async {
    try {
      await _notifChannel.invokeMethod('showNotification', {
        'title': title,
        'body': body,
      });
    } catch (_) {}
  }

  String generateCsvReport() {
    final buf = StringBuffer();
    buf.writeln('\uFEFF"Sanatoriya";"$activeSanatorium"');
    buf.writeln('"Hisobot davri";"01.11.2026 - 29.11.2026 (Asia/Tashkent)"');
    buf.writeln('"Mas\'ul xodim";"$staffName (#$staffPublicId · ${role.badge})"');
    buf.writeln('');
    buf.writeln('"Ko\'rsatkich nomi";"Joriy davr (so\'m)";"Oldingi davr (so\'m)";"O\'sish"');
    buf.writeln('"Onlayn bron tushumi (GMV)";"55400000";"48100000";"+15.1%"');
    buf.writeln('"Qaytarilgan pul (Refund)";"1200000";"1850000";"-35.0%"');
    buf.writeln('"Sof onlayn tushum (Net)";"54200000";"46250000";"+16.2%"');
    buf.writeln('"Joyida naqd to\'lovlar (Tasdiqlangan)";"8400000";"7600000";"+10.5%"');
    buf.writeln('"Joyida terminal (Uzcard / Humo)";"5800000";"5380000";"+7.8%"');
    buf.writeln('"Bank tasdiqlagan o\'tkazma";"49800000";"43500000";"+14.5%"');
    buf.writeln('"Sotilgan xona-tun / Bandlik";"394 tun (86.4%)";"348 tun (76.3%)";"+10.1%"');
    return buf.toString();
  }
}
