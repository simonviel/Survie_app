package app.survie.horsligne

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import androidx.core.app.NotificationCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Avis à heure dite, un par sujet : 6 demi-tour, 7 rendez-vous radio, 100 et plus un proche. */
class AvisOutils : BroadcastReceiver() {
    companion object {
        private const val CANAL = "outils"
        private fun attente(c: Context, id: Int, i: Intent) = PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        fun programmer(c: Context, id: Int, quand: Long, titre: String, texte: String) {
            // Une nouvelle qui arrive n'attend pas l'alarme, qu'Android peut retarder.
            if (quand > 0 && quand <= System.currentTimeMillis()) { c.sendBroadcast(Intent(c, AvisOutils::class.java).putExtra("id", id).putExtra("titre", titre).putExtra("texte", texte)); return }
            val am = c.getSystemService(AlarmManager::class.java)
            val p = attente(c, id, Intent(c, AvisOutils::class.java).putExtra("id", id).putExtra("titre", titre).putExtra("texte", texte))
            if (quand > 0) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, p) else am.cancel(p)
        }
    }

    override fun onReceive(c: Context, i: Intent) {
        val n = c.getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CANAL, "Avis des outils", NotificationManager.IMPORTANCE_HIGH).apply { enableVibration(true); vibrationPattern = longArrayOf(0, 600, 300, 600, 300, 600) })
        val ouvrir = PendingIntent.getActivity(c, 6, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        n.notify(i.getIntExtra("id", 6), NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle(i.getStringExtra("titre")).setContentText(i.getStringExtra("texte"))
            .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_ALARM).setAutoCancel(true).setContentIntent(ouvrir).build())
    }
}

@CapacitorPlugin(name = "Outils")
class OutilsPlugin : Plugin() {
    @Volatile private var tour = 0
    private var allumee: String? = null
    private val appareil by lazy { context.getSystemService(CameraManager::class.java) }
    /** La lampe s'allume sans demander l'appareil photo. */
    private fun flash(): String? = try { appareil.cameraIdList.firstOrNull { appareil.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true } } catch (_: Exception) { null }

    @PluginMethod
    fun lampe(call: PluginCall) {
        val mode = call.getString("mode") ?: "non"
        val moi = ++tour
        val id = allumee ?: flash() ?: return call.resolve(JSObject().put("oui", false))
        try { appareil.setTorchMode(id, mode != "non") } catch (_: Exception) { return call.resolve(JSObject().put("oui", false)) }
        allumee = if (mode == "non") null else id
        if (mode == "sos") Thread {
            val sos = intArrayOf(1, 1, 1, 1, 1, 3, 3, 1, 3, 1, 3, 3, 1, 1, 1, 1, 1, 7)
            var i = 0
            try {
                while (tour == moi) {
                    appareil.setTorchMode(id, i % 2 == 0)
                    Thread.sleep(sos[i] * 200L)
                    i = (i + 1) % sos.size
                }
            } catch (_: Exception) { }
        }.start()
        call.resolve(JSObject().put("oui", true))
    }

    @PluginMethod
    fun avis(call: PluginCall) {
        AvisOutils.programmer(context, call.getInt("id") ?: 6, call.getLong("quand") ?: 0, call.getString("titre").orEmpty(), call.getString("texte").orEmpty())
        call.resolve()
    }

    override fun handleOnDestroy() {
        tour++
        allumee?.let { try { appareil.setTorchMode(it, false) } catch (_: Exception) { } }
    }
}
