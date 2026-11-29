import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:sihhat_mobile/data/api.dart';
import 'package:sihhat_mobile/partner/partner_state.dart';
import 'package:sihhat_mobile/partner_main.dart';

class _MemStore implements TokenStore {
  final Map<String, String> _m = {};
  @override
  Future<String?> read(String key) async => _m[key];
  @override
  Future<void> write(String key, String? value) async {
    if (value == null) {
      _m.remove(key);
    } else {
      _m[key] = value;
    }
  }
}

void main() {
  testWidgets(
    'Sihhat Hamkor T6 UI renders login, director dashboard, shaxmatka, CRM and accountant mode',
    (tester) async {
      final mockClient = MockClient(
        (_) async => http.Response('{"code":"OFFLINE"}', 400),
      );
      final api = Api(
        baseUrl: 'https://sihhat.uz/api',
        store: _MemStore(),
        client: mockClient,
      );
      final store = PartnerStore(api: api);

      await tester.pumpWidget(SihhatPartnerApp(store: store));
      await tester.pumpAndSettle();

      // 01A: Login screen
      expect(find.text('Sihhat.uz Hamkor'), findsOneWidget);
      expect(find.text('Direktor'), findsOneWidget);
      expect(find.text('Resepshn'), findsOneWidget);
      expect(find.text('Hisobchi'), findsOneWidget);

      // Sign in as Direktor
      final loginBtn = find.textContaining('Kirish · DIREKTOR');
      await tester.ensureVisible(loginBtn);
      await tester.tap(loginBtn);
      await tester.pumpAndSettle();

      // 01B: Director Dashboard
      expect(find.text('TASDIQLANGAN TUSHUM (NOYABR)'), findsOneWidget);
      expect(find.text('0% komissiya'), findsOneWidget);
      expect(find.text('BR-48219'), findsWidgets);

      // Switch to Shaxmatka tab (03A / 03B)
      store.setTab(2);
      await tester.pumpAndSettle();
      expect(find.text('Bandlik Kalendari (Shaxmatka)'), findsOneWidget);
      await tester.drag(find.byType(ListView).first, const Offset(0, -500));
      await tester.pumpAndSettle();
      expect(find.textContaining('Xona Pasporti'), findsOneWidget);

      // Switch to Bronlar CRM tab (04A)
      store.setTab(3);
      await tester.pumpAndSettle();
      expect(find.text('Bronlar va Mijozlar CRM'), findsOneWidget);

      // Switch to Accountant role (05B)
      store.selectRole(PartnerRole.accountant);
      await tester.pumpAndSettle();
      expect(find.text('Hisobchi Moliyaviy Paneli'), findsOneWidget);
      await tester.drag(find.byType(ListView).first, const Offset(0, -400));
      await tester.pumpAndSettle();
      expect(find.text('CSV (Excel) yuklash'), findsOneWidget);
    },
  );
}
