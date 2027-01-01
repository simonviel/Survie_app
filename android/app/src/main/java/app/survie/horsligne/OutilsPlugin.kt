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
import android.media.AudioAttributes
import android.speech.tts.TextToSpeech
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.Locale

/** Avis à heure dite, un par sujet : 6 demi-tour, 7 rendez-vous radio, 100 et plus un proche. */
class AvisOutils : BroadcastReceiver() {
    companion object {
        private const val CANAL = "outils"
        private const val CANAL_DETRESSE = "detresse"
        private fun attente(c: Context, id: Int, i: Intent) = PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        fun programmer(c: Context, id: Int, quand: Long, titre: String, texte: String, alarme: Boolean = false) {
            // Une nouvelle qui arrive n'attend pas l'alarme, qu'Android peut retarder.
            if (quand > 0 && quand <= System.currentTimeMillis()) { c.sendBroadcast(Intent(c, AvisOutils::class.java).putExtra("id", id).putExtra("titre", titre).putExtra("texte", texte).putExtra("alarme", alarme)); return }
            val am = c.getSystemService(AlarmManager::class.java)
            val p = attente(c, id, Intent(c, AvisOutils::class.java).putExtra("id", id).putExtra("titre", titre).putExtra("texte", texte).putExtra("alarme", alarme))
            if (quand > 0) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, p) else am.cancel(p)
        }
    }

    override fun onReceive(c: Context, i: Intent) {
        val n = c.getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CANAL, "Avis des outils", NotificationManager.IMPORTANCE_HIGH).apply { enableVibration(true); vibrationPattern = longArrayOf(0, 600, 300, 600, 300, 600) })
        val alarme = i.getBooleanExtra("alarme", false)
        // Le son d'un réveille-matin passe même quand la sonnerie est coupée.
        if (alarme) n.createNotificationChannel(NotificationChannel(CANAL_DETRESSE, "Détresse d’un proche", NotificationManager.IMPORTANCE_HIGH).apply {
            enableVibration(true); vibrationPattern = longArrayOf(0, 800, 200, 800, 200, 800, 200, 800)
            setSound(android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
        })
        val ouvrir = PendingIntent.getActivity(c, 6, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        n.notify(i.getIntExtra("id", 6), NotificationCompat.Builder(c, if (alarme) CANAL_DETRESSE else CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle(titreAvis(i.getStringExtra("titre"))).setContentText(i.getStringExtra("texte"))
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
        AvisOutils.programmer(context, call.getInt("id") ?: 6, call.getLong("quand") ?: 0, call.getString("titre").orEmpty(), call.getString("texte").orEmpty(), call.getBoolean("alarme") == true)
        call.resolve()
    }

    private var voix: TextToSpeech? = null
    private var voixPrete: Boolean? = null
    private val enAttente = mutableListOf<PluginCall>()

    /** Lit une phrase avec la voix française du téléphone. « oui » est faux s'il n'en a pas : l'appelant fait sonner. */
    @PluginMethod
    fun dire(call: PluginCall) {
        activity.runOnUiThread {
            if (voixPrete != null) { parler(call); return@runOnUiThread }
            enAttente.add(call)
            if (voix == null) voix = TextToSpeech(context) { etat -> activity.runOnUiThread {
                voixPrete = etat == TextToSpeech.SUCCESS && choisirVoix()
                enAttente.forEach { parler(it) }
                enAttente.clear()
            } }
        }
    }
    /** Une voix française déjà sur le téléphone, jamais une voix qui passe par Internet. */
    private fun choisirVoix(): Boolean {
        val v = voix ?: return false
        val sur = try { v.voices.orEmpty().filter { it.locale.language == "fr" && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features } } catch (_: Exception) { emptyList() }
        val ok = sur.maxByOrNull { (if (it.locale.country == "CA") 1000 else 0) + it.quality }?.let { v.setVoice(it) == TextToSpeech.SUCCESS }
            ?: (v.setLanguage(Locale.CANADA_FRENCH) >= TextToSpeech.LANG_AVAILABLE)
        v.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
        return ok
    }
    private fun parler(call: PluginCall) {
        val oui = voixPrete == true && voix?.speak(call.getString("texte").orEmpty(), TextToSpeech.QUEUE_FLUSH, null, "guidage") == TextToSpeech.SUCCESS
        call.resolve(JSObject().put("oui", oui))
    }

    /** Garde l'écran allumé pendant le guidage. */
    @PluginMethod
    fun veiller(call: PluginCall) {
        val oui = call.getBoolean("oui") ?: false
        activity.runOnUiThread {
            if (oui) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            call.resolve()
        }
    }

    override fun handleOnDestroy() {
        voix?.shutdown(); voix = null; voixPrete = null
        tour++
        allumee?.let { try { appareil.setTorchMode(it, false) } catch (_: Exception) { } }
    }
}
