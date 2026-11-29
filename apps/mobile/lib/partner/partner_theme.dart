import 'package:flutter/material.dart';

import '../icon_nodes.dart';

/// T6 (Tungi Aurora Multi-Color: Midnight Indigo + Indigo/Sky/Mint)
/// and Y6 (Kunduzgi Aurora: Soft Alabaster + Indigo/Sky/Mint) palette tokens.
@immutable
class PartnerPalette {
  final bool isDark;
  final Color canvas;
  final Color navBg;
  final Color card;
  final Color cardSoft;
  final Color border;
  final Color borderStrong;
  final Color ink;
  final Color muted;
  final Color primary;
  final Color sky;
  final Color mint;
  final Color warning;
  final Color danger;

  const PartnerPalette({
    required this.isDark,
    required this.canvas,
    required this.navBg,
    required this.card,
    required this.cardSoft,
    required this.border,
    required this.borderStrong,
    required this.ink,
    required this.muted,
    required this.primary,
    required this.sky,
    required this.mint,
    required this.warning,
    required this.danger,
  });

  /// T6 Tungi Aurora (100% white-free Midnight Indigo)
  static const t6Dark = PartnerPalette(
    isDark: true,
    canvas: Color(0xFF0A0F1F),
    navBg: Color(0xFF0E152A),
    card: Color(0xFF141D38),
    cardSoft: Color(0xFF1C284A),
    border: Color(0x3D818CF8),
    borderStrong: Color(0x7038BDF8),
    ink: Color(0xFFF8FAFC),
    muted: Color(0xFF8FA2C9),
    primary: Color(0xFF6366F1),
    sky: Color(0xFF38BDF8),
    mint: Color(0xFF34D399),
    warning: Color(0xFFFBBF24),
    danger: Color(0xFFF87171),
  );

  /// Y6 Kunduzgi Aurora (Bright reception daylight mode)
  static const y6Light = PartnerPalette(
    isDark: false,
    canvas: Color(0xFFF5F7FD),
    navBg: Color(0xFFFFFFFF),
    card: Color(0xFFFFFFFF),
    cardSoft: Color(0xFFEEF2FB),
    border: Color(0x284F46E5),
    borderStrong: Color(0x660284C7),
    ink: Color(0xFF0F172A),
    muted: Color(0xFF475569),
    primary: Color(0xFF4F46E5),
    sky: Color(0xFF0284C7),
    mint: Color(0xFF059669),
    warning: Color(0xFFD97706),
    danger: Color(0xFFDC2626),
  );

