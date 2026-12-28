package app.survie.horsligne

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors
import org.json.JSONObject

/**
 * Mise à jour de l'app depuis la branche « apk » de son dépôt GitHub : version.json et le fichier qu'il nomme.
 * Android refuse de lui-même un fichier signé avec une autre clé que celle de l'app installée.
 */
@CapacitorPlugin(name = "MiseAJour")
class MiseAJourPlugin : Plugin() {
    private val fil = Executors.newSingleThreadExecutor()
    private var enCours: PluginCall? = null
    private val base get() = "https://raw.githubusercontent.com/${BuildConfig.DEPOT}/apk"

    private val retour = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            when (val s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
                PackageInstaller.STATUS_PENDING_USER_ACTION -> IntentCompat.getParcelableExtra(i, Intent.EXTRA_INTENT, Intent::class.java)?.let { activity.startActivity(it) }
                PackageInstaller.STATUS_SUCCESS -> finir(null)
                PackageInstaller.STATUS_FAILURE_ABORTED -> finir("Mise à jour annulée.")
                PackageInstaller.STATUS_FAILURE_STORAGE -> finir("Pas assez d’espace sur le téléphone.")
                else -> finir("Android a refusé la mise à jour (code $s).")
            }
        }
    }

    override fun load() {
        ContextCompat.registerReceiver(context, retour, IntentFilter(ACTION), ContextCompat.RECEIVER_NOT_EXPORTED)
    }
    override fun handleOnDestroy() { context.unregisterReceiver(retour); fil.shutdown() }

    private fun finir(erreur: String?) { enCours?.let { if (erreur == null) it.resolve() else it.reject(erreur) }; enCours = null }

    @PluginMethod
    fun verifier(call: PluginCall) {
        if (BuildConfig.DEPOT.isEmpty()) { call.resolve(JSObject().put("offerte", false).put("actuelle", BuildConfig.VERSION_NAME)); return }
        fil.execute {
            try {
                val v = JSONObject(ouvrir("$base/version.json").use { it.inputStream.bufferedReader().readText() })
                call.resolve(JSObject().put("actuelle", BuildConfig.VERSION_NAME).put("offerte", v.getInt("code") > BuildConfig.VERSION_CODE).put("nom", v.getString("nom")).put("notes", v.optString("notes")).put("mo", v.optInt("mo")))
            } catch (e: Exception) { call.reject(message(e)) }
        }
    }

    @PluginMethod
    fun installer(call: PluginCall) {
        if (!context.packageManager.canRequestPackageInstalls()) {
            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")))
            call.reject("Autorise Survie à installer des apps, reviens ici, puis touche encore le bouton.")
            return
        }
        fil.execute {
            val i = context.packageManager.packageInstaller
            var id = -1
            try {
                val v = JSONObject(ouvrir("$base/version.json").use { it.inputStream.bufferedReader().readText() })
                check(v.getInt("code") > BuildConfig.VERSION_CODE) { "Tu as déjà la dernière version." }
                val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
                    setAppPackageName(context.packageName)
                    // Dès que l'app s'est installée elle-même une fois, Android 12 et plus peut sauter la confirmation.
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
                }
                id = i.createSession(p)
                i.openSession(id).use { s ->
                    val m = MessageDigest.getInstance("SHA-256")
                    val fichier = v.getString("fichier")
                    check(fichier.matches(Regex("[\\w.-]+\\.apk"))) { "Mise à jour mal publiée." }
                    ouvrir("$base/$fichier").use { h ->
                        val total = h.contentLengthLong
                        var recus = 0L; var pct = -1
                        s.openWrite("survie.apk", 0, total).use { o ->
                            val b = ByteArray(1 shl 16)
                            while (true) {
                                val n = h.inputStream.read(b); if (n < 0) break
                                o.write(b, 0, n); m.update(b, 0, n); recus += n
                                val x = if (total > 0) (recus * 100 / total).toInt() else 0
                                if (x != pct) { pct = x; notifyListeners("avance", JSObject().put("pct", x)) }
                            }
                            s.fsync(o)
                        }
                    }
                    check(m.digest().joinToString("") { "%02x".format(it) } == v.getString("sha256")) { "Le fichier reçu est abîmé. Réessaie." }
                    enCours = call
                    val drapeaux = PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
                    s.commit(PendingIntent.getBroadcast(context, id, Intent(ACTION).setPackage(context.packageName), drapeaux).intentSender)
                }
            } catch (e: Exception) {
                if (id >= 0) try { i.abandonSession(id) } catch (_: Exception) { }
                enCours = null
                call.reject(message(e))
            }
        }
    }

    private fun message(e: Exception) = when (e) {
        is IllegalStateException -> e.message ?: "Mise à jour impossible."
        is IOException -> "Pas de réseau, ou GitHub ne répond pas."
        else -> "Mise à jour impossible : ${e.message}"
    }

    private fun ouvrir(url: String): HttpURLConnection = (URL(url).openConnection() as HttpURLConnection).apply {
        connectTimeout = 15000; readTimeout = 30000
        if (responseCode != 200) { disconnect(); throw IOException("HTTP $responseCode") }
    }
    private inline fun <T> HttpURLConnection.use(f: (HttpURLConnection) -> T): T = try { f(this) } finally { disconnect() }

    private companion object { const val ACTION = "app.survie.horsligne.MISE_A_JOUR" }
}
