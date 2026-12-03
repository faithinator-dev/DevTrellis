// ignore_for_file: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'core/api/api_client.dart';
import 'core/auth/auth_provider.dart';
import 'core/models/models.dart';

void main() {
  final api = ApiClient();
  runApp(MultiProvider(providers: [
    ChangeNotifierProvider(create: (_) => AuthProvider(api)),
    Provider<ApiClient>.value(value: api),
  ], child: const DevTrellisApp()));
}

class DevTrellisApp extends StatelessWidget {
  const DevTrellisApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'DevTrellis', debugShowCheckedModeBanner: false,
    theme: ThemeData(
      brightness: Brightness.dark,
      colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF9B8AFB), brightness: Brightness.dark),
      scaffoldBackgroundColor: const Color(0xFF0D0D12), useMaterial3: true,
      cardTheme: const CardThemeData(color: Color(0xFF191923), elevation: 0),
      inputDecorationTheme: InputDecorationTheme(filled: true, fillColor: const Color(0xFF12121A), border: OutlineInputBorder(borderRadius: BorderRadius.circular(12))),
    ),
    home: const AuthGate(),
  );
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key});
  @override
  Widget build(BuildContext context) => Consumer<AuthProvider>(builder: (context, auth, _) {
    if (auth.isLoading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    return auth.isAuthenticated ? const HomeShell() : const LoginScreen();
  });
}

class LoginScreen extends StatefulWidget { const LoginScreen({super.key}); @override State<LoginScreen> createState()=>_LoginScreenState(); }
class _LoginScreenState extends State<LoginScreen> {
  final email=TextEditingController(), password=TextEditingController();
  bool busy=false, registering=false; String? error;
  @override void dispose(){email.dispose();password.dispose();super.dispose();}
  Future<void> submit() async {
    setState((){busy=true;error=null;});
    try {
      final auth=context.read<AuthProvider>();
      if(registering){
        final message=await auth.register(email.text,password.text);
        if(mounted){ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(message)));setState(()=>registering=false);}
      } else { await auth.login(email.text,password.text); }
    } catch(e){if(mounted)setState(()=>error=e.toString());}
    finally{if(mounted)setState(()=>busy=false);}
  }
  @override Widget build(BuildContext context)=>Scaffold(body:Center(child:SingleChildScrollView(padding:const EdgeInsets.all(24),child:ConstrainedBox(constraints:const BoxConstraints(maxWidth:440),child:Card(child:Padding(padding:const EdgeInsets.all(24),child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,mainAxisSize:MainAxisSize.min,children:[
    const Brand(),const SizedBox(height:28),Text(registering?'Create your workspace.':'Welcome back.',style:Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight:FontWeight.w800)),
    const SizedBox(height:8),Text(registering?'Learn by building.':'Sign in to keep growing.',style:const TextStyle(color:Colors.white70)),const SizedBox(height:24),
    TextField(controller:email,keyboardType:TextInputType.emailAddress,decoration:const InputDecoration(labelText:'Email')),
    const SizedBox(height:12),TextField(controller:password,obscureText:true,decoration:InputDecoration(labelText:registering?'Password (8+ characters)':'Password')),
    if(error!=null)Padding(padding:const EdgeInsets.only(top:12),child:Text(error!,style:const TextStyle(color:Color(0xFFFF777F)))),
    const SizedBox(height:20),FilledButton(onPressed:busy?null:submit,child:Padding(padding:const EdgeInsets.all(12),child:Text(busy?'Please wait…':registering?'Create account':'Sign in'))),
    TextButton(onPressed:busy?null:()=>setState(()=>registering=!registering),child:Text(registering?'Already registered? Sign in':'New here? Create an account')),
  ])))))));
}

