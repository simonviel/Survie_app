package app.survie.horsligne

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Ouvre l'app de premiers soins de la Croix-Rouge, si elle est installée (paquet déclaré dans <queries>). */
@CapacitorPlugin(name = "Apps")
class AppsPlugin : Plugin() {
    private fun lancement() = context.packageManager.getLaunchIntentForPackage("com.cube.gdpc.fa")

    @PluginMethod
    fun croixRouge(call: PluginCall) = call.resolve(JSObject().put("installee", lancement() != null))

    @PluginMethod
    fun ouvrirCroixRouge(call: PluginCall) {
        val i = lancement() ?: return call.reject("L’app de la Croix-Rouge n’est plus installée.")
        activity.startActivity(i)
        call.resolve()
    }
}
