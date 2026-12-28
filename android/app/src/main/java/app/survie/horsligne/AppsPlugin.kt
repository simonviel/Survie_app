package app.survie.horsligne

import android.content.Intent
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Partage un texte par le menu d'Android, absent de la WebView. Ouvre aussi l'app de premiers soins de la Croix-Rouge, si elle est installée (paquet déclaré dans <queries>). */
@CapacitorPlugin(name = "Apps")
class AppsPlugin : Plugin() {
    private fun lancement() = context.packageManager.getLaunchIntentForPackage("com.cube.gdpc.fa")

    @PluginMethod
    fun partager(call: PluginCall) {
        val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("texte") ?: return call.reject("Rien à partager."))
        activity.startActivity(Intent.createChooser(i, null))
        call.resolve()
    }

    @PluginMethod
    fun croixRouge(call: PluginCall) = call.resolve(JSObject().put("installee", lancement() != null))

    @PluginMethod
    fun ouvrirCroixRouge(call: PluginCall) {
        val i = lancement() ?: return call.reject("L’app de la Croix-Rouge n’est plus installée.")
        activity.startActivity(i)
        call.resolve()
    }
}