class Brand extends StatelessWidget { const Brand({super.key}); @override Widget build(BuildContext context)=>const Row(children:[CircleAvatar(backgroundColor:Color(0xFF9B8AFB),child:Text('D',style:TextStyle(color:Color(0xFF111018),fontWeight:FontWeight.w900))),SizedBox(width:10),Text('DevTrellis',style:TextStyle(fontSize:20,fontWeight:FontWeight.w800))]); }

class HomeShell extends StatefulWidget { const HomeShell({super.key}); @override State<HomeShell> createState()=>_HomeShellState(); }
class _HomeShellState extends State<HomeShell>{
  int index=0;
  final pages=const [DashboardScreen(),LearningScreen(),DebugScreen(),ProgressScreen()];
  @override Widget build(BuildContext context)=>Scaffold(
    appBar:AppBar(title:const Brand(),actions:[
      PopupMenuButton<String>(onSelected:(v){final Widget page=v=='analytics'?const AnalyticsScreen():v=='review'?const ReviewScreen():const HistoryScreen();Navigator.push(context,MaterialPageRoute(builder:(_)=>page));},itemBuilder:(_)=>const[
        PopupMenuItem(value:'analytics',child:Text('Analytics')),PopupMenuItem(value:'review',child:Text('Code review')),PopupMenuItem(value:'history',child:Text('Diagnostic history'))]),
      IconButton(onPressed:()=>context.read<AuthProvider>().logout(),icon:const Icon(Icons.logout),tooltip:'Sign out'),
    ]),
    body:IndexedStack(index:index,children:pages),
    bottomNavigationBar:NavigationBar(selectedIndex:index,onDestinationSelected:(v)=>setState(()=>index=v),destinations:const[
      NavigationDestination(icon:Icon(Icons.dashboard_outlined),label:'Overview'),
      NavigationDestination(icon:Icon(Icons.route_outlined),label:'Learn'),
      NavigationDestination(icon:Icon(Icons.bug_report_outlined),label:'Debug'),
      NavigationDestination(icon:Icon(Icons.track_changes_outlined),label:'Progress'),
    ]),
  );
}

class DashboardScreen extends StatefulWidget{const DashboardScreen({super.key});@override State<DashboardScreen> createState()=>_DashboardScreenState();}
class _DashboardScreenState extends State<DashboardScreen>{
  late Future<AnalyticsOverview> future;
  @override void initState(){super.initState();future=load();}
  Future<AnalyticsOverview> load()async=>AnalyticsOverview.fromJson(await context.read<ApiClient>().getMap('/api/v1/analytics/overview'));
  @override Widget build(BuildContext context)=>FutureBuilder<AnalyticsOverview>(future:future,builder:(context,s){
    if(s.hasError)return ErrorPanel(s.error.toString(),retry:()=>setState(()=>future=load()));
    if(!s.hasData)return const Loading();
    final d=s.data!;
    return ListView(padding:const EdgeInsets.all(16),children:[
      const Eyebrow('YOUR DEVELOPER WORKSPACE'),Text('Grow with every attempt.',style:Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight:FontWeight.w800)),
      const SizedBox(height:16),Row(children:[Expanded(child:Metric('Completed',d.completed.toString())),const SizedBox(width:8),Expanded(child:Metric('Submissions',d.submissions.toString())),const SizedBox(width:8),Expanded(child:Metric('Streak',d.streak.toString()+'d'))]),
      const Section('Estimated skill progress'),
      if(d.skillProgress.isEmpty)const Empty('Complete a challenge or run a diagnostic to build estimates.'),
      ...d.skillProgress.map((v){final score=((v['estimatedProgress'] as num?)?.toDouble()??0).clamp(0.0,1.0);return Card(child:Padding(padding:const EdgeInsets.all(14),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Row(mainAxisAlignment:MainAxisAlignment.spaceBetween,children:[Text(v['skillName']?.toString()??'General'),Text((score*100).round().toString()+'% estimated',style:const TextStyle(color:Color(0xFF52D9E8)))]),
        const SizedBox(height:8),LinearProgressIndicator(value:score,minHeight:7),const SizedBox(height:6),Text(v['label']?.toString()??'Estimated progress — not a measurement of ability.',style:const TextStyle(color:Colors.white60,fontSize:11)),
      ])));}),
      const Section('Recommended next step'),Card(child:Padding(padding:const EdgeInsets.all(14),child:Text(d.recommendation))),
    ]);
  });
}

