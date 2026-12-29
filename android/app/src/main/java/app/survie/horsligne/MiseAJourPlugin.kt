package app.survie.horsligne

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ProcessLifecycleOwner
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import org.json.JSONObject

/** Mise à jour de l'app depuis la branche « apk » de son dépôt GitHub : version.json et le fichier qu'il nomme. */
@CapacitorPlugin(name = "MiseAJour")
class MiseAJourPlugin : Plugin() {
    private val fil = Executors.newSingleThreadExecutor()
    private val attente = Handler(Looper.getMainLooper())
    private var enCours: PluginCall? = null
    /** Session d'installation déjà téléchargée et vérifiée, et sa version. Gardée d'une ouverture à l'autre : 51 Mo ne se paient qu'une fois. */
    private val notes get() = context.getSharedPreferences("mise-a-jour", Context.MODE_PRIVATE)
    private var prete: Int?
        get() = notes.getInt("session", 0).takeIf { it != 0 && notes.getInt("code", 0) > BuildConfig.VERSION_CODE && Installeur.existe(context, it) }
        set(v) { notes.edit().apply { if (v == null) clear() else putInt("session", v) }.commit() }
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
        ContextCompat.registerReceiver(context, retour, IntentFilter(Installeur.ACTION), ContextCompat.RECEIVER_NOT_EXPORTED)
        fil.execute { Installeur.nettoyer(context, prete) }
    }
    override fun handleOnResume() { attente.removeCallbacksAndMessages(null) }
    override fun handleOnDestroy() { attente.removeCallbacksAndMessages(null); context.unregisterReceiver(retour); fil.shutdown() }

    private fun finir(erreur: String?) { prete = null; enCours?.let { if (erreur == null) it.resolve() else it.reject(erreur) }; enCours = null }

    @PluginMethod
    fun verifier(call: PluginCall) {
        val r = JSObject().put("actuelle", BuildConfig.VERSION_NAME).put("offerte", false)
        if (BuildConfig.DEPOT.isEmpty()) { call.resolve(r); return }
        fil.execute {
            try {
                val v = version()
                if (v.getInt("code") > BuildConfig.VERSION_CODE) {
                    val reseau = context.getSystemService(ConnectivityManager::class.java)
                    val ici = reseau.getNetworkCapabilities(reseau.activeNetwork)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_ROAMING) ?: true
                    r.put("offerte", true).put("nom", v.getString("nom")).put("notes", v.optString("notes")).put("mo", v.optInt("mo"))
                        .put("silencieux", Installeur.silencieux(context)).put("mesure", reseau.isActiveNetworkMetered).put("itinerance", !ici)
                        .put("prete", prete != null && notes.getInt("code", 0) == v.getInt("code"))
                }
                call.resolve(r)
            } catch (e: Exception) { call.reject(message(e)) }
        }
    }

    /** Télécharge sans installer. */
    @PluginMethod
    fun preparer(call: PluginCall) {
        fil.execute { try { telecharger(); call.resolve() } catch (e: Exception) { call.reject(message(e)) } }
    }

    /** La page vient d'être cachée : si l'app est vraiment quittée, la version déjà téléchargée la remplace. */
    @PluginMethod
    fun auRepos(call: PluginCall) {
        attente.postDelayed({
            val id = prete
            if (id != null && !ProcessLifecycleOwner.get().lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED) && Installeur.silencieux(context)) {
                try { Installeur.lancer(context, id) } catch (_: Exception) { prete = null }
            }
        }, 3000)
        call.resolve()
    }

    @PluginMethod
    fun installer(call: PluginCall) {
        if (!context.packageManager.canRequestPackageInstalls()) {
            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")))
            call.reject("Autorise Survie à installer des apps, reviens ici, puis touche encore le bouton.")
            return
        }
        fil.execute {
            try {
                val id = prete ?: telecharger()
                enCours = call
                Installeur.lancer(context, id)
            } catch (e: Exception) { prete = null; enCours = null; call.reject(message(e)) }
        }
    }

    private fun version() = JSONObject(ouvrir("$base/version.json").use { it.inputStream.bufferedReader().readText() })

    private fun telecharger(): Int {
        val v = version()
        check(v.getInt("code") > BuildConfig.VERSION_CODE) { "Tu as déjà la dernière version." }
        prete?.let { if (notes.getInt("code", 0) == v.getInt("code")) return it else { Installeur.abandonner(context, it); prete = null } }
        val fichier = v.getString("fichier")
        check(fichier.matches(Regex("[\\w.-]+\\.apk"))) { "Mise à jour mal publiée." }
        return ouvrir("$base/$fichier").use { h ->
            Installeur.preparer(context, h.inputStream, v.optLong("octets"), v.getString("sha256")) { notifyListeners("avance", JSObject().put("pct", it)) }
        }.also { notes.edit().putInt("code", v.getInt("code")).commit(); prete = it }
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
}
