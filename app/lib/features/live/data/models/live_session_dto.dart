import '../../domain/entities/live_session.dart';

/// DTO et parseurs JSON pour les endpoints REST et événements Socket.IO `/live`.
abstract final class LiveSessionDto {
  /// Parse la réponse de `POST /live-sessions/join` ou `GET /live-sessions/:id`.
  static LiveSessionInfo sessionFromJson(Map<String, dynamic> json) {
    final participants = json['participantCount'] ?? json['participantsCount'];
    return LiveSessionInfo(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      quizId: (json['quizId'] ?? '').toString(),
      status: (json['status'] ?? 'waiting').toString(),
      pin: (json['pin'] ?? '').toString(),
      participantCount: participants is num ? participants.toInt() : 0,
    );
  }

  /// Parse le payload de l'événement `question:open`.
  static LiveQuestion questionFromJson(
    Map<String, dynamic> json, {
    int totalPlayers = 0,
  }) {
    final q = json['question'] is Map
        ? Map<String, dynamic>.from(json['question'] as Map)
        : json;
    final rawOptions = q['options'] is List ? q['options'] as List : const [];
    final labels = <String>[];
    final ids = <String>[];

    for (final item in rawOptions) {
      if (item is Map) {
        labels.add((item['text'] ?? '').toString());
        ids.add((item['id'] ?? item['_id'] ?? '').toString());
      } else if (item != null) {
        labels.add(item.toString());
        ids.add(item.toString());
      }
    }

    var secondsRemaining = 15;
    final closesAtRaw = json['closesAt'] ?? q['closesAt'];
    if (closesAtRaw is String) {
      final closesAt = DateTime.tryParse(closesAtRaw);
      if (closesAt != null) {
        final diff = closesAt.difference(DateTime.now()).inSeconds;
        secondsRemaining = diff < 0 ? 0 : diff;
      }
    } else if (json['durationSeconds'] is num) {
      secondsRemaining = (json['durationSeconds'] as num).toInt();
    }

    final answered = json['answeredCount'] is num
        ? (json['answeredCount'] as num).toInt()
        : 0;
    final players = json['totalPlayers'] is num
        ? (json['totalPlayers'] as num).toInt()
        : totalPlayers;

    return LiveQuestion(
      id: (q['id'] ?? q['_id'] ?? '').toString(),
      statement: (q['text'] ?? q['statement'] ?? '').toString(),
      options: labels,
      optionIds: ids,
      secondsRemaining: secondsRemaining,
      answeredCount: answered,
      totalPlayers: players,
    );
  }

  /// Parse le payload de l'événement `question:closed`.
  static LiveReviewData reviewFromJson(
    Map<String, dynamic> json, {
    required LiveQuestion question,
    int? selectedIndex,
    int totalPlayers = 0,
  }) {
    final correctIds = (json['correctOptionIds'] is List
            ? json['correctOptionIds'] as List
            : const [])
        .map((e) => e.toString())
        .toSet();

    var correctIndex = 0;
    for (var i = 0; i < question.optionIds.length; i++) {
      if (correctIds.contains(question.optionIds[i])) {
        correctIndex = i;
        break;
      }
    }

    final rawDist = json['distribution'];
    final distribution = <double>[];
    if (rawDist is List) {
      for (final value in rawDist) {
        distribution.add(value is num ? value.toDouble() : 0);
      }
    } else if (rawDist is Map) {
      final counts = question.optionIds.map((id) {
        final v = rawDist[id];
        return v is num ? v.toDouble() : 0.0;
      }).toList();
      final total = counts.fold<double>(0, (sum, v) => sum + v);
      for (final c in counts) {
        distribution.add(total > 0 ? (c / total) * 100 : 0);
      }
    }

    return LiveReviewData(
      question: question,
      correctIndex: correctIndex,
      distribution: distribution,
      pointsEarned: json['pointsEarned'] is num
          ? (json['pointsEarned'] as num).toInt()
          : 0,
      selectedIndex: selectedIndex,
      rank: json['rank'] is num ? (json['rank'] as num).toInt() : 1,
      totalPlayers: json['totalPlayers'] is num
          ? (json['totalPlayers'] as num).toInt()
          : (totalPlayers > 0 ? totalPlayers : question.totalPlayers),
      totalScore:
          json['totalScore'] is num ? (json['totalScore'] as num).toInt() : 0,
    );
  }

  /// Parse le payload de l'événement `leaderboard:update`.
  static LiveLeaderboardData leaderboardFromJson(
    Map<String, dynamic> json, {
    String? currentUserId,
  }) {
    final rawList = json['ranking'] is List
        ? json['ranking'] as List
        : json['entries'] is List
            ? json['entries'] as List
            : const [];

    final entries = <LiveLeaderboardEntry>[];
    var yourRank =
        json['yourRank'] is num ? (json['yourRank'] as num).toInt() : 0;
    var yourScore =
        json['yourScore'] is num ? (json['yourScore'] as num).toInt() : 0;

    for (var i = 0; i < rawList.length; i++) {
      final item = rawList[i];
      if (item is! Map) continue;
      final rank = item['rank'] is num ? (item['rank'] as num).toInt() : i + 1;
      final score = item['score'] is num ? (item['score'] as num).toInt() : 0;
      final userId = (item['userId'] ?? item['studentId'] ?? '').toString();
      final isYou = item['isYou'] == true ||
          (currentUserId != null &&
              currentUserId.isNotEmpty &&
              userId == currentUserId);
      if (isYou) {
        yourRank = rank;
        yourScore = score;
      }
      entries.add(
        LiveLeaderboardEntry(
          rank: rank,
          name:
              (item['name'] ?? item['displayName'] ?? 'Participant').toString(),
          score: score,
          isYou: isYou,
        ),
      );
    }

    return LiveLeaderboardData(
      entries: entries,
      yourRank: yourRank,
      yourScore: yourScore,
    );
  }
}