class LearningScreen extends StatefulWidget{const LearningScreen({super.key});@override State<LearningScreen> createState()=>_LearningScreenState();}
class _LearningScreenState extends State<LearningScreen>{
  late Future<ApiPage> future;
  @override void initState(){super.initState();future=load();}
  Future<ApiPage> load()=>context.read<ApiClient>().getPage('/api/v1/learning-paths?page=1&limit=30');
  @override Widget build(BuildContext context)=>FutureBuilder<ApiPage>(future:future,builder:(context,s){
    if(s.hasError)return ErrorPanel(s.error.toString(),retry:()=>setState(()=>future=load()));
    if(!s.hasData)return const Loading();
    if(s.data!.items.isEmpty)return const Empty('No learning paths available yet.');
    return ListView(padding:const EdgeInsets.all(16),children:[
      const Section('Choose a learning path'),
      ...s.data!.items.map((row){final p=LearningPath.fromJson(row);return Card(child:Padding(padding:const EdgeInsets.all(14),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Wrap(spacing:6,children:[Chip(label:Text(p.technology)),Chip(label:Text(p.difficulty))]),
        Text(p.title,style:Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight:FontWeight.w800)),
        const SizedBox(height:6),Text(p.description,style:const TextStyle(color:Colors.white70)),
        Row(children:[Text(p.challengeCount.toString()+' challenges',style:const TextStyle(color:Colors.white60)),const Spacer(),
          TextButton(onPressed:()=>Navigator.push(context,MaterialPageRoute(builder:(_)=>PathDetailScreen(id:p.id))),child:const Text('Explore')),
          FilledButton.tonal(
            onPressed: () async {
              final api = context.read<ApiClient>();
              final messenger = ScaffoldMessenger.of(context);
              try {
                if (p.enrolled) {
                  await api.delete('/api/v1/learning-paths/${p.id}/enrol');
                } else {
                  await api.postMap('/api/v1/learning-paths/${p.id}/enrol', {});
                }
                if (!mounted) return;
                setState(() => future = load());
              } catch (e) {
                if (!mounted) return;
                messenger.showSnackBar(SnackBar(content: Text(e.toString())));
              }
            },
            child: Text(p.enrolled ? 'Withdraw' : 'Enrol'),
          ),
        ]),
      ])));}),
    ]);
  });
}

class PathDetailScreen extends StatefulWidget{const PathDetailScreen({super.key,required this.id});final String id;@override State<PathDetailScreen> createState()=>_PathDetailScreenState();}
class _PathDetailScreenState extends State<PathDetailScreen>{
  late Future<Map<String,dynamic>> future;
  @override void initState(){super.initState();future=context.read<ApiClient>().getMap('/api/v1/learning-paths/'+widget.id);}
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('Learning path')),body:FutureBuilder<Map<String,dynamic>>(future:future,builder:(context,s){
    if(s.hasError)return ErrorPanel(s.error.toString());if(!s.hasData)return const Loading();final p=s.data!,challenges=(p['challenges'] as List? ?? const []);
    return ListView(padding:const EdgeInsets.all(16),children:[
      Text(p['title']?.toString()??'Learning path',style:Theme.of(context).textTheme.headlineSmall),Text(p['description']?.toString()??'',style:const TextStyle(color:Colors.white70)),
      const Section('Objectives'),...(p['objectives'] as List? ?? const[]).map((v)=>ListTile(leading:const Icon(Icons.check_circle_outline),title:Text(v.toString()))),
      const Section('Challenges'),...challenges.map((v){final c=Map<String,dynamic>.from(v as Map);return Card(child:ListTile(title:Text(c['title']?.toString()??'Challenge'),subtitle:Text(c['difficulty']?.toString()??''),trailing:const Icon(Icons.chevron_right),onTap:()=>Navigator.push(context,MaterialPageRoute(builder:(_)=>ChallengeScreen(id:c['id'].toString())))));}),
    ]);
  }));
}

