package app.survie.horsligne

import android.app.Activity
import android.content.Context
import android.content.Intent
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** Guides d'utilisation : télécharge un PDF en HTTPS vers un fichier de passage, que l'app range ensuite dans sa base. */
@CapacitorPlugin(name = "Notices")
class NoticesPlugin : Plugin() {
    private val fil = Executors.newSingleThreadExecutor()
    private fun passage(c: Context) = File(c.cacheDir, "notice.pdf")

    override fun handleOnDestroy() { fil.shutdown() }

    private fun prendre(call: PluginCall, url: String, agent: String?, temoin: String?, source: String?) = fil.execute {
        try {
            val f = passage(context)
            telecharger(url, f, agent, temoin, source)
            call.resolve(JSObject().put("chemin", f.path).put("octets", f.length()).put("url", url))
        } catch (e: IOException) { call.reject("Pas de réseau, ou le site ne répond pas.") } catch (e: Exception) { call.reject(e.message ?: "Le téléchargement a échoué.") }
    }

    private fun telecharger(adresse: String, f: File, agent: String?, temoin: String?, source: String?) {
        val depart = URL(adresse)
        var u = depart
        repeat(6) {
            check(u.protocol == "https") { "Ce site n’est pas sécurisé. Télécharge le guide autrement, puis ajoute le PDF." }
            val h = u.openConnection() as HttpURLConnection
            h.instanceFollowRedirects = false; h.connectTimeout = 15000; h.readTimeout = 30000
            h.setRequestProperty("User-Agent", agent ?: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36")
            // Le témoin de session reste sur le site d'où il vient.
            if (temoin != null && u.host == depart.host) h.setRequestProperty("Cookie", temoin)
            if (source != null) h.setRequestProperty("Referer", source)
            try {
                val code = h.responseCode
                if (code in 300..399) { u = URL(u, h.getHeaderField("Location") ?: error("Le guide a changé d’adresse.")); return@repeat }
                check(code == 200) { "Le site a répondu $code. Le guide a peut-être changé d’adresse." }
                var n = 0L
                h.inputStream.use { s -> f.outputStream().use { o -> val b = ByteArray(1 shl 16); while (true) { val k = s.read(b); if (k < 0) break; n += k; check(n <= MAX) { "Ce guide dépasse 60 Mo." }; o.write(b, 0, k) } } }
                val tete = f.inputStream().use { s -> val b = ByteArray(1024); val k = s.read(b); String(b, 0, maxOf(k, 0), Charsets.ISO_8859_1) }
                if (!tete.contains("%PDF-")) { f.delete(); error("Le site n’a pas donné un PDF. Le guide a peut-être changé d’adresse.") }
                return
            } finally { h.disconnect() }
        }
        error("Le guide a changé d’adresse.")
    }

    @PluginMethod
    fun telecharger(call: PluginCall) = prendre(call, call.getString("url").orEmpty(), null, null, null)

    @PluginMethod
    fun jeter(call: PluginCall) { passage(context).delete(); call.resolve() }

    /** Fenêtre de recherche séparée de l'app : les sites n'ont accès à rien d'autre. */
    @PluginMethod
    fun chercher(call: PluginCall) = startActivityForResult(call, Intent(context, NoticeActivity::class.java).putExtra("q", call.getString("q")), "trouvee")

    @ActivityCallback
    private fun trouvee(call: PluginCall?, r: ActivityResult) {
        val i = r.data
        val url = i?.getStringExtra("url")
        if (call == null) return
        if (r.resultCode != Activity.RESULT_OK || url == null) { call.resolve(); return }
        prendre(call, url, i.getStringExtra("agent"), i.getStringExtra("temoin"), i.getStringExtra("source"))
    }

    private companion object { const val MAX = 60L * 1024 * 1024 }
}
