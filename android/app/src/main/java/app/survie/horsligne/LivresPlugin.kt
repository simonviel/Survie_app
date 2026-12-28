package app.survie.horsligne

import android.app.Activity
import android.content.Intent
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException
import java.util.concurrent.Executors

/** Pont entre l'interface et les livres Kiwix. */
@CapacitorPlugin(name = "Livres")
class LivresPlugin : Plugin() {
    private val fil = Executors.newSingleThreadExecutor()

    private fun faire(call: PluginCall, f: () -> JSObject?) = fil.execute {
        try { f()?.let(call::resolve) ?: call.resolve() } catch (e: IOException) { call.reject("Pas de réseau, ou Kiwix ne répond pas.") } catch (e: Exception) { call.reject(e.message ?: "Erreur de lecture.") }
    }

    override fun handleOnDestroy() { fil.shutdown() }

    @PluginMethod
    fun etat(call: PluginCall) = faire(call) { JSObject().put("livres", JSArray(Livres.etat(context))) }

    @PluginMethod
    fun telecharger(call: PluginCall) = faire(call) {
        Livres.telecharger(context, call.getString("id")!!, call.getString("dossier")!!, call.getString("titre")!!); null
    }

    @PluginMethod
    fun retirer(call: PluginCall) = faire(call) { Livres.retirer(context, call.getString("id")!!); null }

    @PluginMethod
    fun chercher(call: PluginCall) = faire(call) {
        val l = JSArray()
        Livres.chercher(context, call.getString("q").orEmpty()).forEach { l.put(JSObject().put("livre", it.livre).put("titre", it.titre).put("chemin", it.chemin)) }
        JSObject().put("resultats", l)
    }

    @PluginMethod
    fun ouvrir(call: PluginCall) {
        activity.startActivity(Intent(context, LivreActivity::class.java).putExtra("id", call.getString("id")).putExtra("chemin", call.getString("chemin")))
        call.resolve()
    }

    @PluginMethod
    fun ajouter(call: PluginCall) {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        startActivityForResult(call, i, "fichierChoisi")
    }

    @ActivityCallback
    private fun fichierChoisi(call: PluginCall?, r: ActivityResult) {
        val uri = r.data?.data
        if (call == null) return
        if (r.resultCode != Activity.RESULT_OK || uri == null) { call.resolve(); return }
        faire(call) { JSObject().put("id", Livres.ajouter(context, uri)) }
    }
}