class ChallengeScreen extends StatefulWidget{const ChallengeScreen({super.key,required this.id});final String id;@override State<ChallengeScreen> createState()=>_ChallengeScreenState();}
class _ChallengeScreenState extends State<ChallengeScreen>{
  late Future<Map<String,dynamic>> future;final code=TextEditingController();bool busy=false;
  @override void initState(){super.initState();future=context.read<ApiClient>().getMap('/api/v1/challenges/'+widget.id);}
  @override void dispose(){code.dispose();super.dispose();}
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('Challenge')),body:FutureBuilder<Map<String,dynamic>>(future:future,builder:(context,s){
    if(s.hasError)return ErrorPanel(s.error.toString());if(!s.hasData)return const Loading();final c=s.data!;
    List<dynamic> items(String key)=>c[key] as List? ?? const[];
    return ListView(padding:const EdgeInsets.all(16),children:[
      Text(c['title']?.toString()??'Challenge',style:Theme.of(context).textTheme.headlineSmall),Text(c['description']?.toString()??'',style:const TextStyle(color:Colors.white70)),
      const Section('Requirements'),...items('requirements').map((v)=>Text('• '+v.toString())),
      const Section('Example inputs'),...items('exampleInputs').map((v)=>Text(v.toString())),
      const Section('Expected outputs'),...items('expectedOutputs').map((v)=>Text(v.toString())),
      const Section('Hints'),...items('hints').map((v)=>Text(v.toString())),
      const Section('Your solution'),TextField(controller:code,minLines:8,maxLines:14,style:const TextStyle(fontFamily:'monospace'),decoration:const InputDecoration(hintText:'Write or paste your code…')),
      const SizedBox(height:12),FilledButton(onPressed:busy?null:()async{if(code.text.trim().isEmpty)return;setState(()=>busy=true);try{final result=await context.read<ApiClient>().postMap('/api/v1/submissions',{'challengeId':widget.id,'sourceCode':code.text,'language':c['technology']?.toString()??'javascript'});if(context.mounted)Navigator.push(context,MaterialPageRoute(builder:(_)=>SubmissionScreen(id:result['id'].toString())));}catch(e){if(context.mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e.toString())));}finally{if(mounted)setState(()=>busy=false);}},child:Text(busy?'Analysing…':'Submit for analysis')),
    ]);
  }));
}