  LinearGradient get primaryGradient => const LinearGradient(
    colors: [Color(0xFF6366F1), Color(0xFF0EA5E9)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  LinearGradient get heroKpiGradient => const LinearGradient(
    colors: [Color(0xFF4F46E5), Color(0xFF0284C7), Color(0xFF059669)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  LinearGradient get mintGradient => const LinearGradient(
    colors: [Color(0xFF059669), Color(0xFF10B981)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}

ThemeData buildPartnerT6Theme(PartnerPalette p) {
  final base = p.isDark ? ThemeData.dark() : ThemeData.light();
  final textTheme = base.textTheme.apply(
    fontFamily: 'DMSans',
    bodyColor: p.ink,
    displayColor: p.ink,
  );
  return base.copyWith(
    scaffoldBackgroundColor: p.canvas,
    colorScheme: ColorScheme.fromSeed(
      seedColor: p.primary,
      brightness: p.isDark ? Brightness.dark : Brightness.light,
      primary: p.primary,
      secondary: p.sky,
      surface: p.card,
      onSurface: p.ink,
    ),
    textTheme: textTheme.copyWith(
      titleLarge: textTheme.titleLarge?.copyWith(
        fontFamily: 'Manrope',
        fontWeight: FontWeight.w800,
        color: p.ink,
      ),
      titleMedium: textTheme.titleMedium?.copyWith(
        fontFamily: 'Manrope',
        fontWeight: FontWeight.w800,
        color: p.ink,
      ),
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: p.canvas,
      foregroundColor: p.ink,
      elevation: 0,
      surfaceTintColor: Colors.transparent,
    ),
    dividerColor: p.border,
  );
}

/// Additional Lucide Pro vector icon geometries for the Partner APK.
const Map<String, List<(String, Map<String, String>)>> _partnerExtraIcons = {
  'layout-dashboard': [
    ('rect', {'width': '7', 'height': '9', 'x': '3', 'y': '3', 'rx': '1'}),
    ('rect', {'width': '7', 'height': '5', 'x': '14', 'y': '3', 'rx': '1'}),
    ('rect', {'width': '7', 'height': '9', 'x': '14', 'y': '12', 'rx': '1'}),
    ('rect', {'width': '7', 'height': '5', 'x': '3', 'y': '16', 'rx': '1'}),
  ],
  'scan-line': [
    ('path', {'d': 'M3 7V5a2 2 0 0 1 2-2h2'}),
    ('path', {'d': 'M17 3h2a2 2 0 0 1 2 2v2'}),
    ('path', {'d': 'M21 17v2a2 2 0 0 1-2 2h-2'}),
    ('path', {'d': 'M7 21H5a2 2 0 0 1-2-2v-2'}),
    ('line', {'x1': '7', 'x2': '17', 'y1': '12', 'y2': '12'}),
  ],
  'printer': [
    ('path', {'d': 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2'}),
    ('path', {'d': 'M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6'}),
    ('rect', {'x': '6', 'y': '14', 'width': '12', 'height': '8', 'rx': '1'}),
  ],
  'bed-single': [
    ('path', {'d': 'M3 20v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8'}),
    ('path', {'d': 'M5 10V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4'}),
    ('path', {'d': 'M3 18h18'}),
  ],
  'clipboard-list': [
    ('rect', {'width': '8', 'height': '4', 'x': '8', 'y': '2', 'rx': '1'}),
    ('path', {'d': 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'}),
    ('path', {'d': 'M12 11h4'}),
    ('path', {'d': 'M12 16h4'}),
    ('path', {'d': 'M8 11h.01'}),
    ('path', {'d': 'M8 16h.01'}),
  ],
  'wallet': [
    ('path', {'d': 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1'}),
    ('path', {'d': 'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4'}),
  ],
  'trending-up': [
    ('polyline', {'points': '22 7 13.5 15.5 8.5 10.5 2 17'}),
    ('polyline', {'points': '16 7 22 7 22 13'}),
  ],
  'bar-chart-3': [
    ('path', {'d': 'M3 3v18h18'}),
    ('path', {'d': 'M18 17V9'}),
    ('path', {'d': 'M13 17V5'}),
    ('path', {'d': 'M8 17v-3'}),
  ],
  'file-spreadsheet': [
    ('path', {'d': 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z'}),
    ('path', {'d': 'M14 2v4a2 2 0 0 0 2 2h4'}),
    ('path', {'d': 'M8 13h2'}),
    ('path', {'d': 'M14 13h2'}),
    ('path', {'d': 'M8 17h2'}),
    ('path', {'d': 'M14 17h2'}),
  ],
  'download': [
    ('path', {'d': 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'}),
    ('polyline', {'points': '7 10 12 15 17 10'}),
    ('line', {'x1': '12', 'x2': '12', 'y1': '15', 'y2': '3'}),
  ],
  'share-2': [
    ('circle', {'cx': '18', 'cy': '5', 'r': '3'}),
    ('circle', {'cx': '6', 'cy': '12', 'r': '3'}),
    ('circle', {'cx': '18', 'cy': '19', 'r': '3'}),
    ('line', {'x1': '8.59', 'x2': '15.42', 'y1': '13.51', 'y2': '17.49'}),
    ('line', {'x1': '15.41', 'x2': '8.59', 'y1': '6.51', 'y2': '10.49'}),
  ],
  'camera': [
    ('path', {'d': 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z'}),
    ('circle', {'cx': '12', 'cy': '13', 'r': '3'}),
  ],
  'image': [
    ('rect', {'width': '18', 'height': '18', 'x': '3', 'y': '3', 'rx': '2'}),
    ('circle', {'cx': '9', 'cy': '9', 'r': '2'}),
    ('path', {'d': 'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'}),
  ],
  'fingerprint': [
    ('path', {'d': 'M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4'}),
    ('path', {'d': 'M14 13.12c0 2.38 0 6.38-1 8.88'}),
    ('path', {'d': 'M2 12a10 10 0 0 1 18-6'}),
    ('path', {'d': 'M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2'}),
    ('path', {'d': 'M9 6.8a6 6 0 0 1 9 5.2v2'}),
  ],
  'id-card': [
    ('rect', {'width': '20', 'height': '14', 'x': '2', 'y': '5', 'rx': '2'}),
    ('circle', {'cx': '8', 'cy': '12', 'r': '2'}),
    ('path', {'d': 'M14 10h4'}),
    ('path', {'d': 'M14 14h4'}),
  ],
  'smartphone': [
    ('rect', {'width': '14', 'height': '20', 'x': '5', 'y': '2', 'rx': '2'}),
    ('path', {'d': 'M12 18h.01'}),
  ],
  'laptop': [
    ('rect', {'width': '18', 'height': '12', 'x': '3', 'y': '4', 'rx': '2'}),
    ('line', {'x1': '2', 'x2': '22', 'y1': '20', 'y2': '20'}),
  ],
  'user-plus': [
    ('path', {'d': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}),
    ('circle', {'cx': '9', 'cy': '7', 'r': '4'}),
    ('line', {'x1': '19', 'x2': '19', 'y1': '8', 'y2': '14'}),
    ('line', {'x1': '22', 'x2': '16', 'y1': '11', 'y2': '11'}),
  ],
  'user-check': [
    ('path', {'d': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}),
    ('circle', {'cx': '9', 'cy': '7', 'r': '4'}),
    ('polyline', {'points': '16 11 18 13 22 9'}),
  ],
  'arrow-left-right': [
    ('path', {'d': 'M8 3 4 7l4 4'}),
    ('path', {'d': 'M4 7h16'}),
    ('path', {'d': 'm16 21 4-4-4-4'}),
    ('path', {'d': 'M20 17H4'}),
  ],
  'wrench': [
    ('path', {'d': 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'}),
  ],
  'eye': [
    ('path', {'d': 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'}),
    ('circle', {'cx': '12', 'cy': '12', 'r': '3'}),
  ],
  'eye-off': [
    ('path', {'d': 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49'}),
    ('path', {'d': 'M14.084 14.158a3 3 0 0 1-4.242-4.242'}),
    ('path', {'d': 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143'}),
    ('path', {'d': 'm2 2 20 20'}),
  ],
  'settings': [
    ('circle', {'cx': '12', 'cy': '12', 'r': '3'}),
    ('path', {'d': 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'}),
  ],
  'flashlight': [
    ('path', {'d': 'M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z'}),
    ('line', {'x1': '6', 'x2': '18', 'y1': '6', 'y2': '6'}),
    ('line', {'x1': '12', 'x2': '12', 'y1': '12', 'y2': '12.01'}),
  ],
};

/// Pro Vector Icon widget rendering Lucide SVG geometry via CustomPaint.
class ProIcon extends StatelessWidget {
  final String name;
  final double size;
  final Color? color;
  final double strokeWidth;

  const ProIcon(
    this.name, {
    this.size = 20,
    this.color,
    this.strokeWidth = 1.95,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final effective = color ?? IconTheme.of(context).color ?? Colors.white;
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _ProIconPainter(name, effective, strokeWidth),
      ),
    );
  }
}

/// Pro Icon inside a T6 glass / gradient container badge.
class ProIconBox extends StatelessWidget {
  final String name;
  final Color color;
  final double boxSize;
  final double iconSize;
  final Gradient? gradient;

  const ProIconBox(
    this.name, {
    required this.color,
    this.boxSize = 36,
    this.iconSize = 18,
    this.gradient,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: boxSize,
      height: boxSize,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        gradient: gradient,
        color: gradient == null ? color.withValues(alpha: 0.16) : null,
        borderRadius: BorderRadius.circular(boxSize * 0.32),
        border: Border.all(
          color: gradient == null
              ? color.withValues(alpha: 0.34)
              : Colors.white.withValues(alpha: 0.22),
        ),
      ),
      child: ProIcon(
        name,
        size: iconSize,
        color: gradient != null ? Colors.white : color,
      ),
    );
  }
}

class _ProIconPainter extends CustomPainter {
  final String name;
  final Color color;
  final double strokeWidth;
  static final Map<String, List<Path>> _cache = {};

  _ProIconPainter(this.name, this.color, this.strokeWidth);

  @override
  void paint(Canvas canvas, Size size) {
    final nodes =
        _partnerExtraIcons[name] ??
        sihhatIconNodes[name] ??
        sihhatIconNodes['info']!;
    final paths = _cache.putIfAbsent(
      name,
      () => [for (final n in nodes) _buildShape(n.$1, n.$2)],
    );
    canvas.save();
    canvas.scale(size.width / 24, size.height / 24);
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    for (final path in paths) {
      canvas.drawPath(path, paint);
    }
    canvas.restore();
  }

  static Path _buildShape(String tag, Map<String, String> a) {
    double val(String k, [double fb = 0]) =>
        double.tryParse(a[k] ?? '') ?? fb;
    switch (tag) {
      case 'path':
        return _parseSvgPath(a['d']!);
      case 'circle':
        return Path()
          ..addOval(
            Rect.fromCircle(
              center: Offset(val('cx'), val('cy')),
              radius: val('r'),
            ),
          );
      case 'rect':
        return Path()
          ..addRRect(
            RRect.fromRectAndRadius(
              Rect.fromLTWH(val('x'), val('y'), val('width'), val('height')),
              Radius.circular(val('rx')),
            ),
          );
      case 'line':
        return Path()
          ..moveTo(val('x1'), val('y1'))
          ..lineTo(val('x2'), val('y2'));
      case 'polyline':
      case 'polygon':
        final pts = a['points']!
            .split(RegExp(r'[\s,]+'))
            .where((v) => v.isNotEmpty)
            .map(double.parse)
            .toList();
        final p = Path()..moveTo(pts[0], pts[1]);
        for (var i = 2; i < pts.length; i += 2) {
          p.lineTo(pts[i], pts[i + 1]);
        }
        if (tag == 'polygon') p.close();
        return p;
      default:
        return Path();
    }
  }

  static Path _parseSvgPath(String d) {
    final tokens = RegExp(
      r'[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?',
    ).allMatches(d).map((m) => m[0]!).toList();
    final path = Path();
    var i = 0;
    String cmd = '';
    var pos = Offset.zero, start = Offset.zero;
    Offset? ctrl;
    double take() => double.parse(tokens[i++]);
    while (i < tokens.length) {
      if (RegExp(r'^[a-zA-Z]$').hasMatch(tokens[i])) cmd = tokens[i++];
      final rel = cmd == cmd.toLowerCase();
      Offset pt() {
        final p = Offset(take(), take());
        return rel ? pos + p : p;
      }

      switch (cmd.toUpperCase()) {
        case 'M':
          pos = pt();
          start = pos;
          path.moveTo(pos.dx, pos.dy);
          cmd = rel ? 'l' : 'L';
          ctrl = null;
        case 'L':
          pos = pt();
          path.lineTo(pos.dx, pos.dy);
          ctrl = null;
        case 'H':
          pos = Offset((rel ? pos.dx : 0) + take(), pos.dy);
          path.lineTo(pos.dx, pos.dy);
          ctrl = null;
        case 'V':
          pos = Offset(pos.dx, (rel ? pos.dy : 0) + take());
          path.lineTo(pos.dx, pos.dy);
          ctrl = null;
        case 'C':
          final c1 = pt(), c2 = pt(), end = pt();
          path.cubicTo(c1.dx, c1.dy, c2.dx, c2.dy, end.dx, end.dy);
          pos = end;
          ctrl = c2;
        case 'S':
          final c1 = ctrl == null ? pos : pos * 2 - ctrl;
          final c2 = pt(), end = pt();
          path.cubicTo(c1.dx, c1.dy, c2.dx, c2.dy, end.dx, end.dy);
          pos = end;
          ctrl = c2;
        case 'Q':
          final c = pt(), end = pt();
          path.quadraticBezierTo(c.dx, c.dy, end.dx, end.dy);
          pos = end;
          ctrl = c;
        case 'A':
          final rx = take(),
              ry = take(),
              rot = take(),
              large = take(),
              sweep = take(),
              end = pt();
          path.arcToPoint(
            end,
            radius: Radius.elliptical(rx, ry),
            rotation: rot,
            largeArc: large == 1,
            clockwise: sweep == 1,
          );
          pos = end;
          ctrl = null;
        case 'Z':
          path.close();
          pos = start;
          ctrl = null;
          cmd = '';
        default:
          break;
      }
    }
    return path;
  }

  @override
  bool shouldRepaint(_ProIconPainter old) =>
      old.name != name ||
      old.color != color ||
      old.strokeWidth != strokeWidth;
}

/// Vector Sparkline chart widget for Bento KPI cards.
class SparklineChart extends StatelessWidget {
  final List<double> points;
  final Color color;
  final double height;

  const SparklineChart({
    required this.points,
    required this.color,
    this.height = 28,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: height,
      width: double.infinity,
      child: CustomPaint(painter: _SparklinePainter(points, color)),
    );
  }
}

class _SparklinePainter extends CustomPainter {
  final List<double> points;
  final Color color;

  _SparklinePainter(this.points, this.color);

  @override
  void paint(Canvas canvas, Size size) {
    if (points.length < 2) return;
    double minV = points.first, maxV = points.first;
    for (final v in points) {
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    final range = (maxV - minV).clamp(1e-3, double.infinity);
    final line = Path();
    final fill = Path();
    for (var i = 0; i < points.length; i++) {
      final x = (i / (points.length - 1)) * size.width;
      final y = size.height - ((points[i] - minV) / range) * (size.height - 6) - 3;
      if (i == 0) {
        line.moveTo(x, y);
        fill.moveTo(x, size.height);
        fill.lineTo(x, y);
      } else {
        line.lineTo(x, y);
        fill.lineTo(x, y);
      }
    }
    fill.lineTo(size.width, size.height);
    fill.close();

    canvas.drawPath(
      fill,
      Paint()
        ..shader = LinearGradient(
          colors: [color.withValues(alpha: 0.28), color.withValues(alpha: 0.0)],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ).createShader(Offset.zero & size),
    );
    canvas.drawPath(
      line,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_SparklinePainter old) =>
      old.color != color || old.points != points;
}

/// Reusable T6 Glass Card container.
class AuroraCard extends StatelessWidget {
  final PartnerPalette palette;
  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? backgroundColor;
  final Color? borderColor;
  final Gradient? gradient;
  final VoidCallback? onTap;

  const AuroraCard({
    required this.palette,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.backgroundColor,
    this.borderColor,
    this.gradient,
    this.onTap,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final box = Container(
      padding: padding,
      decoration: BoxDecoration(
        gradient: gradient,
        color: gradient == null ? (backgroundColor ?? palette.card) : null,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: borderColor ?? palette.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: palette.isDark ? 0.26 : 0.05),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: child,
    );
    if (onTap == null) return box;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: box,
      ),
    );
  }
}

/// Status / Role Pill badge with optional ProIcon.
class AuroraBadge extends StatelessWidget {
  final String label;
  final Color color;
  final String? icon;
  final bool filled;

  const AuroraBadge({
    required this.label,
    required this.color,
    this.icon,
    this.filled = false,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: filled ? color : color.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          color: filled ? Colors.transparent : color.withValues(alpha: 0.38),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            ProIcon(
              icon!,
              size: 12,
              color: filled ? Colors.white : color,
              strokeWidth: 2.2,
            ),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              fontFamily: 'Manrope',
              fontSize: 10.5,
              fontWeight: FontWeight.w800,
              color: filled ? Colors.white : color,
            ),
          ),
        ],
      ),
    );
  }
}

/// Primary gradient action button with ProIcon.
class AuroraButton extends StatelessWidget {
  final String label;
  final String? icon;
  final VoidCallback? onPressed;
  final Gradient? gradient;
  final Color? color;
  final bool compact;

  const AuroraButton({
    required this.label,
    this.icon,
    this.onPressed,
    this.gradient,
    this.color,
    this.compact = false,
    super.key,
  });

  @override
  Widget build(BuildContext context) {
    final g =
        gradient ??
        (color == null
            ? const LinearGradient(
                colors: [Color(0xFF6366F1), Color(0xFF0EA5E9)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              )
            : null);
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onPressed,
        borderRadius: BorderRadius.circular(compact ? 11 : 14),
        child: Ink(
          padding: EdgeInsets.symmetric(
            horizontal: compact ? 11 : 16,
            vertical: compact ? 8 : 13,
          ),
          decoration: BoxDecoration(
            gradient: g,
            color: g == null ? color : null,
            borderRadius: BorderRadius.circular(compact ? 11 : 14),
            boxShadow: [
              BoxShadow(
                color: (color ?? const Color(0xFF0EA5E9)).withValues(
                  alpha: 0.24,
                ),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[
                ProIcon(
                  icon!,
                  size: compact ? 14 : 17,
                  color: Colors.white,
                  strokeWidth: 2.1,
                ),
                SizedBox(width: compact ? 5 : 8),
              ],
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontFamily: 'Manrope',
                    fontSize: compact ? 11.5 : 13.5,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
