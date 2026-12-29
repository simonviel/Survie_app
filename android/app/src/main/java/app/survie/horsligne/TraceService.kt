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
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import java.io.File
import java.util.Locale

/** Enregistre le trajet même quand l'écran est éteint. Chaque point est écrit tout de suite : une pile à plat n'efface rien. */
class TraceService : Service(), LocationListener {
    companion object {
        private const val CANAL = "trajet"
        private const val ID = 3
        /** Un point aux 10 secondes, si on a bougé de 10 mètres. */
        private const val PERIODE = 10_000L
        private const val PAS = 10f
        private const val PRECISION_MAX = 40f

        @Volatile var actif = false
            private set

        /** En mission, la page est prévenue une fois par minute, même écran éteint (src/ui/mission.ts). */
        @Volatile var suivre = false
        @Volatile var surPoint: ((Location) -> Unit)? = null

        fun fichier(c: Context) = File(c.filesDir, "trajet.csv")
        fun demarrer(c: Context) { c.startForegroundService(Intent(c, TraceService::class.java)) }
        fun arreter(c: Context) { c.stopService(Intent(c, TraceService::class.java)) }
    }

    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    override fun onCreate() {
        super.onCreate()
        val n = getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CANAL, "Trajet en cours", NotificationManager.IMPORTANCE_LOW))
        val ouvrir = PendingIntent.getActivity(this, 2, Intent(this, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val note = NotificationCompat.Builder(this, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle("Trajet enregistré")
            .setContentText("Le GPS note ton chemin. Ouvre Survie pour l’arrêter.").setOngoing(true).setContentIntent(ouvrir).build()
        try {
            ServiceCompat.startForeground(this, ID, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) { stopSelf(); return }
            getSystemService(LocationManager::class.java).requestLocationUpdates(LocationManager.GPS_PROVIDER, PERIODE, 0f, this, mainLooper)
            actif = true
        } catch (_: RuntimeException) {
            // Android refuse de repartir depuis l'arrière-plan : le trajet déjà noté reste, l'app offre de reprendre.
            stopSelf()
        }
    }

    private var note: Location? = null
    private var dit = 0L

    override fun onLocationChanged(l: Location) {
        if (l.hasAccuracy() && l.accuracy > PRECISION_MAX) return
        prevenir(l)
        note?.let { if (it.distanceTo(l) < PAS) return }
        note = l
        try { fichier(this).appendText(String.format(Locale.ROOT, "%d,%.6f,%.6f\n", l.time, l.latitude, l.longitude)) } catch (_: java.io.IOException) { /* mémoire pleine */ }
    }
    /** Quelques secondes éveillé : le temps que la page lise la position et parle à la radio. */
    private fun prevenir(l: Location) {
        val f = surPoint
        if (!suivre || f == null || l.elapsedRealtimeNanos - dit < 60_000_000_000L) return
        dit = l.elapsedRealtimeNanos
        getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "survie:mission").acquire(15_000L)
        f(l)
    }
    override fun onProviderDisabled(provider: String) {}
    override fun onProviderEnabled(provider: String) {}

    override fun onDestroy() {
        actif = false
        getSystemService(LocationManager::class.java).removeUpdates(this)
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}