class SubmissionScreen extends StatefulWidget{const SubmissionScreen({super.key,required this.id});final String id;@override State<SubmissionScreen> createState()=>_SubmissionScreenState();}
class _SubmissionScreenState extends State<SubmissionScreen>{
  late Future<Map<String,dynamic>> future;bool busy=false,completed=false;
  @override void initState(){super.initState();future=context.read<ApiClient>().getMap('/api/v1/submissions/'+widget.id);}
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('Submission result')),body:FutureBuilder<Map<String,dynamic>>(future:future,builder:(context,s){
    if(s.hasError)return ErrorPanel(s.error.toString());if(!s.hasData)return const Loading();final sub=Submission.fromJson(s.data!),d=sub.diagnostic;
    return ListView(padding:const EdgeInsets.all(16),children:[
      const Section('Diagnostic status'),Status(sub.diagnosticStatus),const Section('Explanation'),Text(d.explanation,style:const TextStyle(height:1.5)),
      if(d.suggestedFix.isNotEmpty)...[const Section('Suggested fix'),Text(d.suggestedFix)],
      if(d.correctiveExample!=null)...[const Section('Corrective example'),SelectableText(d.correctiveExample!,style:const TextStyle(fontFamily:'monospace'))],
      Card(child:Padding(padding:const EdgeInsets.all(14),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[const Text('DIAGNOSTIC LIMITATION',style:TextStyle(color:Color(0xFF72C9F5),fontWeight:FontWeight.bold)),const SizedBox(height:6),Text(d.limitation)]))),
      const SizedBox(height:12),
      FilledButton(
        onPressed: (sub.challengeStatus == 'completed' || completed || busy)
            ? null
            : () async {
                final api = context.read<ApiClient>();
                final messenger = ScaffoldMessenger.of(context);
                setState(() => busy = true);
                try {
                  await api.patchMap('/api/v1/submissions/${widget.id}/complete', {});
                  if (!mounted) return;
                  setState(() => completed = true);
                } catch (e) {
                  if (!mounted) return;
                  messenger.showSnackBar(SnackBar(content: Text(e.toString())));
                } finally {
                  if (mounted) setState(() => busy = false);
                }
              },
        child: Text(completed || sub.challengeStatus == 'completed'
            ? 'Challenge completed'
            : busy ? 'Saving…' : 'Mark as complete'),
      ),
    ]);
  }));
}

class DebugScreen extends StatefulWidget{const DebugScreen({super.key});@override State<DebugScreen> createState()=>_DebugScreenState();}
class _DebugScreenState extends State<DebugScreen>{
  final code=TextEditingController(),error=TextEditingController(),trace=TextEditingController();String language='javascript';bool busy=false;DiagnosticResult? result;
  @override void dispose(){code.dispose();error.dispose();trace.dispose();super.dispose();}
  @override Widget build(BuildContext context)=>ListView(padding:const EdgeInsets.all(16),children:[
    Text('Debug with context.',style:Theme.of(context).textTheme.headlineSmall),const Text('Code is analysed as text and never executed.',style:TextStyle(color:Colors.white70)),
    const Section('Language'),DropdownButtonFormField<String>(initialValue:language,items:const[DropdownMenuItem(value:'javascript',child:Text('JavaScript')),DropdownMenuItem(value:'python',child:Text('Python')),DropdownMenuItem(value:'dart',child:Text('Dart'))],onChanged:(v)=>setState(()=>language=v??'javascript')),
    const SizedBox(height:10),TextField(controller:error,decoration:const InputDecoration(labelText:'Error message')),
    const SizedBox(height:10),TextField(controller:code,minLines:6,maxLines:10,style:const TextStyle(fontFamily:'monospace'),decoration:const InputDecoration(labelText:'Code snippet')),
    const SizedBox(height:10),TextField(controller:trace,minLines:3,maxLines:5,decoration:const InputDecoration(labelText:'Stack trace')),
    const SizedBox(height:12),
    FilledButton(
      onPressed: busy ? null : () async {
        if (code.text.trim().isEmpty && error.text.trim().isEmpty && trace.text.trim().isEmpty) return;
        final api = context.read<ApiClient>();
        final messenger = ScaffoldMessenger.of(context);
        setState(() => busy = true);
        try {
          final response = await api.postMap('/api/v1/diagnostics/analyze', {
            'language': language,
            'code': code.text,
            'errorMessage': error.text,
            'stackTrace': trace.text,
          });
          if (!mounted) return;
          setState(() => result = DiagnosticResult.fromJson(response));
        } catch (e) {
          if (!mounted) return;
          messenger.showSnackBar(SnackBar(content: Text(e.toString())));
        } finally {
          if (mounted) setState(() => busy = false);
        }
      },
      child: Text(busy ? 'Analysing…' : 'Analyse code'),
    ),
    if(result!=null)...[const Section('Result'),Status(result!.status),Text(result!.explanation),if(result!.suggestedFix.isNotEmpty)Text(result!.suggestedFix),const Section('Diagnostic limitation'),Text(result!.limitation)],
  ]);
}

