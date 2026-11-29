import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../../results/domain/entities/quiz_result.dart';
import '../../domain/entities/grade_sheet.dart';
import 'live_widgets.dart';

/// États de chargement du relevé de notes.
enum GradeSheetLoadStatus { loading, ready, empty, error }

/// ST-21 — Relevé de notes publié, affiché sous forme de tableau de classe.
///
/// `GET /grade-sheets/:id` est au backlog : le constructeur accepte des
/// données injectables ou un [loader] asynchrone, sans appel réseau inventé.
class GradeSheetScreen extends StatefulWidget {
  const GradeSheetScreen({
    super.key,
    required this.sheetId,
    this.sheet,
    this.loader,
    this.onBack,
    this.onRetry,
  });

  final String sheetId;

  /// Relevé fourni directement (court-circuite le [loader]).
  final GradeSheet? sheet;

  /// Chargeur injecté pour tester chargement / erreur / absence de données.
  final Future<GradeSheet?> Function()? loader;
  final VoidCallback? onBack;
  final VoidCallback? onRetry;

  @override
  State<GradeSheetScreen> createState() => _GradeSheetScreenState();
}

class _GradeSheetScreenState extends State<GradeSheetScreen> {
  late GradeSheetLoadStatus _status;
  GradeSheet? _sheet;

  @override
  void initState() {
    super.initState();
    if (widget.loader != null) {
      _status = GradeSheetLoadStatus.loading;
      _load();
    } else {
      _sheet = widget.sheet ?? GradeSheet.demo(id: widget.sheetId);
      _status = GradeSheetLoadStatus.ready;
    }
  }

  Future<void> _load() async {
    final loader = widget.loader;
    if (loader == null) return;
    setState(() => _status = GradeSheetLoadStatus.loading);
    try {
      final sheet = await loader();
      if (!mounted) return;
      setState(() {
        _sheet = sheet;
        _status = sheet == null
            ? GradeSheetLoadStatus.empty
            : GradeSheetLoadStatus.ready;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _status = GradeSheetLoadStatus.error);
    }
  }

  void _retry() {
    widget.onRetry?.call();
    _load();
  }

  void _back() {
    final handler = widget.onBack;
    if (handler != null) {
      handler();
      return;
    }
    final navigator = Navigator.of(context);
    if (navigator.canPop()) {
      navigator.pop();
      return;
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: const LiveAppBar(),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.only(
            top: 20,
            left: 20,
            right: 20,
            bottom: 32,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              LiveHeader(
                title: 'Relevé de notes',
                subtitle: 'Développement mobile · Publié',
                onBack: _back,
              ),
              const SizedBox(height: 24),
              switch (_status) {
                GradeSheetLoadStatus.loading => const Padding(
                    padding: EdgeInsets.symmetric(vertical: 80),
                    child: LoadingView(message: 'Chargement du relevé'),
                  ),
                GradeSheetLoadStatus.error => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 48),
                    child: ErrorView(
                      message: 'Impossible de charger le relevé.',
                      onRetry: _retry,
                    ),
                  ),
                GradeSheetLoadStatus.empty => Card(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 32),
                      child: EmptyView(
                        icon: Icons.grade_outlined,
                        title: 'Relevé indisponible',
                        subtitle: 'L’enseignant n’a pas encore publié ce '
                            'relevé de notes.',
                        actionLabel: 'Actualiser',
                        onAction: _load,
                      ),
                    ),
                  ),
                GradeSheetLoadStatus.ready => _GradeSheetBody(sheet: _sheet!),
              },
            ],
          ),
        ),
      ),
    );
  }
}

class _GradeSheetBody extends StatelessWidget {
  const _GradeSheetBody({required this.sheet});

  final GradeSheet sheet;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          sheet.title,
          style: AppTheme.titleStyle.copyWith(
            fontSize: 20,
            color: scheme.onSurface,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Relevé publié · ${sheet.entries.length} étudiants',
          style: AppTheme.subtitleStyle.copyWith(
            color: scheme.onSurfaceVariant,
            fontSize: 13,
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Table(
              defaultVerticalAlignment: TableCellVerticalAlignment.middle,
              border: TableBorder(
                horizontalInside: BorderSide(color: scheme.outline),
              ),
              columnWidths: const <int, TableColumnWidth>{
                0: FixedColumnWidth(30),
                1: FlexColumnWidth(3),
                2: FlexColumnWidth(2),
                3: FlexColumnWidth(2),
              },
              children: <TableRow>[
                const TableRow(
                  children: <Widget>[
                    _Cell('#', header: true),
                    _Cell('NOM', header: true),
                    _Cell('MOY.', header: true),
                    _Cell('MENTION', header: true),
                  ],
                ),
                for (final entry in sheet.entries)
                  TableRow(
                    decoration: entry.isYou
                        ? BoxDecoration(
                            color: AppColors.primaryContainer,
                            borderRadius: BorderRadius.circular(
                              AppTheme.radiusField,
                            ),
                          )
                        : null,
                    children: <Widget>[
                      _Cell('${entry.rank}'),
                      _NameCell(entry: entry),
                      _Cell(formatPoints(entry.average, fractionDigits: 2)),
                      _Cell(
                        entry.mention,
                        emphasize: true,
                      ),
                    ],
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        _ScoresCard(sheet: sheet),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: scheme.surfaceContainerHighest,
            borderRadius: BorderRadius.circular(AppTheme.radiusCard),
          ),
          child: Row(
            children: [
              Icon(Icons.lock_outline,
                  size: 18, color: scheme.onSurfaceVariant),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Seuls les membres de la classe voient cette liste.',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Cell extends StatelessWidget {
  const _Cell(this.value, {this.header = false, this.emphasize = false});

  final String value;
  final bool header;
  final bool emphasize;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
      child: Text(
        value,
        style: header
            ? AppTheme.fieldLabelStyle.copyWith(
                fontSize: 10,
                color: scheme.onSurfaceVariant,
              )
            : AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurface,
                fontSize: 13,
                fontWeight: emphasize ? FontWeight.w700 : FontWeight.w400,
              ),
      ),
    );
  }
}

class _NameCell extends StatelessWidget {
  const _NameCell({required this.entry});

  final GradeSheetEntry entry;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
      child: Row(
        children: [
          Expanded(
            child: Text(
              entry.name,
              style: AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurface,
                fontSize: 13,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (entry.isYou)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
              decoration: BoxDecoration(
                color: AppColors.primary,
                borderRadius: BorderRadius.circular(AppTheme.radiusButton),
              ),
              child: Text(
                'Vous',
                style: AppTheme.fieldLabelStyle.copyWith(
                  fontSize: 9,
                  color: AppColors.onPrimary,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ScoresCard extends StatelessWidget {
  const _ScoresCard({required this.sheet});

  final GradeSheet sheet;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Éléments évalués',
              style: AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurface,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: _ScoreChip(
                    label: 'Assiduité',
                    value: sheet.attendance,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _ScoreChip(
                    label: 'Participation',
                    value: sheet.participation,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _ScoreChip(label: 'Test 1', value: sheet.test1),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _ScoreChip(label: 'Test 2', value: sheet.test2),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _ScoreChip extends StatelessWidget {
  const _ScoreChip({required this.label, required this.value});

  final String label;
  final double value;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusField),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurfaceVariant,
              fontSize: 12,
            ),
          ),
          Text(
            formatPoints(value),
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurface,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
