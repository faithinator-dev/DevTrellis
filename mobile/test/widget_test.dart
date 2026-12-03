// ignore_for_file: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:devtrellis/main.dart';

void main() {
  testWidgets('brand renders DevTrellis identity', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: Brand())));
    expect(find.text('DevTrellis'), findsOneWidget);
  });

  testWidgets('status pill presents diagnostic status', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: Status('issues_found'))));
    expect(find.text('issues found'), findsOneWidget);
  });
}
