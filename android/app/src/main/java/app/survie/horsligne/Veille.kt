package app.survie.horsligne

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Garde Survie et sa radio en vie, écran éteint. Avec `reveil`, le téléphone ne dort pas et la page est prévenue
 * chaque minute : c'est elle qui renvoie l'alerte ou interroge les relais (src/lib/veille.ts).
 */
class VeilleService : Service(), LocationListener {
    companion object {
        private const val CANAL = "veille"
        private const val CANAL_ARRET = "veille_arret"
        private const val ID = 12
        private const val ID_ARRET = 13
        private const val MINUTE = 60_000L
        @Volatile var surTic: ((Location?) -> Unit)? = null

        fun demarrer(c: Context, texte: String, reveil: Boolean, gps: Boolean) {
            c.getSystemService(NotificationManager::class.java).cancel(ID_ARRET)
            c.startForegroundService(Intent(c, VeilleService::class.java).putExtra("texte", texte).putExtra("reveil", reveil).putExtra("gps", gps))
        }
        @Volatile private var actif = false
        private fun ouvrir(c: Context) = PendingIntent.getActivity(c, 12, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        /** S'arrêter sans rien dire serait pire que de ne pas avoir commencé. */
        private fun avertir(c: Context) {
            val n = c.getSystemService(NotificationManager::class.java)
            n.createNotificationChannel(NotificationChannel(CANAL_ARRET, "Radio plus écoutée", NotificationManager.IMPORTANCE_HIGH))
            n.notify(ID_ARRET, NotificationCompat.Builder(c, CANAL_ARRET).setSmallIcon(R.drawable.ic_notification).setContentTitle(titreAvis("la radio n’est plus écoutée"))
                .setContentText("Touche pour ouvrir : les envois et l’écoute reprennent.").setAutoCancel(true).setContentIntent(ouvrir(c)).build())
        }
        /** La page a disparu : sans elle, le service ne sert plus à rien. */
        fun perdu(c: Context) { if (actif) { avertir(c); arreter(c) } }
        fun arreter(c: Context) { c.stopService(Intent(c, VeilleService::class.java)) }
    }

    private val main = Handler(Looper.getMainLooper())
    private var verrou: PowerManager.WakeLock? = null
    private var position: Location? = null
    private var ecouteGps = false
    private val tour = object : Runnable { override fun run() { surTic?.invoke(position); main.postDelayed(this, MINUTE) } }

    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val texte = intent?.getStringExtra("texte").orEmpty()
        val reveil = intent?.getBooleanExtra("reveil", false) == true
        val permis = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val gps = permis && intent?.getBooleanExtra("gps", false) == true
        val n = getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CANAL, "Radio gardée en marche", NotificationManager.IMPORTANCE_LOW))
        val note = NotificationCompat.Builder(this, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle("Survie reste en marche").setContentText(texte)
            .setOngoing(true).setOnlyAlertOnce(true).setContentIntent(ouvrir(this)).build()
        try {
            ServiceCompat.startForeground(this, ID, note, (if (gps) ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0) or ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
        } catch (_: RuntimeException) {
            // Permission retirée, ou démarrage refusé depuis l'arrière-plan.
            avertir(this); stopSelf(); return START_NOT_STICKY
        }
        actif = true
        main.removeCallbacks(tour)
        if (reveil) {
            if (verrou == null) verrou = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "survie:veille").apply { setReferenceCounted(false); acquire() }
            main.postDelayed(tour, MINUTE)
        } else relacher()
        if (gps != ecouteGps) {
            val lm = getSystemService(LocationManager::class.java)
            try { if (gps) lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 20_000L, 0f, this, mainLooper) else lm.removeUpdates(this); ecouteGps = gps } catch (_: RuntimeException) { /* téléphone sans GPS */ }
        }
        return START_NOT_STICKY
    }

    override fun onLocationChanged(l: Location) { position = l }
    override fun onProviderDisabled(provider: String) {}
    override fun onProviderEnabled(provider: String) {}

    private fun relacher() { verrou?.let { if (it.isHeld) it.release() }; verrou = null }
    override fun onTaskRemoved(rootIntent: Intent?) { avertir(this); stopSelf() }
    override fun onDestroy() {
        actif = false
        main.removeCallbacks(tour); relacher()
        if (ecouteGps) getSystemService(LocationManager::class.java).removeUpdates(this)
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}

@CapacitorPlugin(name = "Veille")
class VeillePlugin : Plugin() {
    override fun load() {
        VeilleService.surTic = { l -> notifyListeners("tic", JSObject().apply { if (l != null) { put("lat", l.latitude); put("lon", l.longitude); put("precision", l.accuracy.toDouble()); put("temps", l.time) } }) }
    }
    override fun handleOnDestroy() { VeilleService.surTic = null; VeilleService.perdu(context) }

    @PluginMethod
    fun demarrer(call: PluginCall) {
        try { VeilleService.demarrer(context, call.getString("texte").orEmpty(), call.getBoolean("reveil") == true, call.getBoolean("gps") == true); call.resolve() } catch (e: RuntimeException) { call.reject(e.message ?: "refusé") }
    }
    @PluginMethod
    fun arreter(call: PluginCall) { VeilleService.arreter(context); call.resolve() }
}