class ProgressScreen extends StatefulWidget{const ProgressScreen({super.key});@override State<ProgressScreen> createState()=>_ProgressScreenState();}
class _ProgressScreenState extends State<ProgressScreen>{
  late Future<ApiPage> future;@override void initState(){super.initState();future=context.read<ApiClient>().getPage('/api/v1/progress?page=1&limit=30');}
  @override Widget build(BuildContext context)=>FutureBuilder<ApiPage>(future:future,builder:(context,s){if(s.hasError)return ErrorPanel(s.error.toString());if(!s.hasData)return const Loading();if(s.data!.items.isEmpty)return const Empty('Your challenge progress will appear here.');return ListView(padding:const EdgeInsets.all(16),children:[const Section('Challenge progress'),...s.data!.items.map((r)=>Card(child:ListTile(title:Text(r['challengeTitle']?.toString()??'Challenge'),subtitle:Text((r['technology']??'').toString()+' · '+(r['difficulty']??'').toString()),trailing:Status(r['completionStatus']?.toString()??'needs_improvement'))))]);});
}

class HistoryScreen extends StatefulWidget{const HistoryScreen({super.key});@override State<HistoryScreen> createState()=>_HistoryScreenState();}
class _HistoryScreenState extends State<HistoryScreen>{late Future<ApiPage> future;@override void initState(){super.initState();future=context.read<ApiClient>().getPage('/api/v1/diagnostics/history?page=1&limit=30');}@override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('Diagnostic history')),body:FutureBuilder<ApiPage>(future:future,builder:(context,s){if(s.hasError)return ErrorPanel(s.error.toString());if(!s.hasData)return const Loading();if(s.data!.items.isEmpty)return const Empty('No diagnostics saved yet.');return ListView(padding:const EdgeInsets.all(16),children:s.data!.items.map((r)=>Card(child:ListTile(title:Text(r['language']?.toString()??'Analysis'),subtitle:Text(r['explanation']?.toString()??''),trailing:Status(r['diagnosticStatus']?.toString()??'unknown')))).toList());}));}

class ReviewScreen extends StatefulWidget {
  const ReviewScreen({super.key});
  @override
  State<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends State<ReviewScreen> {
  final code = TextEditingController();
  String language = 'javascript';
  bool busy = false;
  Map<String, dynamic>? review;

  @override
  void dispose() {
    code.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    if (code.text.trim().isEmpty) return;
    setState(() => busy = true);
    try {
      review = await context.read<ApiClient>().postMap('/api/v1/reviews', {
        'language': language,
        'sourceCode': code.text,
      });
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.toString())));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sections = <Widget>[];
    if (review != null) {
      const keys = [
        'readabilityNotes',
        'detectedPatterns',
        'maintainabilityNotes',
        'securityWarnings',
        'improvementSuggestions',
      ];
      for (final key in keys) {
        final findings = review![key] as List? ?? const [];
        sections.add(Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(key, style: const TextStyle(fontWeight: FontWeight.bold)),
                if (findings.isEmpty) const Text('No findings in this category.'),
                ...findings.map((value) => Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text(value is Map
                    ? (value['message']?.toString() ?? value.toString())
                    : value.toString()),
                )),
              ],
            ),
          ),
        ));
      }
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Code review')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Section('Review your code'),
          DropdownButtonFormField<String>(
            initialValue: language,
            items: const [
              DropdownMenuItem(value: 'javascript', child: Text('JavaScript')),
              DropdownMenuItem(value: 'python', child: Text('Python')),
              DropdownMenuItem(value: 'dart', child: Text('Dart')),
              DropdownMenuItem(value: 'php', child: Text('PHP')),
            ],
            onChanged: (value) => setState(() => language = value ?? 'javascript'),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: code,
            minLines: 8,
            maxLines: 14,
            style: const TextStyle(fontFamily: 'monospace'),
            decoration: const InputDecoration(labelText: 'Code to review'),
          ),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: busy ? null : submit,
            child: Text(busy ? 'Reviewing…' : 'Review code'),
          ),
          ...sections,
        ],
      ),
    );
  }
}

