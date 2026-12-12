package app.checkpoint.rush.playgames

import android.app.Application
import android.content.Context
import com.google.android.gms.games.PlayGamesSdk
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

// Google asks for PlayGamesSdk.initialize() in Application.onCreate, so the
// game signs the player in automatically at launch. Expo autolinking picks up
// this Package and calls its lifecycle listener at app start.
object PlayGamesInit {
  @Volatile private var done = false

  fun ensure(context: Context) {
    if (done) return
    synchronized(this) {
      if (done) return
      PlayGamesSdk.initialize(context.applicationContext)
      done = true
    }
  }
}

class PlayGamesPackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
    listOf(object : ApplicationLifecycleListener {
      override fun onCreate(application: Application) {
        PlayGamesInit.ensure(application)
      }
    })
}
