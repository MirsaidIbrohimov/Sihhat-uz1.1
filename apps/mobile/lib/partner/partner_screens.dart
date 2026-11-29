import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:qr_flutter/qr_flutter.dart';

import 'partner_modals.dart';
import 'partner_state.dart';
import 'partner_theme.dart';

class PartnerRootShell extends StatelessWidget {
  final PartnerStore store;

  const PartnerRootShell({required this.store, super.key});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final p = store.isDark
            ? PartnerPalette.t6Dark
            : PartnerPalette.y6Light;
        final theme = buildPartnerT6Theme(p);
        return Theme(
          data: theme,
          child: AnnotatedRegion<SystemUiOverlayStyle>(
            value: (p.isDark
                    ? SystemUiOverlayStyle.light
                    : SystemUiOverlayStyle.dark)
                .copyWith(
                  statusBarColor: Colors.transparent,
                  systemNavigationBarColor: p.navBg,
                ),
            child: !store.isAuthenticated
                ? PartnerLoginScreen(store: store, palette: p)
                : store.role == PartnerRole.accountant
                ? PartnerAccountantShell(store: store, palette: p)
                : PartnerOperationsShell(store: store, palette: p),
          ),
        );
      },
    );
  }
}

/// 01A · Hamkorlar Kirish, Rol tanlovi va FaceID / Biometrik PIN
class PartnerLoginScreen extends StatefulWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerLoginScreen({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  State<PartnerLoginScreen> createState() => _PartnerLoginScreenState();
}

class _PartnerLoginScreenState extends State<PartnerLoginScreen> {
  late PartnerRole _role = widget.store.role;
  late final TextEditingController _loginCtrl = TextEditingController(
    text: _role.defaultLogin,
  );
  final TextEditingController _passCtrl = TextEditingController(
    text: 'SihhatPartner2026!',
  );
  bool _obscure = true;
  bool _busy = false;

  void _switchRole(PartnerRole r) {
    setState(() {
      _role = r;
      _loginCtrl.text = r.defaultLogin;
    });
  }

  Future<void> _submit() async {
    setState(() => _busy = true);
    await widget.store.signIn(
      loginOrEmail: _loginCtrl.text,
      password: _passCtrl.text,
      selectedRole: _role,
    );
    if (mounted) setState(() => _busy = false);
  }

  void _showNewPartnerApplicationModal(PartnerPalette p) {
    final sanName = TextEditingController();
    final region = TextEditingController(text: 'Toshkent viloyati, Bo‘stonliq');
    final username = TextEditingController();
    final email = TextEditingController();
    final phone = TextEditingController(text: '+998 90 ');

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 26),
          decoration: BoxDecoration(
            color: p.canvas,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(26)),
            border: Border.all(color: p.borderStrong),
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    ProIconBox(
                      'building-2',
                      color: p.sky,
                      gradient: p.primaryGradient,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Hamkor mustaqil ro‘yxatdan o‘tishi',
                            style: TextStyle(fontSize: 11.5, color: p.muted),
                          ),
                          Text(
                            'Yangi sanatoriya hisobi ochish',
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 16.5,
                              fontWeight: FontWeight.w800,
                              color: p.ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                _LoginField(
                  palette: p,
                  controller: sanName,
                  label: 'Sanatoriya rasmiy nomi',
                  icon: 'building-2',
                ),
                const SizedBox(height: 8),
                _LoginField(
                  palette: p,
                  controller: region,
                  label: 'Hudud va manzil',
                  icon: 'map-pin',
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _LoginField(
                        palette: p,
                        controller: username,
                        label: 'Login (username)',
                        icon: 'user-round',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _LoginField(
                        palette: p,
                        controller: email,
                        label: 'Direktor emaili',
                        icon: 'mail',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                _LoginField(
                  palette: p,
                  controller: phone,
                  label: 'Aloqa telefoni',
                  icon: 'phone',
                ),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: AuroraButton(
                    label: 'Arizani Superadmin tasdig‘iga yuborish',
                    icon: 'send',
                    onPressed: () {
                      Navigator.pop(ctx);
                      showPartnerSnack(
                        context,
                        p,
                        'Hamkor arizasi qabul qilindi! Superadmin tasdiqlagach emailga xabar boradi.',
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    return Scaffold(
      backgroundColor: p.canvas,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          children: [
            // Hero Banner with login-partner-retreat.jpg
            Container(
              height: 215,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: p.borderStrong),
                image: const DecorationImage(
                  image: AssetImage('assets/branding/login-partner-retreat.jpg'),
                  fit: BoxFit.cover,
                ),
              ),
              foregroundDecoration: BoxDecoration(
                borderRadius: BorderRadius.circular(24),
                gradient: LinearGradient(
                  colors: [
                    const Color(0xFF0A0F1F).withValues(alpha: 0.25),
                    const Color(0xFF0A0F1F).withValues(alpha: 0.92),
                  ],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      AuroraBadge(
                        label: 'Hamkorlar APK v1.0',
                        color: p.sky,
                        icon: 'sparkles',
                        filled: true,
                      ),
                      Row(
                        children: [
                          AuroraBadge(
                            label: '0% komissiya',
                            color: p.mint,
                            icon: 'shield-check',
                          ),
                          const SizedBox(width: 6),
                          InkWell(
                            onTap: widget.store.toggleTheme,
                            borderRadius: BorderRadius.circular(10),
                            child: Container(
                              padding: const EdgeInsets.all(7),
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.45),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(
                                  color: Colors.white.withValues(alpha: 0.22),
                                ),
                              ),
                              child: ProIcon(
                                p.isDark ? 'sun' : 'moon',
                                size: 15,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(14),
                        child: Image.asset(
                          'assets/branding/sihhat-logo.png',
                          width: 52,
                          height: 52,
                          fit: BoxFit.cover,
                        ),
                      ),
                      const SizedBox(width: 12),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Sihhat.uz Hamkor',
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 22,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                              ),
                            ),
                            SizedBox(height: 2),
                            Text(
                              'Sanatoriya CRM · Resepshn · Hisobchi portali',
                              style: TextStyle(
                                fontSize: 12,
                                color: Color(0xFFCBD5E1),
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),

            // Login Card
            AuroraCard(
              palette: p,
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Tizimga kirish',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: p.ink,
                        ),
                      ),
                      AuroraBadge(
                        label: 'API Himoyalangan',
                        color: p.mint,
                        icon: 'shield-check',
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // 3 Role Selector Pills
                  Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: p.cardSoft,
                      borderRadius: BorderRadius.circular(13),
                      border: Border.all(color: p.border),
                    ),
                    child: Row(
                      children: [
                        for (final r in [
                          (PartnerRole.director, 'Direktor', 'building-2'),
                          (PartnerRole.reception, 'Resepshn', 'scan-line'),
                          (PartnerRole.accountant, 'Hisobchi', 'bar-chart-3'),
                        ])
                          Expanded(
                            child: InkWell(
                              onTap: () => _switchRole(r.$1),
                              borderRadius: BorderRadius.circular(10),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  vertical: 9,
                                ),
                                decoration: BoxDecoration(
                                  gradient: _role == r.$1
                                      ? p.primaryGradient
                                      : null,
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    ProIcon(
                                      r.$3,
                                      size: 13.5,
                                      color: _role == r.$1
                                          ? Colors.white
                                          : p.muted,
                                    ),
                                    const SizedBox(width: 5),
                                    Text(
                                      r.$2,
                                      style: TextStyle(
                                        fontFamily: 'Manrope',
                                        fontSize: 12,
                                        fontWeight: FontWeight.w800,
                                        color: _role == r.$1
                                            ? Colors.white
                                            : p.muted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),

                  _LoginField(
                    palette: p,
                    controller: _loginCtrl,
                    label: 'Login yoki ishchi email',
                    icon: 'user-round',
                    suffix: AuroraBadge(label: 'Faol', color: p.mint),
                  ),
                  const SizedBox(height: 10),
                  _LoginField(
                    palette: p,
                    controller: _passCtrl,
                    label: 'Maxfiy parol',
                    icon: 'lock',
                    obscure: _obscure,
                    suffix: IconButton(
                      onPressed: () => setState(() => _obscure = !_obscure),
                      icon: ProIcon(
                        _obscure ? 'eye' : 'eye-off',
                        size: 17,
                        color: p.muted,
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    child: AuroraButton(
                      label: _busy
                          ? 'Kirilmoqda...'
                          : 'Kirish · ${_role.badge} paneli',
                      icon: 'arrow-right',
                      onPressed: _busy ? null : _submit,
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Biometric / 4-digit PIN quick login box
                  InkWell(
                    onTap: _submit,
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.all(11),
                      decoration: BoxDecoration(
                        color: p.cardSoft,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: p.border),
                      ),
                      child: Row(
                        children: [
                          ProIconBox('fingerprint', color: p.sky),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'FaceID / Barmoq izi va 4-xonali PIN',
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: p.ink,
                                  ),
                                ),
                                Text(
                                  'Resepshn va Direktor uchun 1 soniyada tezkor kirish',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    color: p.muted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          AuroraBadge(
                            label: '1-klik Kirish',
                            color: p.mint,
                            icon: 'check',
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),

            // New Partner Registration Card
            AuroraCard(
              palette: p,
              backgroundColor: p.cardSoft,
              onTap: () => _showNewPartnerApplicationModal(p),
              child: Row(
                children: [
                  ProIconBox('user-plus', color: p.sky),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Yangi sanatoriya qo‘shish',
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: p.ink,
                          ),
                        ),
                        Text(
                          'Onlayn anketa · Superadmin tasdig‘i bilan katalogga chiqadi',
                          style: TextStyle(fontSize: 11, color: p.muted),
                        ),
                      ],
                    ),
                  ),
                  AuroraBadge(
                    label: 'Ariza',
                    color: p.sky,
                    icon: 'arrow-right',
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LoginField extends StatelessWidget {
  final PartnerPalette palette;
  final TextEditingController controller;
  final String label;
  final String icon;
  final bool obscure;
  final Widget? suffix;

  const _LoginField({
    required this.palette,
    required this.controller,
    required this.label,
    required this.icon,
    this.obscure = false,
    this.suffix,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      obscureText: obscure,
      style: TextStyle(
        fontSize: 13.5,
        fontWeight: FontWeight.w700,
        color: palette.ink,
      ),
      decoration: InputDecoration(
        labelText: label,
        labelStyle: TextStyle(fontSize: 12, color: palette.muted),
        prefixIcon: Padding(
          padding: const EdgeInsets.all(13),
          child: ProIcon(icon, size: 17, color: palette.sky),
        ),
        suffixIcon: suffix == null
            ? null
            : Padding(
                padding: const EdgeInsets.only(right: 8),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [suffix!],
                ),
              ),
        filled: true,
        fillColor: palette.cardSoft,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 13,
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

/// Main 5-Tab Operations Shell for DIREKTOR & RESEPSHN
class PartnerOperationsShell extends StatelessWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerOperationsShell({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final pages = [
      PartnerDashboardTab(store: store, palette: palette),
      PartnerTodayAndQrTab(store: store, palette: palette),
      PartnerShaxmatkaTab(store: store, palette: palette),
      PartnerCrmTab(store: store, palette: palette),
      PartnerCabinetTab(store: store, palette: palette),
    ];

    return Scaffold(
      backgroundColor: palette.canvas,
      body: SafeArea(
        child: Column(
          children: [
            PartnerTopHeader(store: store, palette: palette),
            Expanded(child: pages[store.activeTab.clamp(0, pages.length - 1)]),
          ],
        ),
      ),
      bottomNavigationBar: PartnerBottomNavBar(
        palette: palette,
        currentIndex: store.activeTab,
        onSelect: store.setTab,
        items: const [
          ('layout-dashboard', 'Bosh sahifa'),
          ('qr-code', 'Bugun & QR'),
          ('calendar-days', 'Shaxmatka'),
          ('clipboard-list', 'Bronlar CRM'),
          ('settings', 'Kabinet'),
        ],
      ),
    );
  }
}

/// Top Header Bar with Sanatorium Switcher, Staff #ID, Role Tag, Theme Toggle & FCM Bell
class PartnerTopHeader extends StatelessWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerTopHeader({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final p = palette;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      decoration: BoxDecoration(
        color: p.canvas,
        border: Border(bottom: BorderSide(color: p.border)),
      ),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(11),
            child: Image.asset(
              'assets/branding/sihhat-logo.png',
              width: 36,
              height: 36,
              fit: BoxFit.cover,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: InkWell(
              onTap: () {
                final idx = store.sanatoriums.indexOf(store.activeSanatorium);
                final next =
                    store.sanatoriums[(idx + 1) % store.sanatoriums.length];
                store.setSanatorium(next);
                showPartnerSnack(
                  context,
                  p,
                  'Faol sanatoriya: $next',
                  icon: 'building-2',
                );
              },
              borderRadius: BorderRadius.circular(8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          store.activeSanatorium,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11,
                            color: p.muted,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const SizedBox(width: 3),
                      ProIcon('chevron-down', size: 12, color: p.sky),
                    ],
                  ),
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          store.staffName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 14.5,
                            fontWeight: FontWeight.w800,
                            color: p.ink,
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: p.sky.withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: p.border),
                        ),
                        child: Text(
                          '#${store.staffPublicId}',
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            color: p.sky,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          AuroraBadge(
            label: store.role.badge,
            color: store.role == PartnerRole.accountant ? p.mint : p.sky,
          ),
          const SizedBox(width: 6),
          InkWell(
            onTap: store.toggleTheme,
            borderRadius: BorderRadius.circular(11),
            child: Container(
              width: 34,
              height: 34,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: p.card,
                borderRadius: BorderRadius.circular(11),
                border: Border.all(color: p.border),
              ),
              child: ProIcon(
                p.isDark ? 'sun' : 'moon',
                size: 16,
                color: p.isDark ? p.warning : p.primary,
              ),
            ),
          ),
          const SizedBox(width: 6),
          InkWell(
            onTap: () => showNotificationsSheet(context, store, p),
            borderRadius: BorderRadius.circular(11),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 34,
                  height: 34,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(11),
                    border: Border.all(color: p.border),
                  ),
                  child: ProIcon('bell', size: 16, color: p.ink),
                ),
                if (store.unreadNotificationsCount > 0)
                  Positioned(
                    top: -4,
                    right: -4,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 5,
                        vertical: 1,
                      ),
                      decoration: BoxDecoration(
                        color: p.danger,
                        borderRadius: BorderRadius.circular(99),
                      ),
                      child: Text(
                        '${store.unreadNotificationsCount}',
                        style: const TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Custom Pro Vector Icon Bottom Navigation Bar
class PartnerBottomNavBar extends StatelessWidget {
  final PartnerPalette palette;
  final int currentIndex;
  final ValueChanged<int> onSelect;
  final List<(String, String)> items;

  const PartnerBottomNavBar({
    required this.palette,
    required this.currentIndex,
    required this.onSelect,
    required this.items,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final p = palette;
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 4, 12, 10),
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
      decoration: BoxDecoration(
        color: p.navBg,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: p.borderStrong),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: p.isDark ? 0.45 : 0.08),
            blurRadius: 20,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          for (var i = 0; i < items.length; i++)
            Expanded(
              child: InkWell(
                onTap: () => onSelect(i),
                borderRadius: BorderRadius.circular(15),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(vertical: 7),
                  decoration: BoxDecoration(
                    gradient: i == currentIndex ? p.primaryGradient : null,
                    borderRadius: BorderRadius.circular(15),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ProIcon(
                        items[i].$1,
                        size: 17,
                        color: i == currentIndex ? Colors.white : p.muted,
                        strokeWidth: i == currentIndex ? 2.2 : 1.9,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        items[i].$2,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: i == currentIndex ? Colors.white : p.muted,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Prefilled BR-XXXXX 5-Digit Quick Search Bar
class BrQuickSearchBar extends StatefulWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const BrQuickSearchBar({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  State<BrQuickSearchBar> createState() => _BrQuickSearchBarState();
}

class _BrQuickSearchBarState extends State<BrQuickSearchBar> {
  final TextEditingController _ctrl = TextEditingController();

  void _lookup() {
    final q = _ctrl.text.trim();
    if (q.isEmpty) {
      showBookingDetailSheet(
        context,
        widget.store,
        widget.palette,
        widget.store.bookings.first,
      );
      return;
    }
    final found = widget.store.findBookingByQuery(q);
    if (found != null) {
      showBookingDetailSheet(context, widget.store, widget.palette, found);
    } else {
      showPartnerSnack(
        context,
        widget.palette,
        'BR-$q bo‘yicha bron topilmadi (Masalan: 48219 yoki 73904 yozing)',
        icon: 'circle-alert',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: p.card,
        borderRadius: BorderRadius.circular(15),
        border: Border.all(color: p.border),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
            decoration: BoxDecoration(
              gradient: p.primaryGradient,
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Text(
              'BR-',
              style: TextStyle(
                fontFamily: 'Manrope',
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: Colors.white,
              ),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: TextField(
              controller: _ctrl,
              onSubmitted: (_) => _lookup(),
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: p.ink,
              ),
              decoration: InputDecoration(
                isDense: true,
                hintText: '48219 kodi, #ID yoki pasport...',
                hintStyle: TextStyle(fontSize: 12, color: p.muted),
                border: InputBorder.none,
              ),
            ),
          ),
          InkWell(
            onTap: _lookup,
            borderRadius: BorderRadius.circular(9),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
              decoration: BoxDecoration(
                color: p.cardSoft,
                borderRadius: BorderRadius.circular(9),
              ),
              child: ProIcon('search', size: 15, color: p.sky),
            ),
          ),
          const SizedBox(width: 6),
          InkWell(
            onTap: () {
              widget.store.todaySubTab = 3;
              widget.store.setTab(1);
            },
            borderRadius: BorderRadius.circular(9),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
              decoration: BoxDecoration(
                color: p.sky.withValues(alpha: 0.16),
                borderRadius: BorderRadius.circular(9),
                border: Border.all(color: p.sky.withValues(alpha: 0.35)),
              ),
              child: Row(
                children: [
                  ProIcon('qr-code', size: 14, color: p.sky),
                  const SizedBox(width: 4),
                  Text(
                    'QR',
                    style: TextStyle(
                      fontFamily: 'Manrope',
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: p.sky,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// 01B · Direktor / Resepshn Bosh sahifasi (Bento KPI, Sparkline & Bugungi navbat)
class PartnerDashboardTab extends StatelessWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerDashboardTab({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final p = palette;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
      children: [
        BrQuickSearchBar(store: store, palette: p),
        const SizedBox(height: 12),

        // Hero KPI Card (#4F46E5 -> #0284C7 -> #059669)
        AuroraCard(
          palette: p,
          gradient: p.heroKpiGradient,
          borderColor: Colors.white.withValues(alpha: 0.22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'TASDIQLANGAN TUSHUM (NOYABR)',
                    style: TextStyle(
                      fontFamily: 'Manrope',
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.5,
                      color: Color(0xFFE0F2FE),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 9,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.25),
                      borderRadius: BorderRadius.circular(99),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.28),
                      ),
                    ),
                    child: const Row(
                      children: [
                        ProIcon(
                          'shield-check',
                          size: 12,
                          color: Color(0xFF6EE7B7),
                        ),
                        SizedBox(width: 4),
                        Text(
                          '0% komissiya',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                formatSom(store.confirmedRevenueSom),
                style: const TextStyle(
                  fontFamily: 'Manrope',
                  fontSize: 25,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                '54,2 mln onlayn · 14,2 mln joyida kassa · ▲ +18.4%',
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFFE0F2FE),
                ),
              ),
              const SizedBox(height: 8),
              const SparklineChart(
                points: [42, 46, 45, 51, 56, 62, 68.4],
                color: Color(0xFF6EE7B7),
                height: 26,
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),

        // 3 Bento KPI Cards
        Row(
          children: [
            Expanded(
              child: _BentoMiniKpi(
                palette: p,
                title: 'Faol bronlar',
                value: '${43 + store.bookings.length} ta',
                badgeText: '32 xona · 16 koyka',
                badgeColor: p.mint,
                icon: 'clipboard-list',
                points: const [30, 34, 38, 41, 45, 48],
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _BentoMiniKpi(
                palette: p,
                title: 'Xona bandligi',
                value: '86.4%',
                badgeText: '42/48 band · 6 bo‘sh',
                badgeColor: p.sky,
                icon: 'bed-double',
                points: const [72, 75, 79, 82, 84, 86.4],
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _BentoMiniKpi(
                palette: p,
                title: 'Bugun navbat',
                value: '9 / 5',
                badgeText: '9 kelish · 5 ketish',
                badgeColor: p.warning,
                icon: 'calendar-check',
                points: const [5, 7, 6, 8, 9, 9],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // 4 Quick Action Tiles with Pro Icons
        Row(
          children: [
            Expanded(
              child: _QuickActionTile(
                palette: p,
                icon: 'scan-line',
                label: 'QR Check-in',
                color: p.sky,
                onTap: () {
                  store.todaySubTab = 3;
                  store.setTab(1);
                },
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _QuickActionTile(
                palette: p,
                icon: 'calendar-days',
                label: 'Shaxmatka',
                color: p.primary,
                onTap: () => store.setTab(2),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _QuickActionTile(
                palette: p,
                icon: 'plus',
                label: 'Qo‘lda bron',
                color: p.mint,
                onTap: () => showManualBookingSheet(context, store, p),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _QuickActionTile(
                palette: p,
                icon: 'printer',
                label: 'E-mehmon',
                color: p.warning,
                onTap: () => showEMehmonAnketasiSheet(
                  context,
                  store,
                  p,
                  store.bookings.first,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),

        // Today's Arriving Guests Card
        AuroraCard(
          palette: p,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      ProIconBox(
                        'user-check',
                        color: p.mint,
                        boxSize: 30,
                        iconSize: 15,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'Bugun keladigan mehmonlar (${store.bookings.length})',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: p.ink,
                        ),
                      ),
                    ],
                  ),
                  InkWell(
                    onTap: () {
                      store.todaySubTab = 0;
                      store.setTab(1);
                    },
                    child: Text(
                      'Barchasi →',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: p.sky,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              for (final b in store.bookings.take(3))
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: InkWell(
                    onTap: () => showBookingDetailSheet(context, store, p, b),
                    borderRadius: BorderRadius.circular(13),
                    child: Container(
                      padding: const EdgeInsets.all(11),
                      decoration: BoxDecoration(
                        color: p.cardSoft,
                        borderRadius: BorderRadius.circular(13),
                        border: Border.all(color: p.border),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    AuroraBadge(
                                      label: b.reference,
                                      color: p.sky,
                                    ),
                                    const SizedBox(width: 6),
                                    Flexible(
                                      child: Text(
                                        b.guestName,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontFamily: 'Manrope',
                                          fontSize: 13,
                                          fontWeight: FontWeight.w800,
                                          color: p.ink,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${b.roomTitle} · ${formatSom(b.totalSom)}',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: p.muted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          AuroraButton(
                            label: b.status == 'CHECKED_IN'
                                ? 'Joylashgan'
                                : 'Joylashtirish',
                            icon: 'circle-check',
                            compact: true,
                            gradient: b.status == 'CHECKED_IN'
                                ? p.primaryGradient
                                : p.mintGradient,
                            onPressed: () async {
                              if (b.status != 'CHECKED_IN') {
                                await store.checkInBooking(b);
                                if (context.mounted) {
                                  showPartnerSnack(
                                    context,
                                    p,
                                    '${b.reference} (${b.guestName}) joylashtirildi!',
                                  );
                                }
                              } else {
                                showBookingDetailSheet(context, store, p, b);
                              }
                            },
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Daily Sanatorium Schedule Card
        AuroraCard(
          palette: p,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      ProIconBox(
                        'heart-pulse',
                        color: p.sky,
                        boxSize: 30,
                        iconSize: 15,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'Sanatoriyadagi kunlik tartib',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: p.ink,
                        ),
                      ),
                    ],
                  ),
                  AuroraBadge(
                    label: 'Muolaja kundaligi',
                    color: p.mint,
                    icon: 'clock',
                  ),
                ],
              ),
              const SizedBox(height: 10),
              for (final item in const [
                ('07:30 – 08:30', 'Ertalabki tog‘ havosida sayr va mineral suv'),
                ('08:30 – 09:30', 'Parhez nonushta (shifokor tavsiyasi bo‘yicha)'),
                ('09:30 – 12:30', 'Asosiy tibbiy muolajalar (Tuzli g‘or, Fizioterapiya)'),
                ('14:00 – 16:00', 'Yangi mehmonlarni joylashtirish (Check-in)'),
              ])
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: p.cardSoft,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: [
                        Text(
                          item.$1,
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: p.sky,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            item.$2,
                            style: TextStyle(
                              fontSize: 11.5,
                              color: p.ink,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _BentoMiniKpi extends StatelessWidget {
  final PartnerPalette palette;
  final String title;
  final String value;
  final String badgeText;
  final Color badgeColor;
  final String icon;
  final List<double> points;

  const _BentoMiniKpi({
    required this.palette,
    required this.title,
    required this.value,
    required this.badgeText,
    required this.badgeColor,
    required this.icon,
    required this.points,
  });

  @override
  Widget build(BuildContext context) {
    return AuroraCard(
      palette: palette,
      padding: const EdgeInsets.all(11),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color: palette.muted,
                  ),
                ),
              ),
              ProIcon(icon, size: 13, color: badgeColor),
            ],
          ),
          const SizedBox(height: 5),
          Text(
            value,
            style: TextStyle(
              fontFamily: 'Manrope',
              fontSize: 17,
              fontWeight: FontWeight.w800,
              color: palette.ink,
            ),
          ),
          const SizedBox(height: 4),
          SparklineChart(points: points, color: badgeColor, height: 18),
          const SizedBox(height: 4),
          Text(
            badgeText,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 9.5,
              fontWeight: FontWeight.w800,
              color: badgeColor,
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickActionTile extends StatelessWidget {
  final PartnerPalette palette;
  final String icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _QuickActionTile({
    required this.palette,
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AuroraCard(
      palette: palette,
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
      backgroundColor: palette.cardSoft,
      onTap: onTap,
      child: Column(
        children: [
          ProIconBox(icon, color: color, boxSize: 34, iconSize: 17),
          const SizedBox(height: 6),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontFamily: 'Manrope',
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
              color: palette.ink,
            ),
          ),
        ],
      ),
    );
  }
}

/// 01C & 02A · Bugungi ishlar (Check-in / Check-out) va Kamera QR-Vaucher Skaneri
class PartnerTodayAndQrTab extends StatefulWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerTodayAndQrTab({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  State<PartnerTodayAndQrTab> createState() => _PartnerTodayAndQrTabState();
}

class _PartnerTodayAndQrTabState extends State<PartnerTodayAndQrTab> {
  final TextEditingController _qrBrCtrl = TextEditingController(text: '48219');
  bool _torchOn = false;

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    final store = widget.store;
    final tab = store.todaySubTab;

    final filtered = store.bookings.where((b) {
      if (tab == 0) return b.status == 'CONFIRMED' || b.status == 'CHECKED_IN';
      if (tab == 1) return b.status == 'CHECKED_IN' || b.status == 'CHECKED_OUT';
      if (tab == 2) return b.remainingSom > 0 || b.status == 'UNPAID';
      return true;
    }).toList();

    final scannedBooking =
        store.findBookingByQuery(_qrBrCtrl.text) ?? store.bookings.first;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Resepshn va Operatsion markaz',
                  style: TextStyle(fontSize: 11.5, color: p.muted),
                ),
                Text(
                  tab == 3
                      ? 'QR-Vaucher & Pasport Skaner'
                      : 'Bugungi ishlar · 29-Noyabr',
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: p.ink,
                  ),
                ),
              ],
            ),
            AuroraBadge(
              label: tab == 3 ? 'Skaner Faol' : 'Jonli (20s)',
              color: p.mint,
              icon: tab == 3 ? 'scan-line' : 'refresh-cw',
            ),
          ],
        ),
        const SizedBox(height: 12),

        // 4 Segmented Tabs: Keladiganlar, Ketadiganlar, To'lovi qolgan, QR Skaner
        Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: p.card,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: p.border),
          ),
          child: Row(
            children: [
              for (final item in [
                (0, 'Kelish (${store.bookings.length})', 'user-check'),
                (1, 'Ketish (5)', 'log-out'),
                (2, 'Qoldiq (2)', 'credit-card'),
                (3, 'QR Skan', 'qr-code'),
              ])
                Expanded(
                  child: InkWell(
                    onTap: () => setState(() => store.todaySubTab = item.$1),
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      decoration: BoxDecoration(
                        gradient: tab == item.$1 ? p.primaryGradient : null,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          ProIcon(
                            item.$3,
                            size: 12.5,
                            color: tab == item.$1 ? Colors.white : p.muted,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              item.$2,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                color: tab == item.$1 ? Colors.white : p.muted,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        if (tab == 3) ...[
          // 02A · Camera QR-Voucher Viewfinder
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: p.borderStrong, width: 1.4),
              gradient: RadialGradient(
                colors: [
                  p.sky.withValues(alpha: 0.20),
                  const Color(0xFF060A18),
                ],
                radius: 0.9,
              ),
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    AuroraBadge(
                      label: 'Avto-fokus · QR & MRZ',
                      color: p.sky,
                      icon: 'camera',
                    ),
                    InkWell(
                      onTap: () => setState(() => _torchOn = !_torchOn),
                      borderRadius: BorderRadius.circular(99),
                      child: AuroraBadge(
                        label: _torchOn ? 'Chiroq Yoqilgan' : 'Chiroq',
                        color: _torchOn ? p.warning : p.muted,
                        icon: 'flashlight',
                        filled: _torchOn,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Stack(
                  alignment: Alignment.center,
                  children: [
                    Container(
                      width: 176,
                      height: 176,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(22),
                        border: Border.all(color: p.sky, width: 3),
                        boxShadow: [
                          BoxShadow(
                            color: p.sky.withValues(alpha: 0.35),
                            blurRadius: 24,
                          ),
                        ],
                      ),
                      child: QrImageView(
                        data:
                            'https://sihhat.uz/vaucher/${scannedBooking.reference}',
                        backgroundColor: Colors.white,
                      ),
                    ),
                    Container(
                      width: 162,
                      height: 3,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            Colors.transparent,
                            p.mint,
                            p.sky,
                            Colors.transparent,
                          ],
                        ),
                        boxShadow: [
                          BoxShadow(color: p.sky, blurRadius: 10),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                const Text(
                  'Mijoz ilovasidagi Elektron QR-Vaucherni ramkaga tuting yoki 5 xonali BR-kodni tanlang',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 11.5,
                    color: Color(0xFFCBD5E1),
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  children: [
                    for (final b in store.bookings)
                      ChoiceChip(
                        label: Text(b.reference),
                        selected: scannedBooking.reference == b.reference,
                        selectedColor: p.primary,
                        backgroundColor: p.cardSoft,
                        labelStyle: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: scannedBooking.reference == b.reference
                              ? Colors.white
                              : p.ink,
                        ),
                        onSelected: (_) => setState(
                          () => _qrBrCtrl.text = b.reference.replaceAll(
                            'BR-',
                            '',
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Instant Verified QR Result Card
          AuroraCard(
            palette: p,
            borderColor: p.sky,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        AuroraBadge(
                          label: scannedBooking.reference,
                          color: p.sky,
                          filled: true,
                        ),
                        const SizedBox(width: 6),
                        AuroraBadge(
                          label: 'QR-Vaucher haqiqiy (0.1s)',
                          color: p.mint,
                          icon: 'circle-check',
                        ),
                      ],
                    ),
                    Text(
                      '#${scannedBooking.customerPublicId}',
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: p.sky,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  scannedBooking.guestName,
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: p.ink,
                  ),
                ),
                Text(
                  '${scannedBooking.phone} · Pasport: ${scannedBooking.passport}',
                  style: TextStyle(fontSize: 11.5, color: p.muted),
                ),
                Divider(color: p.border, height: 18),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Xona va joylashish',
                            style: TextStyle(fontSize: 10.5, color: p.muted),
                          ),
                          Text(
                            scannedBooking.roomTitle,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: p.ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            'To‘lov holati',
                            style: TextStyle(fontSize: 10.5, color: p.muted),
                          ),
                          Text(
                            '${formatSom(scannedBooking.paidSom)} (To‘langan)',
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: p.mint,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: AuroraButton(
                        label: scannedBooking.status == 'CHECKED_IN'
                            ? 'Joylashgan · Tafsilotni ochish'
                            : 'Darhol joylashtirish (Check-in)',
                        icon: 'circle-check',
                        gradient: scannedBooking.status == 'CHECKED_IN'
                            ? p.primaryGradient
                            : p.mintGradient,
                        onPressed: () async {
                          if (scannedBooking.status != 'CHECKED_IN') {
                            await store.checkInBooking(scannedBooking);
                            if (context.mounted) {
                              showPartnerSnack(
                                context,
                                p,
                                '${scannedBooking.reference} QR-Vaucher orqali joylashtirildi!',
                              );
                            }
                          } else {
                            showBookingDetailSheet(
                              context,
                              store,
                              p,
                              scannedBooking,
                            );
                          }
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    AuroraButton(
                      label: 'Anketa',
                      icon: 'printer',
                      color: p.cardSoft,
                      onPressed: () => showEMehmonAnketasiSheet(
                        context,
                        store,
                        p,
                        scannedBooking,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ] else ...[
          // 01C · Actionable Booking Cards for Keladiganlar / Ketadiganlar / To'lovi qolgan
          for (final b in filtered)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: AuroraCard(
                palette: p,
                onTap: () => showBookingDetailSheet(context, store, p, b),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            AuroraBadge(
                              label: b.reference,
                              color: p.sky,
                              filled: true,
                            ),
                            const SizedBox(width: 8),
                            ProIcon(
                              b.source == 'Mobil ilova'
                                  ? 'smartphone'
                                  : (b.source == 'Kasaba uyushmasi'
                                        ? 'building-2'
                                        : 'phone'),
                              size: 13,
                              color: p.muted,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              b.source,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: p.muted,
                              ),
                            ),
                          ],
                        ),
                        AuroraBadge(
                          label: b.remainingSom > 0
                              ? 'Qoldiq: ${formatSom(b.remainingSom)}'
                              : (b.status == 'CHECKED_IN'
                                    ? 'Joylashgan'
                                    : 'To‘langan (${formatSom(b.paidSom)})'),
                          color: b.remainingSom > 0
                              ? p.warning
                              : (b.status == 'CHECKED_IN' ? p.sky : p.mint),
                          icon: b.remainingSom > 0
                              ? 'credit-card'
                              : 'circle-check',
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      b.guestName,
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: p.ink,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Pasport: ${b.passport} · ${b.phone}',
                      style: TextStyle(fontSize: 11.5, color: p.muted),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: p.cardSoft,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          ProIcon(
                            b.bedNumber > 0 ? 'bed-single' : 'bed-double',
                            size: 15,
                            color: p.sky,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              '${b.roomTitle} · ${b.nights} tun',
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: p.ink,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: AuroraButton(
                            label: b.remainingSom > 0
                                ? 'To‘lov qabuli (Naqd / Terminal)'
                                : (b.status == 'CHECKED_IN'
                                      ? 'Ketishni tasdiqlash (Check-out)'
                                      : '1-klik Joylashtirish (Check-in)'),
                            icon: b.remainingSom > 0
                                ? 'credit-card'
                                : 'circle-check',
                            compact: true,
                            gradient: b.remainingSom > 0
                                ? null
                                : (b.status == 'CHECKED_IN'
                                      ? p.primaryGradient
                                      : p.mintGradient),
                            color: b.remainingSom > 0 ? p.warning : null,
                            onPressed: () async {
                              if (b.remainingSom > 0) {
                                await store.recordOnsitePayment(
                                  booking: b,
                                  amountSom: b.remainingSom,
                                  methodLabel: 'Joyida terminal (Uzcard)',
                                  receiptCode: 'Chek #005190',
                                );
                                if (context.mounted) {
                                  showPartnerSnack(
                                    context,
                                    p,
                                    '${b.reference} qoldiq to‘lovi qabul qilindi!',
                                  );
                                }
                              } else if (b.status == 'CHECKED_IN') {
                                await store.checkOutBooking(b);
                                if (context.mounted) {
                                  showPartnerSnack(
                                    context,
                                    p,
                                    '${b.reference} Check-out qilindi.',
                                  );
                                }
                              } else {
                                await store.checkInBooking(b);
                                if (context.mounted) {
                                  showPartnerSnack(
                                    context,
                                    p,
                                    '${b.reference} (${b.guestName}) joylashtirildi!',
                                  );
                                }
                              }
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                        AuroraButton(
                          label: 'E-mehmon',
                          icon: 'printer',
                          compact: true,
                          color: p.cardSoft,
                          onPressed: () =>
                              showEMehmonAnketasiSheet(context, store, p, b),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
        ],
      ],
    );
  }
}

/// 03A & 03B · Mobil Shaxmatka (Bandlik Kalendari) va Xona Pasporti (4 koyka)
class PartnerShaxmatkaTab extends StatelessWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerShaxmatkaTab({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final p = palette;
    final selRoom = store.selectedRoom;
    const days = ['22', '23', '24', '25', '26', '27'];

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 22),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '48 xona · 112 koyka-o‘rin · Shaxmatka Pro V3',
                  style: TextStyle(fontSize: 11.5, color: p.muted),
                ),
                Text(
                  'Bandlik Kalendari (Shaxmatka)',
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: p.ink,
                  ),
                ),
              ],
            ),
            AuroraButton(
              label: '+ Bron',
              icon: 'plus',
              compact: true,
              onPressed: () => showManualBookingSheet(
                context,
                store,
                p,
                initialRoom: selRoom,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),

        // Date Range Strip
        AuroraCard(
          palette: p,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              ProIcon('chevron-left', size: 16, color: p.sky),
              Row(
                children: [
                  ProIcon('calendar-days', size: 15, color: p.sky),
                  const SizedBox(width: 6),
                  Text(
                    store.shaxmatkaRangeLabel,
                    style: TextStyle(
                      fontFamily: 'Manrope',
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: p.ink,
                    ),
                  ),
                ],
              ),
              ProIcon('chevron-right', size: 16, color: p.sky),
            ],
          ),
        ),
        const SizedBox(height: 8),

        // Status Legend Row
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceAround,
          children: [
            _LegendDot(color: p.mint, label: 'Butun xona'),
            _LegendDot(color: p.sky, label: '●●●○ Koyka-o‘rin'),
            _LegendDot(color: p.warning, label: 'Kutilmoqda'),
            _LegendDot(color: p.danger, label: 'Ta’mirda'),
          ],
        ),
        const SizedBox(height: 10),

        // Shaxmatka Room Matrix Cards
        for (final room in store.rooms)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: AuroraCard(
              palette: p,
              borderColor: room.code == selRoom.code ? p.sky : p.border,
              onTap: () => store.selectShaxmatkaRoom(room.code),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              room.title,
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 13.5,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                            Text(
                              room.inMaintenance
                                  ? (room.maintenanceReason ?? 'Ta’mirda')
                                  : room.subtitle,
                              style: TextStyle(fontSize: 11, color: p.muted),
                            ),
                          ],
                        ),
                      ),
                      AuroraBadge(
                        label: room.inMaintenance
                            ? 'Ta’mirda'
                            : (room.isKoykaRoom
                                  ? '${room.occupiedBeds}/${room.capacity} Koyka · ${room.freeBeds} bo‘sh'
                                  : (room.occupiedBeds > 0
                                        ? 'Band (${room.capacity}/${room.capacity})'
                                        : 'Bo‘sh')),
                        color: room.inMaintenance
                            ? p.danger
                            : (room.isKoykaRoom ? p.sky : p.mint),
                        icon: room.inMaintenance
                            ? 'wrench'
                            : (room.isKoykaRoom ? 'bed-single' : 'bed-double'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      for (var i = 0; i < days.length; i++)
                        Expanded(
                          child: Padding(
                            padding: EdgeInsets.only(right: i == 5 ? 0 : 5),
                            child: _ShaxmatkaDayCell(
                              palette: p,
                              dayNum: days[i],
                              state: room.dayStates[i],
                              occupied: room.occupiedBeds,
                              capacity: room.capacity,
                              selected: room.code == selRoom.code && i == 2,
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),

        const SizedBox(height: 6),

        // 03B · Selected Room Passport (Xona Pasporti - 4 Koyka Inspector)
        AuroraCard(
          palette: p,
          borderColor: p.sky,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      ProIconBox(
                        'bed-single',
                        color: p.sky,
                        gradient: p.primaryGradient,
                      ),
                      const SizedBox(width: 10),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Shaxmatka · Xona Pasporti',
                            style: TextStyle(fontSize: 11, color: p.muted),
                          ),
                          Text(
                            '${selRoom.code}-xona · 24-Noyabr',
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: p.ink,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  AuroraBadge(
                    label: selRoom.inMaintenance
                        ? 'Yopiq'
                        : '${selRoom.occupiedBeds}/${selRoom.capacity} Band · ${selRoom.freeBeds} bo‘sh',
                    color: selRoom.inMaintenance ? p.danger : p.mint,
                  ),
                ],
              ),
              const SizedBox(height: 10),
              for (final bed in selRoom.beds)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Container(
                    padding: const EdgeInsets.all(11),
                    decoration: BoxDecoration(
                      color: bed.isOccupied
                          ? p.cardSoft
                          : p.mint.withValues(alpha: 0.10),
                      borderRadius: BorderRadius.circular(13),
                      border: Border.all(
                        color: bed.isOccupied
                            ? p.border
                            : p.mint.withValues(alpha: 0.45),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                ProIcon(
                                  bed.isOccupied ? 'bed-single' : 'sparkles',
                                  size: 14,
                                  color: bed.isOccupied ? p.sky : p.mint,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  bed.isOccupied
                                      ? '${bed.bedIndex}-koyka · Band'
                                      : '${bed.bedIndex}-koyka · BO‘SH O‘RIN',
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 12,
                                    fontWeight: FontWeight.w800,
                                    color: bed.isOccupied ? p.sky : p.mint,
                                  ),
                                ),
                              ],
                            ),
                            AuroraBadge(
                              label: bed.isOccupied
                                  ? (bed.dateRange ?? '22.11 — 29.11')
                                  : '24.11 dan bo‘sh',
                              color: bed.isOccupied ? p.muted : p.mint,
                            ),
                          ],
                        ),
                        const SizedBox(height: 5),
                        Text(
                          bed.isOccupied
                              ? bed.guestName!
                              : 'Yangi mehmon joylashtirish mumkin',
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                            color: p.ink,
                          ),
                        ),
                        Text(
                          bed.isOccupied
                              ? '${bed.sourceLabel} · Pasport: ${bed.passport}'
                              : 'Narxi: ${formatSom(selRoom.pricePerNightSom)}/tun (3 mahal ovqat + muolaja)',
                          style: TextStyle(fontSize: 11, color: p.muted),
                        ),
                        if (!bed.isOccupied) ...[
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: AuroraButton(
                                  label:
                                      '+ ${bed.bedIndex}-koykaga bron qo‘shish',
                                  icon: 'plus',
                                  compact: true,
                                  onPressed: () => showManualBookingSheet(
                                    context,
                                    store,
                                    p,
                                    initialRoom: selRoom,
                                    initialBed: bed.bedIndex,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              AuroraButton(
                                label: 'Kutishdan',
                                icon: 'bell',
                                compact: true,
                                color: p.cardSoft,
                                onPressed: () {
                                  store.crmSubTab = 1;
                                  store.setTab(3);
                                },
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              const SizedBox(height: 4),
              Row(
                children: [
                  Expanded(
                    child: AuroraButton(
                      label: selRoom.inMaintenance
                          ? 'Ta’mirdan ochish'
                          : 'Xonani ta’mirga yopish',
                      icon: 'wrench',
                      compact: true,
                      color: selRoom.inMaintenance ? p.mint : p.danger,
                      onPressed: () {
                        store.toggleRoomMaintenance(selRoom);
                        showPartnerSnack(
                          context,
                          p,
                          selRoom.inMaintenance
                              ? '${selRoom.code}-xona vaqtincha ta’mirga yopildi.'
                              : '${selRoom.code}-xona qayta sotuvga ochildi!',
                          icon: 'wrench',
                        );
                      },
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _LegendDot extends StatelessWidget {
  final Color color;
  final String label;

  const _LegendDot({required this.color, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 9,
          height: 9,
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(3),
          ),
        ),
        const SizedBox(width: 5),
        Text(
          label,
          style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700),
        ),
      ],
    );
  }
}

class _ShaxmatkaDayCell extends StatelessWidget {
  final PartnerPalette palette;
  final String dayNum;
  final String state;
  final int occupied;
  final int capacity;
  final bool selected;

  const _ShaxmatkaDayCell({
    required this.palette,
    required this.dayNum,
    required this.state,
    required this.occupied,
    required this.capacity,
    required this.selected,
  });

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    String sub;
    if (state == 'MAINT') {
      bg = palette.danger.withValues(alpha: 0.16);
      fg = palette.danger;
      sub = 'Yopiq';
    } else if (state == 'BAND') {
      bg = palette.mint.withValues(alpha: 0.18);
      fg = palette.mint;
      sub = 'Band';
    } else if (state == 'KOYKA') {
      bg = palette.sky.withValues(alpha: 0.18);
      fg = palette.sky;
      sub = '$occupied/$capacity';
    } else {
      bg = palette.cardSoft;
      fg = palette.muted;
      sub = '+Bo‘sh';
    }

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 2),
      decoration: BoxDecoration(
        gradient: selected ? palette.primaryGradient : null,
        color: selected ? null : bg,
        borderRadius: BorderRadius.circular(9),
        border: Border.all(
          color: selected ? Colors.white : fg.withValues(alpha: 0.35),
        ),
      ),
      child: Column(
        children: [
          Text(
            dayNum,
            style: TextStyle(
              fontFamily: 'Manrope',
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: selected ? Colors.white : fg,
            ),
          ),
          Text(
            sub,
            style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w700,
              color: selected ? Colors.white : fg,
            ),
          ),
        ],
      ),
    );
  }
}

/// 04A, 04B, 04C · 3-Tabli Bronlar va Mijozlar CRM (Bronlar, Kutish & 6+ oy, Profsoyuz)
class PartnerCrmTab extends StatelessWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerCrmTab({required this.store, required this.palette, super.key});

  @override
  Widget build(BuildContext context) {
    final p = palette;
    final sub = store.crmSubTab;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 22),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '3-Tabli Mijozlar va Bronlar Tizimi',
                  style: TextStyle(fontSize: 11.5, color: p.muted),
                ),
                Text(
                  'Bronlar va Mijozlar CRM',
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: p.ink,
                  ),
                ),
              ],
            ),
            AuroraButton(
              label: sub == 2
                  ? '+ Kvota'
                  : (sub == 1 ? '+ So‘rov' : '+ Yangi bron'),
              icon: 'plus',
              compact: true,
              onPressed: () {
                if (sub == 0) {
                  showManualBookingSheet(context, store, p);
                } else if (sub == 1) {
                  store.addWaitlistLead(
                    name: 'Xolmatov Sardorbek',
                    phone: '+998 90 998 77 66',
                    placement: '1 joy (Erkaklar koyka · 104-xona)',
                    note: 'Nafas yo‘llari va Tuzli g‘or · 10 kun',
                  );
                  showPartnerSnack(
                    context,
                    p,
                    'Kutish ro‘yxatiga yangi mijoz so‘rovi qo‘shildi!',
                  );
                } else {
                  store.addUnionQuota(
                    organization: 'O‘zbekneftgaz AJ Kasaba uyushmasi',
                    contractCode: 'UNG-2026/19',
                    phone: '+998 71 207 27 72',
                    totalVouchers: 10,
                  );
                  showPartnerSnack(
                    context,
                    p,
                    'Yangi korxona kvota shartnomasi qo‘shildi!',
                  );
                }
              },
            ),
          ],
        ),
        const SizedBox(height: 12),

        // 3 CRM Segmented Tabs
        Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: p.card,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: p.border),
          ),
          child: Row(
            children: [
              for (final item in [
                (0, 'Bronlar (${store.bookings.length})', 'clipboard-list'),
                (1, 'Kutish & CRM (${store.waitlist.length})', 'bell'),
                (2, 'Profsoyuz (${store.unionQuotas.length})', 'building-2'),
              ])
                Expanded(
                  child: InkWell(
                    onTap: () {
                      store.crmSubTab = item.$1;
                      // trigger rebuild
                      store.setTab(3);
                    },
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      decoration: BoxDecoration(
                        gradient: sub == item.$1 ? p.primaryGradient : null,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          ProIcon(
                            item.$3,
                            size: 13,
                            color: sub == item.$1 ? Colors.white : p.muted,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              item.$2,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                color: sub == item.$1 ? Colors.white : p.muted,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        if (sub == 0) ...[
          // 04A · Barcha bronlar & BR-XXXXX Search
          BrQuickSearchBar(store: store, palette: p),
          const SizedBox(height: 12),
          for (final b in store.bookings)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: AuroraCard(
                palette: p,
                onTap: () => showBookingDetailSheet(context, store, p, b),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        AuroraBadge(
                          label: b.reference,
                          color: p.sky,
                          filled: true,
                        ),
                        AuroraBadge(
                          label: '${b.status} · ${b.source}',
                          color: b.status == 'CHECKED_IN'
                              ? p.mint
                              : (b.remainingSom > 0 ? p.warning : p.sky),
                        ),
                      ],
                    ),
                    const SizedBox(height: 7),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            b.guestName,
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                              color: p.ink,
                            ),
                          ),
                        ),
                        Text(
                          '#${b.customerPublicId}',
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: p.sky,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${b.checkIn} – ${b.checkOut} (${b.nights} tun) · ${b.roomTitle}',
                      style: TextStyle(fontSize: 11.5, color: p.muted),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          formatSom(b.totalSom),
                          style: TextStyle(
                            fontFamily: 'Manrope',
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: p.mint,
                          ),
                        ),
                        Row(
                          children: [
                            AuroraButton(
                              label: 'E-mehmon',
                              icon: 'printer',
                              compact: true,
                              color: p.cardSoft,
                              onPressed: () => showEMehmonAnketasiSheet(
                                context,
                                store,
                                p,
                                b,
                              ),
                            ),
                            const SizedBox(width: 6),
                            AuroraButton(
                              label: b.status == 'CHECKED_IN'
                                  ? 'Tafsilot'
                                  : 'Check-in',
                              icon: 'circle-check',
                              compact: true,
                              onPressed: () =>
                                  showBookingDetailSheet(context, store, p, b),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
        ] else if (sub == 1) ...[
          // 04B · Kutish ro'yxati (Waitlist) & 6+ oy Doimiy Mijozlar CRM
          Row(
            children: [
              Expanded(
                child: AuroraCard(
                  palette: p,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Kutish ro‘yxati',
                        style: TextStyle(fontSize: 11, color: p.muted),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '9 nafar mijoz',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: p.ink,
                        ),
                      ),
                      const SizedBox(height: 4),
                      AuroraBadge(
                        label: '5 koyka · 4 butun xona',
                        color: p.warning,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: AuroraCard(
                  palette: p,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '6+ oy qayta taklif',
                        style: TextStyle(fontSize: 11, color: p.muted),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '18 nafar mijoz',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: p.ink,
                        ),
                      ),
                      const SizedBox(height: 4),
                      AuroraBadge(label: 'Doimiy mijozlar', color: p.sky),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          for (final lead in store.waitlist)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: AuroraCard(
                palette: p,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        AuroraBadge(
                          label: lead.isSixMonthRecall
                              ? '6+ oy qayta chaqirish'
                              : 'Kutish ro‘yxati',
                          color: lead.isSixMonthRecall ? p.sky : p.warning,
                          icon: lead.isSixMonthRecall ? 'refresh-cw' : 'bell',
                        ),
                        Text(
                          lead.requestedDate,
                          style: TextStyle(fontSize: 11, color: p.muted),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      lead.name,
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: p.ink,
                      ),
                    ),
                    Text(
                      '${lead.phone} · ${lead.placementPreference}',
                      style: TextStyle(fontSize: 11.5, color: p.muted),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: p.cardSoft,
                        borderRadius: BorderRadius.circular(9),
                      ),
                      child: Row(
                        children: [
                          ProIcon('stethoscope', size: 14, color: p.mint),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              lead.specialtyNote,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: p.ink,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: AuroraButton(
                            label: lead.converted
                                ? 'Bron qilindi'
                                : 'Bo‘sh koykaga bron qilish',
                            icon: 'circle-check',
                            compact: true,
                            gradient: lead.converted
                                ? p.mintGradient
                                : p.primaryGradient,
                            onPressed: lead.converted
                                ? null
                                : () async {
                                    final bk = await store.convertWaitlistLead(
                                      lead,
                                    );
                                    if (context.mounted) {
                                      showPartnerSnack(
                                        context,
                                        p,
                                        '${lead.name} uchun ${bk.reference} broni yaratildi!',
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
            ),
        ] else ...[
          // 04C · Kasaba uyushmalari (Profsoyuz) va Korxona kvotalari
          AuroraCard(
            palette: p,
            gradient: p.heroKpiGradient,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'KASABA UYUSHMALARI KVOTASI',
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFFE0F2FE),
                      ),
                    ),
                    AuroraBadge(
                      label: '68.5% o‘zlashtirildi',
                      color: p.mint,
                      filled: true,
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  '${store.unionQuotas.fold<int>(0, (s, q) => s + q.usedVouchers)} / ${store.unionQuotas.fold<int>(0, (s, q) => s + q.totalVouchers)} yo‘llanma',
                  style: const TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
                const Text(
                  'Shartnoma asosida ajratilgan o‘rinlar · 0% komissiya',
                  style: TextStyle(fontSize: 11.5, color: Color(0xFFE0F2FE)),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          for (final q in store.unionQuotas)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: AuroraCard(
                palette: p,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            q.organization,
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: p.ink,
                            ),
                          ),
                        ),
                        AuroraBadge(
                          label:
                              '${q.usedVouchers} / ${q.totalVouchers} yo‘llanma',
                          color: p.mint,
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Shartnoma: ${q.contractCode} · Aloqa: ${q.contactPhone}',
                      style: TextStyle(fontSize: 11, color: p.muted),
                    ),
                    const SizedBox(height: 10),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(99),
                      child: LinearProgressIndicator(
                        value: q.ratio,
                        minHeight: 8,
                        backgroundColor: p.cardSoft,
                        valueColor: AlwaysStoppedAnimation<Color>(p.sky),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Qolgan bo‘sh kvota: ${q.remaining} ta yo‘llanma',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: p.muted,
                          ),
                        ),
                        AuroraButton(
                          label: '+1 Yo‘llanma keldi',
                          icon: 'plus',
                          compact: true,
                          onPressed: () {
                            store.incrementUnionQuota(q);
                            showPartnerSnack(
                              context,
                              p,
                              '${q.organization} bo‘yicha +1 yo‘llanma hisobga olindi!',
                            );
                          },
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
        ],
      ],
    );
  }
}

/// 05A, 05C, 06A, 06B, 06C · Kabinet: Moliya/Kassa, Sanatoriya Profili, Yordam Chati va Jamoa/AuthEvent
class PartnerCabinetTab extends StatefulWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerCabinetTab({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  State<PartnerCabinetTab> createState() => _PartnerCabinetTabState();
}

class _PartnerCabinetTabState extends State<PartnerCabinetTab> {
  final TextEditingController _chatCtrl = TextEditingController();

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    final store = widget.store;
    final sub = store.cabinetSubTab;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      children: [
        // 4 Sub-tabs: Moliya, Profil, Yordam Chat, Jamoa & Auth
        Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: p.card,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: p.border),
          ),
          child: Row(
            children: [
              for (final item in [
                (0, 'Moliya', 'wallet'),
                (1, 'Profil', 'building-2'),
                (2, 'Yordam Chat', 'message-square'),
                (3, 'Jamoa & Soz.', 'users'),
              ])
                Expanded(
                  child: InkWell(
                    onTap: () => setState(() => store.cabinetSubTab = item.$1),
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      decoration: BoxDecoration(
                        gradient: sub == item.$1 ? p.primaryGradient : null,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          ProIcon(
                            item.$3,
                            size: 13,
                            color: sub == item.$1 ? Colors.white : p.muted,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              item.$2,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                color: sub == item.$1 ? Colors.white : p.muted,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        if (sub == 0) ...[
          // 05A · Direktor Moliya, Joyida kassa tasdig'i (CORRECTED auditi) va Bank O'tkazmalari
          Row(
            children: [
              Expanded(
                child: AuroraCard(
                  palette: p,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Bankka o‘tkazilgan',
                        style: TextStyle(fontSize: 11, color: p.muted),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '49,8 mln so‘m',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: p.ink,
                        ),
                      ),
                      const SizedBox(height: 4),
                      AuroraBadge(label: '4,4 mln so‘m yo‘lda', color: p.mint),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: AuroraCard(
                  palette: p,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Joyida kassa (Noyabr)',
                        style: TextStyle(fontSize: 11, color: p.muted),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '14,2 mln so‘m',
                        style: TextStyle(
                          fontFamily: 'Manrope',
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: p.ink,
                        ),
                      ),
                      const SizedBox(height: 4),
                      AuroraBadge(
                        label: '8,4 naqd · 5,8 terminal',
                        color: p.sky,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Direktor tasdig‘ini kutayotgan (${store.pendingCashierApprovals.length})',
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: p.ink,
                      ),
                    ),
                    AuroraBadge(
                      label: 'Kassa auditi',
                      color: p.warning,
                      icon: 'shield-check',
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (store.pendingCashierApprovals.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: Text(
                      'Barcha joyida kassa to‘lovlari tasdiqlangan ✓',
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: p.mint,
                      ),
                    ),
                  )
                else
                  for (final entry in store.pendingCashierApprovals)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Container(
                        padding: const EdgeInsets.all(11),
                        decoration: BoxDecoration(
                          color: p.cardSoft,
                          borderRadius: BorderRadius.circular(13),
                          border: Border.all(color: p.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Text(
                                    entry.methodLabel,
                                    style: TextStyle(
                                      fontFamily: 'Manrope',
                                      fontSize: 13,
                                      fontWeight: FontWeight.w800,
                                      color: p.ink,
                                    ),
                                  ),
                                ),
                                Text(
                                  formatSom(entry.amountSom),
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 14,
                                    fontWeight: FontWeight.w800,
                                    color: p.warning,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 3),
                            Text(
                              '${entry.receiptCode} · ${entry.timestamp} · Resepshn: Umarova M.',
                              style: TextStyle(fontSize: 11, color: p.muted),
                            ),
                            const SizedBox(height: 9),
                            Row(
                              children: [
                                Expanded(
                                  child: AuroraButton(
                                    label: 'Tasdiqlash',
                                    icon: 'check',
                                    compact: true,
                                    gradient: p.mintGradient,
                                    onPressed: () async {
                                      await store.approveCashierPayment(entry);
                                      if (context.mounted) {
                                        showPartnerSnack(
                                          context,
                                          p,
                                          '${formatSom(entry.amountSom)} kassa qaydi tasdiqlandi!',
                                        );
                                      }
                                    },
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: AuroraButton(
                                    label: 'Tuzatish (CORRECTED)',
                                    icon: 'pencil',
                                    compact: true,
                                    color: p.card,
                                    onPressed: () {
                                      store.markCashierPaymentCorrected(entry);
                                      showPartnerSnack(
                                        context,
                                        p,
                                        'Kassa qaydi CORRECTED holatiga o‘tkazildi.',
                                      );
                                    },
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'So‘nggi bank o‘tkazmalari (Payouts)',
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: p.ink,
                      ),
                    ),
                    AuroraBadge(label: '0% komissiya', color: p.mint),
                  ],
                ),
                const SizedBox(height: 10),
                for (final po in const [
                  ('O‘tkazma #PO-2026-114', 'Agrobank MFO 00394 · 25.11.2026', '28 400 000 so‘m', true),
                  ('O‘tkazma #PO-2026-111', 'Agrobank MFO 00394 · 18.11.2026', '21 400 000 so‘m', true),
                  ('O‘tkazma #PO-2026-119', 'Agrobank MFO 00394 · 29.11.2026', '4 400 000 so‘m', false),
                ])
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: p.cardSoft,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                po.$1,
                                style: TextStyle(
                                  fontFamily: 'Manrope',
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w800,
                                  color: p.ink,
                                ),
                              ),
                              Text(
                                po.$2,
                                style: TextStyle(fontSize: 10.5, color: p.muted),
                              ),
                            ],
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                po.$3,
                                style: TextStyle(
                                  fontFamily: 'Manrope',
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w800,
                                  color: po.$4 ? p.mint : p.warning,
                                ),
                              ),
                              AuroraBadge(
                                label: po.$4
                                    ? 'Bank tasdiqlagan'
                                    : 'Yo‘lda (In-transit)',
                                color: po.$4 ? p.mint : p.warning,
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ] else if (sub == 1) ...[
          // 05C · Sanatoriya profili, Rasmlar (Kamera/Galereya) va Tariflar
          Container(
            height: 150,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: p.borderStrong),
              image: const DecorationImage(
                image: AssetImage('assets/branding/hero-retreat.jpg'),
                fit: BoxFit.cover,
              ),
            ),
            foregroundDecoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              gradient: LinearGradient(
                colors: [
                  Colors.black.withValues(alpha: 0.18),
                  const Color(0xFF0A0F1F).withValues(alpha: 0.88),
                ],
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
              ),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    AuroraBadge(
                      label: 'Bosh sahifada (Mashhur)',
                      color: p.mint,
                      icon: 'star',
                      filled: true,
                    ),
                    AuroraBadge(
                      label: '${store.uploadedPhotosCount} / 30 surat',
                      color: p.sky,
                      icon: 'image',
                      filled: true,
                    ),
                  ],
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      store.activeSanatorium,
                      style: const TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: Colors.white,
                      ),
                    ),
                    const Text(
                      '2000m tog‘ balandligi · Nashrda · 0% komissiya',
                      style: TextStyle(fontSize: 11.5, color: Color(0xFFE2E8F0)),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          AuroraButton(
            label: 'Kamera yoki Galereyadan yangi surat yuklash',
            icon: 'camera',
            onPressed: () async {
              final picked = await store.pickSanatoriumPhoto();
              if (context.mounted) {
                showPartnerSnack(
                  context,
                  p,
                  picked
                      ? 'Galereyadan yangi surat yuklandi (${store.uploadedPhotosCount}/30)!'
                      : 'Surat tanlash oynasi ochildi.',
                  icon: 'image',
                );
              }
            },
          ),
          const SizedBox(height: 12),

          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '«Qaysi dardga davo?» ixtisoslik yo‘nalishlari',
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: p.ink,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Ustiga bosib katalog filtridagi yo‘nalishlarni yoqing/o‘chiring',
                  style: TextStyle(fontSize: 11, color: p.muted),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final sp in store.allSpecialties)
                      FilterChip(
                        label: Text(sp),
                        selected: store.activeSpecialties.contains(sp),
                        selectedColor: p.primary,
                        checkmarkColor: Colors.white,
                        backgroundColor: p.cardSoft,
                        labelStyle: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: store.activeSpecialties.contains(sp)
                              ? Colors.white
                              : p.ink,
                        ),
                        onSelected: (_) => store.toggleSpecialty(sp),
                      ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Xona turlari va kunlik tariflar (${store.tariffs.length})',
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: p.ink,
                      ),
                    ),
                    AuroraButton(
                      label: '+ Tarif',
                      icon: 'plus',
                      compact: true,
                      onPressed: () {
                        store.addTariff(
                          title: 'VIP Kottej · Oilaviy (4 kishilik)',
                          included: 'Alohida hovli + 3 mahal parhez + barcha muolajalar',
                          mode: 'Butun xona',
                          priceSom: 950000,
                        );
                        showPartnerSnack(
                          context,
                          p,
                          'Yangi tarif katalogga qo‘shildi!',
                        );
                      },
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                for (final tf in store.tariffs)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Container(
                      padding: const EdgeInsets.all(11),
                      decoration: BoxDecoration(
                        color: p.cardSoft,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          ProIconBox(
                            tf.mode == 'Butun xona'
                                ? 'bed-double'
                                : 'bed-single',
                            color: p.sky,
                            boxSize: 34,
                            iconSize: 16,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  tf.title,
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: p.ink,
                                  ),
                                ),
                                Text(
                                  tf.included,
                                  style: TextStyle(fontSize: 11, color: p.muted),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            formatSom(tf.priceSom),
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              color: p.mint,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ] else if (sub == 2) ...[
          // 06A · Superadmin biriktirgan mijoz yordam chati & Sharhlar
          AuroraCard(
            palette: p,
            backgroundColor: p.sky.withValues(alpha: 0.14),
            borderColor: p.sky.withValues(alpha: 0.4),
            child: Row(
              children: [
                ProIconBox('shield-check', color: p.sky, boxSize: 32),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Superadmin BR-48219 bo‘yicha mijoz murojaatini sanatoriya resepshnga biriktirdi',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: p.ink,
                    ),
                  ),
                ),
                AuroraBadge(label: '#482910', color: p.sky),
              ],
            ),
          ),
          const SizedBox(height: 10),
          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final msg in store.chatMessages)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: msg.isSystem
                        ? Center(
                            child: AuroraBadge(
                              label: msg.text,
                              color: p.mint,
                              icon: 'refresh-cw',
                            ),
                          )
                        : Align(
                            alignment: msg.isStaff
                                ? Alignment.centerRight
                                : Alignment.centerLeft,
                            child: Container(
                              constraints: const BoxConstraints(maxWidth: 290),
                              padding: const EdgeInsets.all(11),
                              decoration: BoxDecoration(
                                gradient: msg.isStaff
                                    ? p.primaryGradient
                                    : null,
                                color: msg.isStaff ? null : p.cardSoft,
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(color: p.border),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    msg.sender,
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      color: msg.isStaff
                                          ? Colors.white.withValues(alpha: 0.85)
                                          : p.sky,
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    msg.text,
                                    style: TextStyle(
                                      fontSize: 12,
                                      height: 1.35,
                                      color: msg.isStaff ? Colors.white : p.ink,
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Align(
                                    alignment: Alignment.bottomRight,
                                    child: Text(
                                      msg.time,
                                      style: TextStyle(
                                        fontSize: 9.5,
                                        color: msg.isStaff
                                            ? Colors.white70
                                            : p.muted,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                  ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _chatCtrl,
                        style: TextStyle(fontSize: 13, color: p.ink),
                        decoration: InputDecoration(
                          hintText: 'Mijozga javob yozing...',
                          hintStyle: TextStyle(fontSize: 12, color: p.muted),
                          filled: true,
                          fillColor: p.cardSoft,
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 11,
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(13),
                            borderSide: BorderSide(color: p.border),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    AuroraButton(
                      label: 'Yuborish',
                      icon: 'send',
                      compact: true,
                      onPressed: () {
                        if (_chatCtrl.text.trim().isEmpty) return;
                        store.sendSupportReply(_chatCtrl.text);
                        _chatCtrl.clear();
                      },
                    ),
                  ],
                ),
              ],
            ),
          ),
        ] else ...[
          // 06B & 06C · Jamoa (RBAC), Kirilgan qurilmalar (AuthEvent), Rol almashtirish va T6/Y6 Rejim
          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Rolni jonli sinab ko‘rish (Direktor / Resepshn / Hisobchi)',
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: p.ink,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    for (final r in PartnerRole.values)
                      Expanded(
                        child: Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: AuroraButton(
                            label: r.badge,
                            compact: true,
                            gradient: store.role == r
                                ? p.primaryGradient
                                : null,
                            color: store.role == r ? null : p.cardSoft,
                            onPressed: () => store.selectRole(r),
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Sanatoriya jamoasi (${store.staffList.length})',
                      style: TextStyle(
                        fontFamily: 'Manrope',
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: p.ink,
                      ),
                    ),
                    AuroraButton(
                      label: '+ Xodim taklif',
                      icon: 'user-plus',
                      compact: true,
                      onPressed: () {
                        store.inviteStaff(
                          name: 'AzizovaMohira',
                          roleLabel: 'RESEPSHN',
                          phone: '+998 90 111 22 33',
                        );
                        showPartnerSnack(
                          context,
                          p,
                          'Yangi xodim taklifi Superadmin tasdig‘iga yuborildi!',
                        );
                      },
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                for (final st in store.staffList)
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
                          ProIconBox('user-round', color: p.sky, boxSize: 32),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  '${st.name} (#${st.publicId})',
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: p.ink,
                                  ),
                                ),
                                Text(
                                  '${st.roleLabel} · ${st.permissionsNote}',
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    color: p.muted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          AuroraBadge(
                            label: st.isOnline ? 'Faol' : 'Tasdiqda',
                            color: st.isOnline ? p.mint : p.warning,
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          AuroraCard(
            palette: p,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Kirilgan qurilmalar (AuthEvent auditi)',
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: p.ink,
                  ),
                ),
                const SizedBox(height: 10),
                for (final dev in store.devices)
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
                            dev.isMobile ? 'smartphone' : 'laptop',
                            color: dev.isCurrent ? p.mint : p.sky,
                            boxSize: 32,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  dev.title,
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: p.ink,
                                  ),
                                ),
                                Text(
                                  dev.subtitle,
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    color: p.muted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          if (dev.isCurrent)
                            AuroraBadge(label: 'Joriy', color: p.mint)
                          else
                            AuroraButton(
                              label: 'Chiqarish',
                              compact: true,
                              color: p.danger,
                              onPressed: () {
                                store.revokeDeviceSession(dev.id);
                                showPartnerSnack(
                                  context,
                                  p,
                                  'Kompyuter sessiyasi masofadan yakunlandi (SESSION_REVOKED).',
                                );
                              },
                            ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Theme & Offline Cache & Logout Card
          AuroraCard(
            palette: p,
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        ProIconBox(
                          p.isDark ? 'moon' : 'sun',
                          color: p.sky,
                          boxSize: 32,
                        ),
                        const SizedBox(width: 10),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              p.isDark
                                  ? 'T6 Tungi Aurora rejimi'
                                  : 'Y6 Kunduzgi yorqin rejim',
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                            Text(
                              '1-klikda T6 Tungi ↔ Y6 Kunduzgi palitra',
                              style: TextStyle(fontSize: 11, color: p.muted),
                            ),
                          ],
                        ),
                      ],
                    ),
                    Switch(
                      value: store.isDark,
                      activeThumbColor: p.sky,
                      onChanged: (_) => store.toggleTheme(),
                    ),
                  ],
                ),
                Divider(color: p.border, height: 18),
                SizedBox(
                  width: double.infinity,
                  child: AuroraButton(
                    label: 'Hisobdan chiqish (Logout)',
                    icon: 'log-out',
                    color: p.danger,
                    onPressed: store.signOut,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

/// 05B · Dedicated Strict-RBAC Shell for HISOBCHI (ACCOUNTANT) Role
class PartnerAccountantShell extends StatelessWidget {
  final PartnerStore store;
  final PartnerPalette palette;

  const PartnerAccountantShell({
    required this.store,
    required this.palette,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final p = palette;
    return Scaffold(
      backgroundColor: p.canvas,
      body: SafeArea(
        child: Column(
          children: [
            PartnerTopHeader(store: store, palette: p),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 22),
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Qat’iy Hisobchi RBAC · RepeatableRead Ledger',
                            style: TextStyle(fontSize: 11.5, color: p.muted),
                          ),
                          Text(
                            'Hisobchi Moliyaviy Paneli',
                            style: TextStyle(
                              fontFamily: 'Manrope',
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: p.ink,
                            ),
                          ),
                        ],
                      ),
                      AuroraButton(
                        label: 'Rol: Direktor',
                        icon: 'arrow-left-right',
                        compact: true,
                        color: p.cardSoft,
                        onPressed: () => store.selectRole(PartnerRole.director),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Period chips: Bugun, 7 kun, 30 kun, Noyabr, Solishtirish
                  Row(
                    children: [
                      for (final item in [
                        (0, 'Bugun'),
                        (1, '7 kun'),
                        (2, '30 kun'),
                        (3, 'Noyabr'),
                      ])
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.only(right: 6),
                            child: InkWell(
                              onTap: () {
                                store.reportPeriodIdx = item.$1;
                                store.setTab(store.activeTab);
                              },
                              borderRadius: BorderRadius.circular(10),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  vertical: 8,
                                ),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  gradient: store.reportPeriodIdx == item.$1
                                      ? p.primaryGradient
                                      : null,
                                  color: store.reportPeriodIdx == item.$1
                                      ? null
                                      : p.card,
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(color: p.border),
                                ),
                                child: Text(
                                  item.$2,
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w800,
                                    color: store.reportPeriodIdx == item.$1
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

                  // 4 Financial KPI Cards
                  Row(
                    children: [
                      Expanded(
                        child: _BentoMiniKpi(
                          palette: p,
                          title: 'Sof onlayn tushum',
                          value: '54,2 mln',
                          badgeText: '▲ +16.2% (Oktabrga)',
                          badgeColor: p.mint,
                          icon: 'trending-up',
                          points: const [38, 41, 44, 49, 52, 54.2],
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _BentoMiniKpi(
                          palette: p,
                          title: 'Joyida tasdiqlangan',
                          value: '14,2 mln',
                          badgeText: '8,4 naqd · 5,8 term',
                          badgeColor: p.sky,
                          icon: 'credit-card',
                          points: const [9, 10.5, 11.2, 12.8, 13.5, 14.2],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: _BentoMiniKpi(
                          palette: p,
                          title: 'Qaytarilgan (Refund)',
                          value: '1,2 mln',
                          badgeText: '▼ -35% · 1 ta bron',
                          badgeColor: p.mint,
                          icon: 'wallet',
                          points: const [2.1, 1.9, 1.6, 1.5, 1.3, 1.2],
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _BentoMiniKpi(
                          palette: p,
                          title: 'Bankka tushgan',
                          value: '49,8 mln',
                          badgeText: '4,4 mln so‘m yo‘lda',
                          badgeColor: p.warning,
                          icon: 'building-2',
                          points: const [32, 36, 40, 44, 47, 49.8],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Comparison Table Card
                  AuroraCard(
                    palette: p,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Noyabr vs Oktabr solishtiruvi',
                              style: TextStyle(
                                fontFamily: 'Manrope',
                                fontSize: 14,
                                fontWeight: FontWeight.w800,
                                color: p.ink,
                              ),
                            ),
                            AuroraBadge(
                              label: 'RepeatableRead',
                              color: p.mint,
                              icon: 'shield-check',
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        for (final r in const [
                          ('Onlayn bron tushumi (GMV)', '55 400 000 so‘m', '+15.1%'),
                          ('Joyida naqd (Tasdiqlangan)', '8 400 000 so‘m', '+10.5%'),
                          ('Joyida terminal (Uzcard/Humo)', '5 800 000 so‘m', '+7.8%'),
                          ('Tasdiqlanmagan joyida qaydlar', '660 000 so‘m', 'Kutilmoqda'),
                          ('Sotilgan xona-tun / Bandlik', '394 tun (86.4%)', '+10.1%'),
                        ])
                          Container(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            decoration: BoxDecoration(
                              border: Border(
                                bottom: BorderSide(color: p.border),
                              ),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    r.$1,
                                    style: TextStyle(
                                      fontSize: 11.5,
                                      color: p.muted,
                                    ),
                                  ),
                                ),
                                Text(
                                  r.$2,
                                  style: TextStyle(
                                    fontFamily: 'Manrope',
                                    fontSize: 12,
                                    fontWeight: FontWeight.w800,
                                    color: p.ink,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  r.$3,
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: r.$3 == 'Kutilmoqda'
                                        ? p.warning
                                        : p.mint,
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),

                  Row(
                    children: [
                      Expanded(
                        child: AuroraButton(
                          label: 'CSV (Excel) yuklash',
                          icon: 'file-spreadsheet',
                          onPressed: () {
                            final csv = store.generateCsvReport();
                            Clipboard.setData(ClipboardData(text: csv));
                            store.triggerNativeNotification(
                              'Hisobot eksport qilindi (CSV)',
                              'UTF-8 BOM Excel hisobot tayyor (report.exported auditi muhrlandi).',
                            );
                            showPartnerSnack(
                              context,
                              p,
                              'CSV (Excel) hisobot tayyorlandi va nusxalandi (report.exported)!',
                              icon: 'download',
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 10),
                      AuroraButton(
                        label: 'PDF / Chop',
                        icon: 'printer',
                        color: p.cardSoft,
                        onPressed: () {
                          showPartnerSnack(
                            context,
                            p,
                            'Hisobchi PDF hisoboti chop etish oynasiga yuborildi!',
                            icon: 'printer',
                          );
                        },
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: PartnerBottomNavBar(
        palette: p,
        currentIndex: store.activeTab,
        onSelect: (i) {
          if (i == 4) {
            store.signOut();
          } else {
            store.setTab(i);
          }
        },
        items: const [
          ('bar-chart-3', 'Hisobotlar'),
          ('arrow-left-right', 'Solishtirish'),
          ('download', 'Eksport'),
          ('file-text', 'Shartlar'),
          ('log-out', 'Chiqish'),
        ],
      ),
    );
  }
}
