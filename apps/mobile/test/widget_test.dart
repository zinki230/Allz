import 'package:flutter_test/flutter_test.dart';
import 'package:allz_mobile/main.dart';
void main(){testWidgets('application starts',(tester)async{await tester.pumpWidget(const AllzApp());expect(find.text('Allz mobile foundation'),findsOneWidget);});}
