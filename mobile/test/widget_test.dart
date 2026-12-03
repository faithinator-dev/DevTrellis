// ignore_for_file: deprecated_member_use
// This is a basic Flutter widget test.
//
// To perform an interaction with a widget in your test, use the WidgetTester
// utility in the flutter_test package. For example, you can send tap and scroll
// gestures. You can also use WidgetTester to find child widgets in the widget
// tree, read text, and verify that the values of widget properties are correct.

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
