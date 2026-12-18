package app.checkpoint.rush.playgames

import android.content.Intent
import android.util.Log
import com.google.android.play.core.review.ReviewManagerFactory
import com.google.android.gms.games.FriendsResolutionRequiredException
import com.google.android.gms.games.LeaderboardsClient
import com.google.android.gms.games.PlayGames
import com.google.android.gms.games.SnapshotsClient
import com.google.android.gms.games.snapshot.Snapshot
import com.google.android.gms.games.snapshot.SnapshotMetadataChange
import com.google.android.gms.games.leaderboard.LeaderboardVariant
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val TAG = "RushPlayGames"

// Bridge to Google Play Games Services v2. Every call resolves (never rejects)
// with a plain value, so the JS side can fall back to on-device bests when
// Play Games is missing, signed out or not configured yet.
class PlayGamesModule : Module() {
  private val activity get() = appContext.currentActivity

  // Opens one of Google's Play Games screens. Never throws: a missing handler
  // (ActivityNotFoundException) or any other failure is logged under the
  // "RushPlayGames" tag (adb logcat -s RushPlayGames) and reported as false.
  private fun launch(act: android.app.Activity, intent: Intent?, requestCode: Int, what: String): Boolean {
    if (intent == null) {
      Log.w(TAG, "$what: Play Games returned no screen to open")
      return false
    }
    return try {
      act.startActivityForResult(intent, requestCode)
      true
    } catch (e: Exception) {
      Log.w(TAG, "$what: could not open the Play Games screen", e)
      false
    }
  }

  private fun spanOf(span: String): Int = when (span) {
    "daily" -> LeaderboardVariant.TIME_SPAN_DAILY
    "weekly" -> LeaderboardVariant.TIME_SPAN_WEEKLY
    else -> LeaderboardVariant.TIME_SPAN_ALL_TIME
  }

  // 1.0 friends boards. Play's FRIENDS collection (LeaderboardVariant.COLLECTION_FRIENDS, value 3,
  // documented as "List only scores of friends"); passed as its value so the build doesn't
  // depend on the constant's name.
  private val COLLECTION_FRIENDS = 3
  private val RC_FRIENDS_CONSENT = 9101
  private val RC_PROFILE = 9102

  private fun rowsOf(scores: com.google.android.gms.games.leaderboard.LeaderboardScoreBuffer?, myId: String?): List<Map<String, Any>> {
    val out = mutableListOf<Map<String, Any>>()
    if (scores != null) {
      for (s in scores) {
        out.add(
          mapOf(
            "rank" to s.rank.toDouble(),
            "name" to s.scoreHolderDisplayName,
            "score" to s.rawScore.toDouble(),
            "me" to (myId != null && s.scoreHolder?.playerId == myId),
            "tag" to (s.scoreTag ?: ""),
            "playerId" to (s.scoreHolder?.playerId ?: ""),
          ),
        )
      }
      scores.release()
    }
    return out
  }

  private fun readText(snap: Snapshot): String? =
    try {
      val bytes = snap.snapshotContents.readFully()
      if (bytes == null || bytes.isEmpty()) null else String(bytes, Charsets.UTF_8)
    } catch (e: Exception) {
      null
    }

