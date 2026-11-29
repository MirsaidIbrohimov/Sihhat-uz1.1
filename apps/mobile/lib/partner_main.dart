import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'data/api.dart';
import 'partner/partner_screens.dart';
import 'partner/partner_state.dart';
import 'partner/partner_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final api = Api(
    baseUrl: const String.fromEnvironment(
      'API_BASE_URL',
      defaultValue: 'https://sihhat.uz/api',
    ),
  );
  final store = PartnerStore(api: api);
  runApp(SihhatPartnerApp(store: store));
}

class SihhatPartnerApp extends StatelessWidget {
  final PartnerStore store;

  const SihhatPartnerApp({required this.store, super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Sihhat Hamkor',
      debugShowCheckedModeBanner: false,
      theme: buildPartnerT6Theme(PartnerPalette.t6Dark),
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      supportedLocales: const [Locale('uz'), Locale('ru'), Locale('en')],
      home: PartnerRootShell(store: store),
    );
  }
}
