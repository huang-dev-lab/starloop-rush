import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

const Color kSpace = Color(0xFF07071C);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations(<DeviceOrientation>[
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  await SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  runApp(const StarloopApp());
}

class StarloopApp extends StatelessWidget {
  const StarloopApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '星环疾驰 STARLOOP RUSH',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: kSpace,
        fontFamilyFallback: const <String>['Microsoft YaHei', 'Noto Sans SC', 'sans-serif'],
      ),
      home: const GameShell(),
    );
  }
}

class GameShell extends StatefulWidget {
  const GameShell({super.key});

  @override
  State<GameShell> createState() => _GameShellState();
}

class _GameShellState extends State<GameShell> {
  late final WebViewController _controller;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(kSpace)
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (String url) {
            if (mounted) setState(() => _loading = false);
          },
          onWebResourceError: (WebResourceError error) {
            // Main-frame errors are rare for a bundled Flutter asset; keep the
            // native background visible rather than crashing on a subresource.
            if (error.isForMainFrame == true && mounted) {
              setState(() => _loading = false);
            }
          },
          onNavigationRequest: (NavigationRequest request) {
            // The game is a self-contained local asset. Never navigate the
            // WebView away from it; links in dialogs are intentionally inert
            // in this offline shell (open them in a normal browser instead).
            final Uri? uri = Uri.tryParse(request.url);
            if (uri != null && (uri.scheme == 'http' || uri.scheme == 'https')) {
              return NavigationDecision.prevent;
            }
            return NavigationDecision.navigate;
          },
        ),
      )
      ..loadFlutterAsset('assets/StarloopRush.html');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: kSpace,
      body: Stack(
        fit: StackFit.expand,
        children: <Widget>[
          SafeArea(
            child: WebViewWidget(controller: _controller),
          ),
          if (_loading)
            const ColoredBox(
              color: kSpace,
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    SizedBox(
                      width: 30,
                      height: 30,
                      child: CircularProgressIndicator(strokeWidth: 3, color: Color(0xFF42E8FF)),
                    ),
                    SizedBox(height: 14),
                    Text(
                      '星环疾驰 · STARLOOP RUSH',
                      style: TextStyle(color: Color(0xFFD8E0FF), fontSize: 15, letterSpacing: 2),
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