  override fun definition() = ModuleDefinition {
    Name("PlayGames")

    // Normally initialised in Application.onCreate by PlayGamesPackage; this is a fallback.
    OnCreate {
      appContext.reactContext?.applicationContext?.let { PlayGamesInit.ensure(it) }
    }

    AsyncFunction("isAuthenticated") { promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      PlayGames.getGamesSignInClient(act).isAuthenticated().addOnCompleteListener { t ->
        promise.resolve(t.isSuccessful && t.result.isAuthenticated)
      }
    }

    AsyncFunction("signIn") { promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      PlayGames.getGamesSignInClient(act).signIn().addOnCompleteListener { t ->
        promise.resolve(t.isSuccessful && t.result.isAuthenticated)
      }
    }

    AsyncFunction("submitScore") { leaderboardId: String, score: Double, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      PlayGames.getLeaderboardsClient(act)
        .submitScoreImmediate(leaderboardId, score.toLong())
        .addOnCompleteListener { t -> promise.resolve(t.isSuccessful) }
    }

    // The same, with a score tag (up to 64 URI-safe characters) that rides along
    // with the score: Rush stores the player's banner, icon and title in it.
    AsyncFunction("submitScoreTagged") { leaderboardId: String, score: Double, tag: String, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      PlayGames.getLeaderboardsClient(act)
        .submitScoreImmediate(leaderboardId, score.toLong(), tag)
        .addOnCompleteListener { t -> promise.resolve(t.isSuccessful) }
    }

    // Google Play's in-app review card. Google decides whether it actually
    // shows (it has its own quota), so this resolves true once the flow ends,
    // shown or not, and false only if the flow couldn't start.
    AsyncFunction("requestReview") { promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      val manager = ReviewManagerFactory.create(act)
      manager.requestReviewFlow().addOnCompleteListener { req ->
        if (!req.isSuccessful) return@addOnCompleteListener promise.resolve(false)
        manager.launchReviewFlow(act, req.result).addOnCompleteListener { promise.resolve(true) }
      }
    }

    AsyncFunction("showLeaderboard") { leaderboardId: String, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      PlayGames.getLeaderboardsClient(act).getLeaderboardIntent(leaderboardId)
        .addOnCompleteListener { t ->
          if (t.isSuccessful) {
            promise.resolve(launch(act, t.result, 9004, "leaderboard"))
          } else {
            Log.w(TAG, "getLeaderboardIntent($leaderboardId) failed", t.exception)
            promise.resolve(false)
          }
        }
    }

    // Achievements. Unlock and setSteps are fire-and-forget: Play buffers them
    // and syncs when it can, and both are safe to repeat.
    Function("unlockAchievement") { id: String ->
      activity?.let { PlayGames.getAchievementsClient(it).unlock(id) }
      Unit
    }

    Function("setAchievementSteps") { id: String, steps: Int ->
      if (steps > 0) activity?.let { PlayGames.getAchievementsClient(it).setSteps(id, steps) }
      Unit
    }

    AsyncFunction("showAchievements") { promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      PlayGames.getAchievementsClient(act).achievementsIntent.addOnCompleteListener { t ->
        if (t.isSuccessful) {
          promise.resolve(launch(act, t.result, 9003, "achievements"))
        } else {
          Log.w(TAG, "getAchievementsIntent failed", t.exception)
          promise.resolve(false)
        }
      }
    }

    // Saved Games (cloud save, tied to the player's Google Play account).
    // loadSave resolves a list of saved texts: usually one, two when Play
    // reports a conflict between devices (JS merges them), empty when nothing
    // is saved yet, or null when the call failed (signed out, offline,
    // Saved Games not enabled) so JS never mistakes a failure for "no save".
    AsyncFunction("loadSave") { name: String, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(null)
      val client = PlayGames.getSnapshotsClient(act)
      client.open(name, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
        .addOnCompleteListener { t ->
          if (!t.isSuccessful) return@addOnCompleteListener promise.resolve(null)
          val res = t.result
          if (res.isConflict) {
            val conflict = res.conflict!!
            val texts = listOfNotNull(readText(conflict.snapshot), readText(conflict.conflictingSnapshot))
            client.resolveConflict(conflict.conflictId, conflict.snapshot).addOnCompleteListener { r ->
              if (r.isSuccessful && !r.result.isConflict) r.result.data?.let { client.discardAndClose(it) }
              promise.resolve(texts)
            }
          } else {
            val snap = res.data
            if (snap == null) return@addOnCompleteListener promise.resolve(null)
            val text = readText(snap)
            client.discardAndClose(snap)
            promise.resolve(if (text == null) emptyList<String>() else listOf(text))
          }
        }
    }

    // Overwrites the save with already-merged text. Resolves true on success.
    AsyncFunction("writeSave") { name: String, data: String, description: String, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      val client = PlayGames.getSnapshotsClient(act)
      client.open(name, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
        .addOnCompleteListener { t ->
          if (!t.isSuccessful) return@addOnCompleteListener promise.resolve(false)
          val res = t.result
          val snap = if (res.isConflict) res.conflict!!.snapshot else res.data
          if (snap == null) return@addOnCompleteListener promise.resolve(false)
          val write: (Snapshot) -> Unit = { target ->
            target.snapshotContents.writeBytes(data.toByteArray(Charsets.UTF_8))
            val change = SnapshotMetadataChange.Builder().setDescription(description).build()
            client.commitAndClose(target, change).addOnCompleteListener { c -> promise.resolve(c.isSuccessful) }
          }
          if (res.isConflict) {
            client.resolveConflict(res.conflict!!.conflictId, snap).addOnCompleteListener { r ->
              val resolved = if (r.isSuccessful && !r.result.isConflict) r.result.data else null
              if (resolved == null) promise.resolve(false) else write(resolved)
            }
          } else {
            write(snap)
          }
        }
    }

    // The player's place on a board: { rank, total } for the public collection
    // in the given span, or null if Play doesn't know it (not signed in, no
    // score yet, offline). Forces a reload so a score just submitted counts.
    AsyncFunction("playerStanding") { leaderboardId: String, span: String, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(null)
      PlayGames.getLeaderboardsClient(act).loadLeaderboardMetadata(leaderboardId, true)
        .addOnCompleteListener { t ->
          if (!t.isSuccessful) return@addOnCompleteListener promise.resolve(null)
          val board = t.result.get() ?: return@addOnCompleteListener promise.resolve(null)
          val v = board.variants.firstOrNull {
            it.timeSpan == spanOf(span) && it.collection == LeaderboardVariant.COLLECTION_PUBLIC
          }
          if (v == null || !v.hasPlayerInfo() || v.numScores <= 0L || v.playerRank <= 0L) {
            promise.resolve(null)
          } else {
            promise.resolve(mapOf("rank" to v.playerRank.toDouble(), "total" to v.numScores.toDouble()))
          }
        }
    }

    // Top scores as [{ rank, name, score, me }]. Empty list on any failure.
    AsyncFunction("loadTopScores") { leaderboardId: String, span: String, max: Int, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(emptyList<Map<String, Any>>())
      PlayGames.getPlayersClient(act).currentPlayerId.addOnCompleteListener { pt ->
        val myId = if (pt.isSuccessful) pt.result else null
        val client: LeaderboardsClient = PlayGames.getLeaderboardsClient(act)
        // forceReload = true: without it Play serves its cached copy of the board,
        // which can lag a run that was just posted by hours.
        client.loadTopScores(leaderboardId, spanOf(span), LeaderboardVariant.COLLECTION_PUBLIC, max.coerceIn(1, 25), true)
          .addOnCompleteListener { t ->
            if (!t.isSuccessful) return@addOnCompleteListener promise.resolve(emptyList<Map<String, Any>>())
            val out = rowsOf(t.result.get()?.scores, myId)
            promise.resolve(out)
          }
      }
    }

    // 1.0: scores of the player's Play Games friends. Resolves { status, scores }:
    // "ok" with rows, "consent" when the player hasn't let Rush see their friends list yet,
    // "error" otherwise. Never rejects.
    AsyncFunction("loadFriendsScores") { leaderboardId: String, span: String, max: Int, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(mapOf("status" to "error", "scores" to emptyList<Map<String, Any>>()))
      PlayGames.getPlayersClient(act).currentPlayerId.addOnCompleteListener { pt ->
        val myId = if (pt.isSuccessful) pt.result else null
        PlayGames.getLeaderboardsClient(act)
          .loadTopScores(leaderboardId, spanOf(span), COLLECTION_FRIENDS, max.coerceIn(1, 25), true)
          .addOnCompleteListener { t ->
            if (t.isSuccessful) {
              promise.resolve(mapOf("status" to "ok", "scores" to rowsOf(t.result.get()?.scores, myId)))
            } else {
              val e = t.exception
              if (e is FriendsResolutionRequiredException) {
                promise.resolve(mapOf("status" to "consent", "scores" to emptyList<Map<String, Any>>()))
              } else {
                Log.w(TAG, "loadFriendsScores failed", e)
                promise.resolve(mapOf("status" to "error", "scores" to emptyList<Map<String, Any>>()))
              }
            }
          }
      }
    }

    // 1.0: ask once to see the player's friends list (Google's own consent screen).
    // Resolves true if the list is already visible or the consent screen was opened.
    AsyncFunction("askFriendsConsent") { promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      PlayGames.getPlayersClient(act).loadFriends(10, false).addOnCompleteListener { t ->
        if (t.isSuccessful) {
          t.result.get()?.release()
          return@addOnCompleteListener promise.resolve(true)
        }
        val e = t.exception
        if (e is FriendsResolutionRequiredException) {
          try {
            act.startIntentSenderForResult(e.resolution.intentSender, RC_FRIENDS_CONSENT, null, 0, 0, 0, null)
            promise.resolve(true)
          } catch (x: Exception) {
            Log.w(TAG, "askFriendsConsent: could not open the consent screen", x)
            promise.resolve(false)
          }
        } else {
          Log.w(TAG, "askFriendsConsent failed", e)
          promise.resolve(false)
        }
      }
    }

    // 1.0: another player's Play Games profile, where you can compare and send a friend invite.
    AsyncFunction("showProfile") { playerId: String, promise: Promise ->
      val act = activity ?: return@AsyncFunction promise.resolve(false)
      if (playerId.isEmpty()) return@AsyncFunction promise.resolve(false)
      PlayGames.getPlayersClient(act).getCompareProfileIntent(playerId).addOnCompleteListener { t ->
        promise.resolve(if (t.isSuccessful) launch(act, t.result, RC_PROFILE, "showProfile") else false)
      }
    }
  }
}
