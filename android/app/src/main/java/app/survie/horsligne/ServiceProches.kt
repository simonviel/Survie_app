package app.survie.horsligne

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ProcessLifecycleOwner
import com.bitchat.android.model.BitchatMessage
import com.bitchat.android.services.AppStateStore

/** Garde le réseau Bluetooth de proximité en marche quand l'app est en arrière-plan. */
class ServiceProches : Service() {
    companion object {
        private const val CANAL_ACTIF = "proches"
        private const val CANAL_MESSAGES = "messages_proches"
        private const val ID_ACTIF = 1

        fun demarrer(c: Context) { c.startForegroundService(Intent(c, ServiceProches::class.java)) }
        fun arreter(c: Context) { c.stopService(Intent(c, ServiceProches::class.java)) }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannels(
            listOf(
                NotificationChannel(CANAL_ACTIF, "Réseau de proximité actif", NotificationManager.IMPORTANCE_LOW),
                NotificationChannel(CANAL_MESSAGES, "Messages des proches", NotificationManager.IMPORTANCE_HIGH)
            )
        )
        try {
            ServiceCompat.startForeground(this, ID_ACTIF, actif(), ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
        } catch (_: RuntimeException) {
            // Android refuse un démarrage depuis l'arrière-plan ou sans permission Bluetooth.
            stopSelf()
            return
        }
        val mesh = ServiceMesh.getOrCreate(applicationContext)
        mesh.onPrivateMessage = ::annoncer
        mesh.startServices()
        if (!mesh.isRunning()) stopSelf()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    override fun onDestroy() {
        ServiceMesh.peek()?.apply { onPrivateMessage = null; stopServices() }
        AppStateStore.setPeers(emptyList())
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }

    private fun ouvrir(): PendingIntent = PendingIntent.getActivity(
        this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    private fun actif(): Notification = NotificationCompat.Builder(this, CANAL_ACTIF)
        .setSmallIcon(R.drawable.ic_notification)
        .setContentTitle("Messages de proximité actifs")
        .setContentText("Le Bluetooth cherche les gens autour de toi.")
        .setOngoing(true)
        .setContentIntent(ouvrir())
        .build()

    private fun annoncer(m: BitchatMessage) {
        if (m.isAppNotice || ProcessLifecycleOwner.get().lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED)) return
        val n = NotificationCompat.Builder(this, CANAL_MESSAGES)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(titreAvis(m.sender))
            .setContentText(m.content)
            .setAutoCancel(true)
            .setContentIntent(ouvrir())
            .build()
        try {
            getSystemService(NotificationManager::class.java).notify(m.senderPeerID.hashCode(), n)
        } catch (_: SecurityException) { /* notifications refusées */ }
    }
}
