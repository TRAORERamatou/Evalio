import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../../../core/widgets/error_view.dart';
import '../../domain/repositories/course_repository.dart';
import '../cubit/join_course_cubit.dart';
import '../cubit/join_course_state.dart';

/// Écran ST-02 : rejoindre un cours via un code de participation.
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
  void dispose() {
    final ownCubit = _ownCubit;
    if (_injectedCubit == null && ownCubit != null) {
      ownCubit.close();
    }
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _injectedCubit = widget.cubit;
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<JoinCourseCubit>.value(
      value: _cubit,
      child: const JoinCourseView(),
    );
  }
}

/// Vue du screen : formulaire de code + états de soumission / échec.
class JoinCourseView extends StatefulWidget {
  const JoinCourseView({super.key});

  @override
  State<JoinCourseView> createState() => _JoinCourseViewState();
}

class _JoinCourseViewState extends State<JoinCourseView> {
  final TextEditingController _codeController = TextEditingController();

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }

  void _submit() {
    final code = _codeController.text.trim();
    if (code.isEmpty) return;
    context.read<JoinCourseCubit>().join(code);
  }

  void _retry() {
    final code = _codeController.text.trim();
    if (code.isEmpty) return;
    context.read<JoinCourseCubit>().join(code);
  }

  @override
  Widget build(BuildContext context) {
    return BlocListener<JoinCourseCubit, JoinCourseState>(
      listener: (context, state) {
        if (state is Joined) {
          context.pop();
        }
      },
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Rejoindre un cours'),
          actions: const [TopBarActions()],
        ),
        body: BlocBuilder<JoinCourseCubit, JoinCourseState>(
          builder: (context, state) {
            if (state is JoinCourseFailure) {
              return Center(
                child: ErrorView(
                  message: state.failure.message,
                  onRetry: _retry,
                ),
              );
            }

            final submitting = state is JoinCourseSubmitting;
            return SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Entrez le code de participation donne par votre professeur.',
                    style: Theme.of(context).textTheme.bodyMedium,
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _codeController,
                    enabled: !submitting,
                    textAlign: TextAlign.center,
                    decoration: const InputDecoration(
                      labelText: 'Code de participation',
                      hintText: 'K7M2Q9XD',
                      prefixIcon: Icon(Icons.tag),
                    ),
                  ),
                  const SizedBox(height: 24),
                  FilledButton.icon(
                    onPressed: submitting ? null : _submit,
                    icon: const Icon(Icons.arrow_forward),
                    label: Text(submitting ? 'Rejoindre…' : 'Rejoindre'),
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
