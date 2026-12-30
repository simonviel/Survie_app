package app.survie.horsligne

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Envoi régulier de la position. Le service garde l'app et la radio en vie, l'alarme réveille le téléphone,
 * et la page web fait le travail : relever le GPS, puis écrire par MeshCore (src/lib/position.ts).
 */
class PositionService : Service() {
    companion object {
        private const val CANAL = "position"
        private const val CANAL_ARRET = "position_arret"
        private const val ID = 5
        private const val ID_ARRET = 9
        const val TIC = "app.survie.horsligne.POSITION"

        @Volatile var actif = false
            private set
        @Volatile var surTic: (() -> Unit)? = null
        private var verrou: PowerManager.WakeLock? = null

        private fun memoire(c: Context) = c.getSharedPreferences("position", Context.MODE_PRIVATE)
        /** Vrai tant que la personne n'a pas arrêté elle-même. */
        fun voulu(c: Context) = memoire(c).getInt("minutes", 0) > 0

        fun demarrer(c: Context, minutes: Int, dans: Int, texte: String) {
            memoire(c).edit().putInt("minutes", minutes).putInt("dans", dans).putString("texte", texte).apply()
            c.getSystemService(NotificationManager::class.java).cancel(ID_ARRET)
            c.startForegroundService(Intent(c, PositionService::class.java))
        }
        fun arreter(c: Context) {
            memoire(c).edit().clear().apply()
            c.getSystemService(AlarmManager::class.java).cancel(alarme(c))
            c.stopService(Intent(c, PositionService::class.java))
            relacher()
        }

        private fun alarme(c: Context) = PendingIntent.getBroadcast(c, 5, Intent(c, PositionAlarme::class.java).setAction(TIC), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        /** `dans` : minutes avant le prochain réveil. */
        fun programmer(c: Context, dans: Int = memoire(c).getInt("minutes", 0)) {
            val m = if (voulu(c)) dans.coerceAtLeast(1) else 0
            // À quelques minutes près : pas besoin de l'autorisation des alarmes exactes.
            if (m > 0) c.getSystemService(AlarmManager::class.java).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + m * 60_000L, alarme(c))
        }

        /** Empêche le téléphone de se rendormir avant la fin de l'envoi. Se relâche seul après 4 minutes. */
        @Synchronized fun retenir(c: Context) {
            if (verrou?.isHeld == true) return
            verrou = c.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "survie:position").apply { setReferenceCounted(false); acquire(4 * 60_000L) }
        }
        @Synchronized fun relacher() { verrou?.let { if (it.isHeld) it.release() }; verrou = null }

        private fun ouvrir(c: Context) = PendingIntent.getActivity(c, 5, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        private fun note(c: Context): Notification = NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Tes proches reçoivent tes nouvelles").setContentText(memoire(c).getString("texte", "")).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(ouvrir(c)).build()
        fun dire(c: Context, texte: String) {
            if (!actif) return
            memoire(c).edit().putString("texte", texte).apply()
            c.getSystemService(NotificationManager::class.java).notify(ID, note(c))
        }
        /** Un partage qui s'arrête sans rien dire serait pire que pas de partage. */
        fun avertirArret(c: Context) {
            val n = c.getSystemService(NotificationManager::class.java)
            n.createNotificationChannel(NotificationChannel(CANAL_ARRET, "Nouvelles aux proches arrêtées", NotificationManager.IMPORTANCE_HIGH))
            n.notify(ID_ARRET, NotificationCompat.Builder(c, CANAL_ARRET).setSmallIcon(R.drawable.ic_notification).setContentTitle(titreAvis("tes nouvelles ne partent plus"))
                .setContentText("Touche pour ouvrir Survie : l’envoi reprend tout seul.").setAutoCancel(true).setContentIntent(ouvrir(c)).build())
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Appelé aussi quand l'intervalle change : l'alarme repart à neuf.
        if (actif) { getSystemService(NotificationManager::class.java).notify(ID, note(this)); programmer(this, memoire(this).getInt("dans", 1)) }
        return START_NOT_STICKY
    }

    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CANAL, "Nouvelles aux proches", NotificationManager.IMPORTANCE_LOW))
        // Sans la permission de position, on peut encore envoyer son état.
        val gps = ContextCompat.checkSelfPermission(this, android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        try {
            ServiceCompat.startForeground(this, ID, note(this), (if (gps) ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0) or ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
            actif = true
        } catch (_: RuntimeException) {
            // Permission retirée, ou démarrage refusé depuis l'arrière-plan.
            avertirArret(this); stopSelf()
        }
    }

    /** App balayée hors des applications récentes : la page qui envoie n'existe plus. */
    override fun onTaskRemoved(rootIntent: Intent?) { avertirArret(this); stopSelf() }

    override fun onDestroy() {
        actif = false
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}

class PositionAlarme : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (!PositionService.voulu(c)) return
        val tic = PositionService.surTic
        if (i.action != PositionService.TIC || !PositionService.actif || tic == null) return PositionService.avertirArret(c)
        PositionService.retenir(c)
        PositionService.programmer(c)
        tic()
    }
}

@CapacitorPlugin(name = "Position")
class PositionPlugin : Plugin() {
    override fun load() { PositionService.surTic = { notifyListeners("tic", JSObject()) } }
    override fun handleOnDestroy() { PositionService.surTic = null }

    @PluginMethod
    fun demarrer(call: PluginCall) {
        val m = call.getInt("minutes") ?: 0
        if (m < 15) return call.reject("Intervalle trop court.")
        PositionService.demarrer(context, m, call.getInt("dans") ?: m, call.getString("texte") ?: "")
        call.resolve()
    }
    @PluginMethod
    fun arreter(call: PluginCall) { PositionService.arreter(context); call.resolve() }
    @PluginMethod
    fun retenir(call: PluginCall) { PositionService.retenir(context); call.resolve() }
    /** Fin d'un envoi : dit le résultat dans l'avis, règle le prochain réveil et laisse le téléphone dormir. */
    @PluginMethod
    fun fini(call: PluginCall) { PositionService.dire(context, call.getString("texte") ?: ""); call.getInt("dans")?.let { PositionService.programmer(context, it) }; PositionService.relacher(); call.resolve() }
}
