import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:qr_flutter/qr_flutter.dart';

import 'partner_state.dart';
import 'partner_theme.dart';

void showPartnerSnack(
  BuildContext context,
  PartnerPalette p,
  String message, {
  String icon = 'circle-check',
}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        backgroundColor: p.card,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: p.borderStrong),
        ),
        content: Row(
          children: [
            ProIconBox(icon, color: p.mint, boxSize: 28, iconSize: 15),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                message,
                style: TextStyle(
                  fontFamily: 'DMSans',
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: p.ink,
                ),
              ),
            ),
          ],
        ),
      ),
    );
}

/// 02B · Bron tafsiloti, Pasport/JShShIR va Joyida kassa qaydlari
Future<void> showBookingDetailSheet(
  BuildContext context,
  PartnerStore store,
  PartnerPalette p,
  PartnerBooking booking,
) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) {
      return StatefulBuilder(
        builder: (ctx, setSheetState) {
          final isCheckedIn = booking.status == 'CHECKED_IN';
          return DraggableScrollableSheet(
            initialChildSize: 0.88,
            minChildSize: 0.6,
            maxChildSize: 0.95,
            builder: (_, scrollCtrl) => Container(
              decoration: BoxDecoration(
                color: p.canvas,
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(28),
                ),
                border: Border.all(color: p.borderStrong),
              ),
              child: ListView(
                controller: scrollCtrl,
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
                children: [
                  Center(
                    child: Container(
                      width: 44,
                      height: 4,
                      decoration: BoxDecoration(
                        color: p.muted.withValues(alpha: 0.4),
                        borderRadius: BorderRadius.circular(99),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      ProIconBox(
                        'qr-code',
                        color: p.sky,
                        gradient: p.primaryGradient,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Bron tafsiloti va kassa',
                              style: TextStyle(
                                fontSize: 11.5,
                                color: p.muted,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              'Bron #${booking.reference}',
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                          ],
                        ),
                      ),
                      AuroraBadge(
                        label: isCheckedIn
                            ? 'JOYLASHGAN'
                            : (booking.remainingSom > 0
                                  ? 'QOLDIQ BOR'
                                  : 'TASDIQLANGAN'),
                        color: isCheckedIn
                            ? p.mint
                            : (booking.remainingSom > 0 ? p.warning : p.sky),
                        icon: isCheckedIn ? 'circle-check' : 'info',
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // Guest & Passport / JShShIR Card
                  AuroraCard(
                    palette: p,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Mehmon va Pasport / JShShIR',
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 13.5,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                            InkWell(
                              onTap: () {
                                setSheetState(() {
                                  booking.passport = 'AD 4829104';
                                  booking.pinfl = '31408851920041';
                                });
                                showPartnerSnack(
                                  context,
                                  p,
                                  'Pasport MRZ qatori skanerlandi: ${booking.passport} · JShShIR tasdiqlandi',
                                  icon: 'scan-line',
                                );
                              },
                              borderRadius: BorderRadius.circular(99),
                              child: AuroraBadge(
                                label: 'MRZ Skan',
                                color: p.sky,
                                icon: 'camera',
                                filled: true,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Expanded(
                              child: _InfoTile(
                                palette: p,
                                label: 'Mehmon F.I.Sh.',
                                value: booking.guestName,
                                icon: 'user-round',
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _InfoTile(
                                palette: p,
                                label: 'Telefon raqami',
                                value: booking.phone,
                                icon: 'phone',
                                valueColor: p.mint,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: _InfoTile(
                                palette: p,
                                label: 'Pasport / ID seriya',
                                value: '${booking.passport} (${booking.birthDate})',
                                icon: 'id-card',
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _InfoTile(
                                palette: p,
                                label: 'JShShIR (PINFL)',
                                value: booking.pinfl,
                                icon: 'shield-check',
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Room & Koyka allocation Card
                  AuroraCard(
                    palette: p,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Ajratilgan xona va koyka',
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 13.5,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                            InkWell(
                              onTap: () {
                                setSheetState(() {
                                  if (booking.roomCode == '104') {
                                    booking.roomCode = '201';
                                    booking.roomTitle =
                                        '201-xona · Standart Lyuks (Butun xona)';
                                  } else {
                                    booking.roomCode = '104';
                                    booking.roomTitle =
                                        '104-xona · 1-koyka (Erkaklar xonasi)';
                                  }
                                });
                                showPartnerSnack(
                                  context,
                                  p,
                                  'Xona o‘zgartirildi: ${booking.roomTitle}',
                                  icon: 'arrow-left-right',
                                );
                              },
                              child: Row(
                                children: [
                                  ProIcon('pencil', size: 13, color: p.sky),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Ko‘chirish',
                                    style: TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w800,
                                      color: p.sky,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.all(11),
                          decoration: BoxDecoration(
                            color: p.cardSoft,
                            borderRadius: BorderRadius.circular(13),
                            border: Border.all(color: p.border),
                          ),
                          child: Row(
                            children: [
                              ProIconBox(
                                booking.bedNumber > 0
                                    ? 'bed-single'
                                    : 'bed-double',
                                color: p.sky,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      booking.roomTitle,
                                      style: TextStyle(
                                        fontFamily: 'Manrope',
                                        fontSize: 13,
                                        fontWeight: FontWeight.w800,
                                        color: p.ink,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${booking.checkIn} (14:00) — ${booking.checkOut} (12:00) · ${booking.nights} tun',
                                      style: TextStyle(
                                        fontSize: 11,
                                        color: p.muted,
                                      ),
                                    ),
                                    Text(
                                      'Manba: ${booking.sourceDetail}',
                                      style: TextStyle(
                                        fontSize: 11,
                                        color: p.muted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Payment & Cashier ledger Card
                  AuroraCard(
                    palette: p,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'To‘lov va Joyida kassa qaydlari',
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 13.5,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                            AuroraBadge(
                              label: booking.remainingSom == 0
                                  ? 'To‘liq to‘langan'
                                  : 'Qoldiq: ${formatSom(booking.remainingSom)}',
                              color: booking.remainingSom == 0
                                  ? p.mint
                                  : p.warning,
                              icon: 'credit-card',
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        for (final pay in booking.payments)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: p.cardSoft,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Row(
                                children: [
                                  ProIconBox(
                                    'wallet',
                                    color: pay.confirmedByDirector
                                        ? p.mint
                                        : p.warning,
                                    boxSize: 32,
                                    iconSize: 15,
                                  ),
                                  const SizedBox(width: 9),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          pay.methodLabel,
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w800,
                                            color: p.ink,
                                          ),
                                        ),
                                        Text(
                                          '${pay.receiptCode} · ${pay.timestamp}',
                                          style: TextStyle(
                                            fontSize: 10.5,
                                            color: p.muted,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  Column(
                                    crossAxisAlignment: CrossAxisAlignment.end,
                                    children: [
                                      Text(
                                        formatSom(pay.amountSom),
                                        style: TextStyle(
                                          fontFamily: 'Manrope',
                                          fontSize: 12.5,
                                          fontWeight: FontWeight.w800,
                                          color: p.mint,
                                        ),
                                      ),
                                      AuroraBadge(
                                        label: pay.confirmedByDirector
                                            ? 'Tasdiqlangan'
                                            : 'Kutilmoqda',
                                        color: pay.confirmedByDirector
                                            ? p.mint
                                            : p.warning,
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ),
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            Expanded(
                              child: AuroraButton(
                                label: '+ Joyida to‘lov qaydi',
                                icon: 'plus',
                                color: p.cardSoft,
                                compact: true,
                                onPressed: () async {
                                  final amount = booking.remainingSom > 0
                                      ? booking.remainingSom
                                      : 500000;
                                  await store.recordOnsitePayment(
                                    booking: booking,
                                    amountSom: amount,
                                    methodLabel:
                                        'Joyida terminal (Uzcard / Humo)',
                                    receiptCode:
                                        'Chek #00${5100 + booking.payments.length}',
                                  );
                                  setSheetState(() {});
                                  if (context.mounted) {
                                    showPartnerSnack(
                                      context,
                                      p,
                                      '${formatSom(amount)} joyida to‘lov qayd etildi!',
                                    );
                                  }
                                },
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: AuroraButton(
                                label: 'E-mehmon anketasi',
                                icon: 'printer',
                                compact: true,
                                onPressed: () {
                                  Navigator.pop(ctx);
                                  showEMehmonAnketasiSheet(
                                    context,
                                    store,
                                    p,
                                    booking,
                                  );
                                },
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),

                  // Bottom Check-in / Check-out CTA
                  Row(
                    children: [
                      Expanded(
                        child: AuroraButton(
                          label: isCheckedIn
                              ? 'Mehmon ketishini tasdiqlash (Check-out)'
                              : '1-klik Joylashtirish (Check-in)',
                          icon: isCheckedIn ? 'log-out' : 'circle-check',
                          gradient: isCheckedIn
                              ? p.primaryGradient
                              : p.mintGradient,
                          onPressed: () async {
                            if (isCheckedIn) {
                              await store.checkOutBooking(booking);
                            } else {
                              await store.checkInBooking(booking);
                            }
                            setSheetState(() {});
                            if (context.mounted) {
                              showPartnerSnack(
                                context,
                                p,
                                isCheckedIn
                                    ? '${booking.reference} Check-out yakunlandi'
                                    : '${booking.reference} mehmon joylashtirildi (Check-in)!',
                              );
                            }
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      );
    },
  );
}

class _InfoTile extends StatelessWidget {
  final PartnerPalette palette;
  final String label;
  final String value;
  final String icon;
  final Color? valueColor;

  const _InfoTile({
    required this.palette,
    required this.label,
    required this.value,
    required this.icon,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: palette.cardSoft,
        borderRadius: BorderRadius.circular(11),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              ProIcon(icon, size: 12, color: palette.muted),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 10.5, color: palette.muted),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              fontFamily: 'Manrope',
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: valueColor ?? palette.ink,
            ),
          ),
        ],
      ),
    );
  }
}

/// 02C · Rasmiy «E-Mehmon Anketasi» (PDF / Wi-Fi Printer / Ulashish)
Future<void> showEMehmonAnketasiSheet(
  BuildContext context,
  PartnerStore store,
  PartnerPalette p,
  PartnerBooking booking,
) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) {
      return DraggableScrollableSheet(
        initialChildSize: 0.90,
        minChildSize: 0.65,
        maxChildSize: 0.96,
        builder: (_, scrollCtrl) => Container(
          decoration: BoxDecoration(
            color: p.canvas,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
            border: Border.all(color: p.borderStrong),
          ),
          child: ListView(
            controller: scrollCtrl,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
            children: [
              Center(
                child: Container(
                  width: 44,
                  height: 4,
                  decoration: BoxDecoration(
                    color: p.muted.withValues(alpha: 0.4),
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  ProIconBox(
                    'printer',
                    color: p.sky,
                    gradient: p.primaryGradient,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '1-tugmada rasmiy ro‘yxatga olish blankasi',
                          style: TextStyle(fontSize: 11.5, color: p.muted),
                        ),
                        Text(
                          'E-Mehmon Anketasi · ${booking.reference}',
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                            color: p.ink,
                          ),
                        ),
                      ],
                    ),
                  ),
                  AuroraBadge(
                    label: 'Tayyor PDF',
                    color: p.mint,
                    icon: 'file-text',
                  ),
                ],
              ),
              const SizedBox(height: 14),

              // Official white printable E-Mehmon Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: p.sky, width: 2),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.32),
                      blurRadius: 24,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: Image.asset(
                            'assets/branding/sihhat-logo.png',
                            width: 38,
                            height: 38,
                            fit: BoxFit.cover,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                store.activeSanatorium.toUpperCase(),
                                style: const TextStyle(
                                  fontFamily: 'Manrope',
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF0F172A),
                                ),
                              ),
                              const Text(
                                'MEHMONNI RO‘YXATGA OLISH ANKETASI (E-MEHMON)',
                                style: TextStyle(
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF475569),
                                ),
                              ),
                            ],
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              booking.reference,
                              style: const TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFF0284C7),
                              ),
                            ),
                            const Text(
                              '29.11.2026',
                              style: TextStyle(
                                fontSize: 10,
                                color: Color(0xFF64748B),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    const Divider(color: Color(0xFFE2E8F0), height: 18),
                    _EMehmonRow('Mehmon F.I.Sh.', booking.guestName, bold: true),
                    _EMehmonRow('Telefon raqami', booking.phone),
                    _EMehmonRow(
                      'Pasport / ID seriyasi',
                      '${booking.passport} (${booking.birthDate})',
                      bold: true,
                    ),
                    _EMehmonRow('JShShIR (PINFL)', booking.pinfl),
                    _EMehmonRow('Joylashish turi', booking.placementType),
                    _EMehmonRow('Ajratilgan xona', booking.roomTitle, bold: true),
                    _EMehmonRow(
                      'Kelish va ketish',
                      '${booking.checkIn} (14:00) — ${booking.checkOut} (12:00)',
                    ),
                    _EMehmonRow('Yo‘llanma manbasi', booking.sourceDetail),
                    _EMehmonRow(
                      'Jami to‘lov summasi',
                      '${formatSom(booking.totalSom)} (To‘langan)',
                      bold: true,
                      valueColor: const Color(0xFF059669),
                    ),
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Text(
                        'Sanatoriya ichki tartib-qoidalari, yong‘in xavfsizligi va shifokor belgilagan davolanish rejimi bilan tanishdim.',
                        style: TextStyle(
                          fontSize: 10.5,
                          color: Color(0xFF475569),
                          height: 1.35,
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Mehmon imzosi: ______________________',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF0F172A),
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'Resepshn xodimi: ${store.staffName} (#${store.staffPublicId})',
                                style: const TextStyle(
                                  fontSize: 10.5,
                                  color: Color(0xFF475569),
                                  decoration: TextDecoration.underline,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.all(4),
                          decoration: BoxDecoration(
                            border: Border.all(color: const Color(0xFFCBD5E1)),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: QrImageView(
                            data:
                                'SIHHAT-EMEHMON:${booking.reference}:${booking.passport}:${booking.totalSom}',
                            size: 62,
                            backgroundColor: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: AuroraButton(
                      label: 'Wi-Fi / Bluetooth Printer',
                      icon: 'printer',
                      onPressed: () {
                        Navigator.pop(ctx);
                        store.triggerNativeNotification(
                          'E-Mehmon chop etish · ${booking.reference}',
                          '${booking.guestName} anketasi Wi-Fi printer navbatiga yuborildi.',
                        );
                        showPartnerSnack(
                          context,
                          p,
                          '${booking.reference} E-mehmon anketasi Wi-Fi printerga yuborildi!',
                          icon: 'printer',
                        );
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  AuroraButton(
                    label: 'PDF / Nusxa',
                    icon: 'share-2',
                    color: p.cardSoft,
                    onPressed: () {
                      Clipboard.setData(
                        ClipboardData(
                          text:
                              'E-MEHMON ANKETASI · ${booking.reference}\nMehmon: ${booking.guestName}\nPasport: ${booking.passport} (JShShIR: ${booking.pinfl})\nXona: ${booking.roomTitle}\nSana: ${booking.checkIn} - ${booking.checkOut}\nSumma: ${formatSom(booking.totalSom)}',
                        ),
                      );
                      Navigator.pop(ctx);
                      showPartnerSnack(
                        context,
                        p,
                        'E-mehmon anketasi nusxalandi va PDF ulashishga tayyor!',
                        icon: 'copy',
                      );
                    },
                  ),
                ],
              ),
            ],
          ),
        ),
      );
    },
  );
}

class _EMehmonRow extends StatelessWidget {
  final String label;
  final String value;
  final bool bold;
  final Color? valueColor;

  const _EMehmonRow(
    this.label,
    this.value, {
    this.bold = false,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 6),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: Color(0xFFE2E8F0))),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 128,
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: Color(0xFF64748B),
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: TextStyle(
                fontFamily: bold ? 'Manrope' : 'DMSans',
                fontSize: 11.5,
                fontWeight: bold ? FontWeight.w800 : FontWeight.w600,
                color: valueColor ?? const Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// 03C · Bo‘sh koykaga yoki xonaga qo‘lda yangi bron yaratish
Future<void> showManualBookingSheet(
  BuildContext context,
  PartnerStore store,
  PartnerPalette p, {
  PartnerRoom? initialRoom,
  int initialBed = 4,
}) {
  final nameCtrl = TextEditingController(text: 'Tursunov Ulug‘bek');
  final phoneCtrl = TextEditingController(text: '+998 90 345 67 89');
  final passCtrl = TextEditingController(text: 'AD 7741209');
  final pinflCtrl = TextEditingController(text: '31408851920041');
  PartnerRoom room = initialRoom ?? store.selectedRoom;
  int bedNumber = room.isKoykaRoom ? initialBed : 0;
  int nights = 7;
  String source = 'Telefon bron';

  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) {
      return StatefulBuilder(
        builder: (ctx, setSheetState) {
          final totalSom = room.pricePerNightSom * nights;
          return Padding(
            padding: EdgeInsets.only(
              bottom: MediaQuery.of(ctx).viewInsets.bottom,
            ),
            child: DraggableScrollableSheet(
              initialChildSize: 0.88,
              minChildSize: 0.65,
              maxChildSize: 0.95,
              builder: (_, scrollCtrl) => Container(
                decoration: BoxDecoration(
                  color: p.canvas,
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(28),
                  ),
                  border: Border.all(color: p.borderStrong),
                ),
                child: ListView(
                  controller: scrollCtrl,
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
                  children: [
                    Center(
                      child: Container(
                        width: 44,
                        height: 4,
                        decoration: BoxDecoration(
                          color: p.muted.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        ProIconBox(
                          'calendar-check',
                          color: p.sky,
                          gradient: p.primaryGradient,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${room.code}-xona · ${room.genderLabel}',
                                style: TextStyle(fontSize: 11.5, color: p.muted),
                              ),
                              Text(
                                'Qo‘lda yangi bron yaratish',
                                style: TextStyle(
                                  fontFamily: 'Manrope',
                                  fontSize: 17,
                                  fontWeight: FontWeight.w800,
                                  color: p.ink,
                                ),
                              ),
                            ],
                          ),
                        ),
                        AuroraBadge(
                          label: 'BR-Avto',
                          color: p.sky,
                          icon: 'sparkles',
                          filled: true,
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    Text(
                      'Bron manbasi',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: p.muted,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        for (final s in [
                          ('Telefon bron', 'phone'),
                          ('Kasaba uyushmasi', 'building-2'),
                          ('Kutish ro‘yxati', 'bell'),
                        ])
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.only(right: 6),
                              child: InkWell(
                                onTap: () => setSheetState(() => source = s.$1),
                                borderRadius: BorderRadius.circular(11),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 9,
                                    horizontal: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    gradient: source == s.$1
                                        ? p.primaryGradient
                                        : null,
                                    color: source == s.$1 ? null : p.cardSoft,
                                    borderRadius: BorderRadius.circular(11),
                                    border: Border.all(color: p.border),
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      ProIcon(
                                        s.$2,
                                        size: 13,
                                        color: source == s.$1
                                            ? Colors.white
                                            : p.muted,
                                      ),
                                      const SizedBox(width: 4),
                                      Flexible(
                                        child: Text(
                                          s.$1,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontSize: 10.5,
                                            fontWeight: FontWeight.w800,
                                            color: source == s.$1
                                                ? Colors.white
                                                : p.ink,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    Text(
                      'Xona va koyka-o‘rin tanlovi',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: p.muted,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final r in store.rooms.where((x) => !x.inMaintenance))
                          ChoiceChip(
                            label: Text('${r.code}-xona (${r.isKoykaRoom ? "Koyka" : "Butun"})'),
                            selected: room.code == r.code,
                            selectedColor: p.primary,
                            backgroundColor: p.cardSoft,
                            labelStyle: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: room.code == r.code ? Colors.white : p.ink,
                            ),
                            onSelected: (_) => setSheetState(() {
                              room = r;
                              bedNumber = r.isKoykaRoom ? 4 : 0;
                            }),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    Text(
                      'Yo‘llanma muddati (3 / 7 / 10 / 12 / 14 kun)',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: p.muted,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        for (final d in [3, 7, 10, 12, 14])
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.only(right: 5),
                              child: InkWell(
                                onTap: () => setSheetState(() => nights = d),
                                borderRadius: BorderRadius.circular(10),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 8,
                                  ),
                                  alignment: Alignment.center,
                                  decoration: BoxDecoration(
                                    gradient: nights == d
                                        ? p.primaryGradient
                                        : null,
                                    color: nights == d ? null : p.cardSoft,
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(color: p.border),
                                  ),
                                  child: Text(
                                    '$d kun',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                      color: nights == d
                                          ? Colors.white
                                          : p.ink,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    _PartnerInputField(
                      palette: p,
                      controller: nameCtrl,
                      label: 'Mehmon F.I.Sh.',
                      icon: 'user-round',
                    ),
                    const SizedBox(height: 8),
                    _PartnerInputField(
                      palette: p,
                      controller: phoneCtrl,
                      label: 'Telefon raqami (+998)',
                      icon: 'phone',
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: _PartnerInputField(
                            palette: p,
                            controller: passCtrl,
                            label: 'Pasport / ID seriya',
                            icon: 'id-card',
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _PartnerInputField(
                            palette: p,
                            controller: pinflCtrl,
                            label: 'JShShIR (PINFL)',
                            icon: 'shield-check',
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    AuroraCard(
                      palette: p,
                      backgroundColor: p.cardSoft,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '$nights tun × ${formatSom(room.pricePerNightSom)} (0% komissiya)',
                                style: TextStyle(fontSize: 11, color: p.muted),
                              ),
                              Text(
                                'Jami yo‘llanma summasi:',
                                style: TextStyle(
                                  fontFamily: 'Manrope',
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                  color: p.ink,
                                ),
                              ),
                            ],
                          ),
                          Text(
                            formatSom(totalSom),
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                              color: p.mint,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    AuroraButton(
                      label: 'Bronni saqlash va 5 xonali BR-kod berish',
                      icon: 'circle-check',
                      onPressed: () async {
                        final created = await store.createManualBooking(
                          guestName: nameCtrl.text.trim().isEmpty
                              ? 'Mehmon'
                              : nameCtrl.text.trim(),
                          phone: phoneCtrl.text.trim(),
                          passport: passCtrl.text.trim(),
                          pinfl: pinflCtrl.text.trim(),
                          room: room,
                          bedNumber: bedNumber,
                          nights: nights,
                          source: source,
                          checkInDate: '24.11.2026',
                        );
                        if (ctx.mounted) Navigator.pop(ctx);
                        if (context.mounted) {
                          showPartnerSnack(
                            context,
                            p,
                            'Yangi bron muhrlandi: ${created.reference} (${created.guestName})',
                          );
                        }
                      },
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      );
    },
  );
}

class _PartnerInputField extends StatelessWidget {
  final PartnerPalette palette;
  final TextEditingController controller;
  final String label;
  final String icon;

  const _PartnerInputField({
    required this.palette,
    required this.controller,
    required this.label,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      style: TextStyle(
        fontFamily: 'DMSans',
        fontSize: 13,
        fontWeight: FontWeight.w700,
        color: palette.ink,
      ),
      decoration: InputDecoration(
        labelText: label,
        labelStyle: TextStyle(fontSize: 11.5, color: palette.muted),
        prefixIcon: Padding(
          padding: const EdgeInsets.all(13),
          child: ProIcon(icon, size: 16, color: palette.sky),
        ),
        filled: true,
        fillColor: palette.cardSoft,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 12,
          vertical: 12,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(13),
          borderSide: BorderSide(color: palette.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(13),
          borderSide: BorderSide(color: palette.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(13),
          borderSide: BorderSide(color: palette.sky, width: 1.5),
        ),
      ),
    );
  }
}

/// Notifications Drawer Sheet
Future<void> showNotificationsSheet(
  BuildContext context,
  PartnerStore store,
  PartnerPalette p,
) {
  return showModalBottomSheet<void>(
    context: context,
    backgroundColor: Colors.transparent,
    builder: (ctx) => Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      decoration: BoxDecoration(
        color: p.canvas,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(26)),
        border: Border.all(color: p.borderStrong),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 42,
            height: 4,
            decoration: BoxDecoration(
              color: p.muted.withValues(alpha: 0.4),
              borderRadius: BorderRadius.circular(99),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  ProIconBox('bell-ring', color: p.sky),
                  const SizedBox(width: 10),
                  Text(
                    'FCM Push Bildirishnomalar',
                    style: TextStyle(
                      fontFamily: 'Manrope',
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      color: p.ink,
                    ),
                  ),
                ],
              ),
              TextButton(
                onPressed: () {
                  store.markAllNotificationsRead();
                  Navigator.pop(ctx);
                },
                child: Text(
                  'O‘qildi qilish',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: p.sky,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Flexible(
            child: ListView.separated(
              shrinkWrap: true,
              itemCount: store.notifications.length,
              separatorBuilder: (_, _) => const SizedBox(height: 8),
              itemBuilder: (_, i) {
                final n = store.notifications[i];
                return AuroraCard(
                  palette: p,
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: [
                      ProIconBox(n.icon, color: n.unread ? p.mint : p.sky),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              n.title,
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              n.body,
                              style: TextStyle(fontSize: 11.5, color: p.muted),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              n.time,
                              style: TextStyle(fontSize: 10, color: p.sky),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    ),
  );
}
