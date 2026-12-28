package app.survie.horsligne

import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.provider.DocumentsContract
import android.view.WindowManager
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.OutputStream

/** Ce que le coffre ne peut pas faire depuis la page. Il ne reçoit jamais rien en clair. */
@CapacitorPlugin(name = "Coffre")
class CoffrePlugin : Plugin() {
    private var fichier: Uri? = null
    private var sortie: OutputStream? = null

    @PluginMethod
    fun secret(call: PluginCall) {
        val actif = call.getBoolean("actif", true)!!
        activity.runOnUiThread {
            if (actif) activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE) else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
            call.resolve()
        }
    }

    /** Capacitor range ici les photos prises pour un formulaire, et ne les efface pas. */
    @PluginMethod
    fun nettoyer(call: PluginCall) {
        context.getExternalFilesDir(Environment.DIRECTORY_PICTURES)?.listFiles { f -> f.name.startsWith("JPEG_") }?.forEach { it.delete() }
        call.resolve()
    }

    @PluginMethod
    fun debut(call: PluginCall) {
        val i = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, call.getString("nom"))
        startActivityForResult(call, i, "choisi")
    }

    @ActivityCallback
    private fun choisi(call: PluginCall?, r: ActivityResult) {
        if (call == null) return
        val u = r.data?.data ?: return call.resolve(JSObject().put("ok", false))
        try {
            sortie = context.contentResolver.openOutputStream(u, "wt")!!.buffered()
            fichier = u
            call.resolve(JSObject().put("ok", true))
        } catch (e: Exception) { call.reject("Impossible d’écrire à cet endroit.") }
    }

    @PluginMethod
    fun suite(call: PluginCall) {
        try { sortie!!.write(call.getString("t")!!.toByteArray()); call.resolve() } catch (e: Exception) { call.reject("Impossible d’écrire à cet endroit. Il manque peut-être d’espace.") }
    }

    @PluginMethod
    fun fin(call: PluginCall) {
        val u = fichier
        try {
            sortie?.close()
            if (call.getBoolean("garder", true) == false && u != null) DocumentsContract.deleteDocument(context.contentResolver, u)
            call.resolve()
        } catch (e: Exception) { call.reject("La sauvegarde ne s’est pas terminée.") } finally { sortie = null; fichier = null }
    }
}
