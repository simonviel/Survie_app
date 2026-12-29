package app.survie.horsligne

import android.content.ClipData
import android.content.Intent
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File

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
    fun partagerFichier(call: PluginCall) {
        val nom = call.getString("nom")?.replace(Regex("[^\\w.-]"), "_") ?: return call.reject("Rien à partager.")
        val d = File(context.cacheDir, "partage")
        d.deleteRecursively(); d.mkdirs()
        val f = File(d, nom)
        f.writeText(call.getString("texte") ?: return call.reject("Rien à partager."))
        val uri = FileProvider.getUriForFile(context, context.packageName + ".fileprovider", f)
        val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        i.clipData = ClipData.newRawUri(nom, uri)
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
