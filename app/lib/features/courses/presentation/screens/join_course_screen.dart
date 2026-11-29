import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/brand_logo.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../domain/repositories/course_repository.dart';
import '../cubit/join_course_cubit.dart';
import '../cubit/join_course_state.dart';

/// ST-02 — Rejoindre un cours via un code à 8 caractères.
///
/// Le [JoinCourseCubit] est injecté via le constructeur (tests) ou créé via
/// le dépôt global (`getIt`) en production.
class JoinCourseScreen extends StatefulWidget {
  const JoinCourseScreen({super.key, this.cubit});

  final JoinCourseCubit? cubit;

  @override
  State<JoinCourseScreen> createState() => _JoinCourseScreenState();
}

class _JoinCourseScreenState extends State<JoinCourseScreen> {
  JoinCourseCubit? _injectedCubit;
  JoinCourseCubit? _ownCubit;

  JoinCourseCubit get _cubit =>
      _injectedCubit ??
      (_ownCubit ??= JoinCourseCubit(repository: getIt<CourseRepository>()));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _injectedCubit = widget.cubit;
  }

  @override
  void dispose() {
    if (_injectedCubit == null) _ownCubit?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<JoinCourseCubit>.value(
      value: _cubit,
      child: const _JoinCourseView(),
    );
  }
}

class _JoinCourseView extends StatefulWidget {
  const _JoinCourseView();

  @override
  State<_JoinCourseView> createState() => _JoinCourseViewState();
}

class _JoinCourseViewState extends State<_JoinCourseView> {
  final List<TextEditingController> _boxes = List.generate(
    8,
    (_) => TextEditingController(),
  );
  final List<FocusNode> _nodes = List.generate(8, (_) => FocusNode());

  @override
  void dispose() {
    for (final c in _boxes) {
      c.dispose();
    }
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  String get _code => _boxes.map((c) => c.text.trim()).join();

  void _onChanged(int index, String value) {
    final upper = value.toUpperCase();
    _boxes[index].text = upper.isEmpty ? '' : upper.characters.first;
    _boxes[index].selection = TextSelection.fromPosition(
      TextPosition(offset: _boxes[index].text.length),
    );
    if (upper.isNotEmpty && index < 7) {
      _nodes[index + 1].requestFocus();
    }
  }

  void _submit() {
    final code = _code;
    if (code.length != 8) return;
    context.read<JoinCourseCubit>().join(code);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return BlocListener<JoinCourseCubit, JoinCourseState>(
      listener: (context, state) {
        if (state is Joined) context.pop();
      },
      child: Scaffold(
        backgroundColor: theme.scaffoldBackgroundColor,
        appBar: AppBar(
          automaticallyImplyLeading: false,
          toolbarHeight: 72,
          title: const BrandLogo(height: 32),
          actions: const [TopBarActions()],
        ),
        body: BlocBuilder<JoinCourseCubit, JoinCourseState>(
          builder: (context, state) {
            final submitting = state is JoinCourseSubmitting;
            final failure = state is JoinCourseFailure;
            return SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      IconButton(
                        icon: const Icon(Icons.arrow_back),
                        onPressed: () => context.pop(),
                      ),
                      const Text('Rejoindre un cours',
                          style: AppTheme.titleStyle),
                    ],
                  ),
                  const SizedBox(height: 28),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            'Saisissez le code à 8 caractères donné par votre '
                            'enseignant',
                            style: AppTheme.subtitleStyle.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 20),
                          Row(
                            children: [
                              for (var i = 0; i < 8; i++) ...[
                                if (i == 4) const SizedBox(width: 8),
                                Expanded(
                                  child: SizedBox(
                                    height: 52,
                                    child: TextField(
                                      controller: _boxes[i],
                                      focusNode: _nodes[i],
                                      enabled: !submitting,
                                      textAlign: TextAlign.center,
                                      maxLength: 1,
                                      autocorrect: false,
                                      style: AppTheme.titleStyle,
                                      decoration: const InputDecoration(
                                        counterText: '',
                                        contentPadding:
                                            EdgeInsets.symmetric(vertical: 8),
                                      ),
                                      onChanged: (value) =>
                                          _onChanged(i, value),
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                          if (failure) ...[
                            const SizedBox(height: 20),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 14,
                              ),
                              decoration: BoxDecoration(
                                color: theme.colorScheme.errorContainer,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Row(
                                children: [
                                  Icon(
                                    Icons.error_outline,
                                    size: 20,
                                    color: theme.colorScheme.error,
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Text(
                                      'Code invalide ou cours déjà rejoint',
                                      style: AppTheme.subtitleStyle.copyWith(
                                        color: theme.colorScheme.error,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                          const SizedBox(height: 24),
                          FilledButton(
                            onPressed: submitting ? null : _submit,
                            child: Text(
                              submitting ? 'Rejoindre…' : 'Rejoindre',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}