class AnalyticsScreen extends StatelessWidget {
  const AnalyticsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Analytics')),
      body: FutureBuilder<Map<String, dynamic>>(
        future: context.read<ApiClient>().getMap('/api/v1/analytics/overview'),
        builder: (context, snapshot) {
          if (snapshot.hasError) return ErrorPanel(snapshot.error.toString());
          if (!snapshot.hasData) return const Loading();
          final data = AnalyticsOverview.fromJson(snapshot.data!);
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Metric('Completed', data.completed.toString()),
              Metric('Submissions', data.submissions.toString()),
              Metric('Streak', data.streak.toString() + ' days'),
              const Section('Top error categories'),
              ...data.topErrorCategories.map((item) => ListTile(
                title: Text(item['category']?.toString() ?? 'unknown'),
                subtitle: Text(item['relatedSkill']?.toString() ?? 'General'),
                trailing: Text((item['count'] ?? 0).toString()),
              )),
              const Section('Estimated skill progress'),
              ...data.skillProgress.map((item) {
                final estimate = ((item['estimatedProgress'] as num?)?.toDouble() ?? 0) * 100;
                return ListTile(
                  title: Text(item['skillName']?.toString() ?? 'General'),
                  subtitle: Text(item['label']?.toString() ?? 'Estimated progress'),
                  trailing: Text(estimate.round().toString() + '%'),
                );
              }),
              Text(data.recommendation),
            ],
          );
        },
      ),
    );
  }
}

class Metric extends StatelessWidget{const Metric(this.label,this.value,{super.key});final String label,value;@override Widget build(BuildContext context)=>Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(value,style:Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight:FontWeight.w800)),Text(label,style:const TextStyle(color:Colors.white60,fontSize:12))])));}
class Section extends StatelessWidget{const Section(this.text,{super.key});final String text;@override Widget build(BuildContext context)=>Padding(padding:const EdgeInsets.only(top:18,bottom:8),child:Text(text,style:Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight:FontWeight.w800)));}
class Eyebrow extends StatelessWidget{const Eyebrow(this.text,{super.key});final String text;@override Widget build(BuildContext context)=>Padding(padding:const EdgeInsets.only(bottom:8),child:Text(text,style:const TextStyle(color:Color(0xFF52D9E8),fontSize:11,letterSpacing:1.2,fontWeight:FontWeight.bold)));}
class Status extends StatelessWidget{const Status(this.text,{super.key});final String text;@override Widget build(BuildContext context)=>Chip(label:Text(text.replaceAll('_',' ')),side:BorderSide(color:text=='clean'||text=='completed'?const Color(0xFF55D6A0):const Color(0xFFF2C66D)));}
class Loading extends StatelessWidget{const Loading({super.key});@override Widget build(BuildContext context)=>const Center(child:CircularProgressIndicator());}
class Empty extends StatelessWidget{const Empty(this.text,{super.key});final String text;@override Widget build(BuildContext context)=>Center(child:Padding(padding:const EdgeInsets.all(24),child:Text(text,textAlign:TextAlign.center,style:const TextStyle(color:Colors.white60))));}
class ErrorPanel extends StatelessWidget{const ErrorPanel(this.message,{super.key,this.retry});final String message;final VoidCallback? retry;@override Widget build(BuildContext context)=>Center(child:Padding(padding:const EdgeInsets.all(24),child:Column(mainAxisSize:MainAxisSize.min,children:[Text(message,textAlign:TextAlign.center,style:const TextStyle(color:Color(0xFFFF777F))),if(retry!=null)TextButton(onPressed:retry,child:const Text('Retry'))])));}
