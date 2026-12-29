package app.survie.horsligne

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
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
        activity.startActivity(choix(i))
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
        activity.startActivity(choix(i))
        call.resolve()
    }

    /** Lu seulement quand la personne touche « Coller ». */
    @PluginMethod
    fun coller(call: PluginCall) {
        val c = (context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).primaryClip
        call.resolve(JSObject().put("texte", if (c != null && c.itemCount > 0) c.getItemAt(0).text?.toString().orEmpty() else ""))
    }

    /** Un message ou un fichier texte envoyé vers Survie depuis une autre app. */
    override fun handleOnNewIntent(intent: Intent) {
        super.handleOnNewIntent(intent)
        if (intent.action != Intent.ACTION_SEND || intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        val texte = intent.getStringExtra(Intent.EXTRA_TEXT)
        @Suppress("DEPRECATION") val uri = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
        if (texte != null) { annoncer(texte); return }
        // Seulement ce qu'une autre app prête : jamais un chemin vers nos propres fichiers.
        if (uri == null || uri.scheme != "content" || uri.authority?.startsWith(context.packageName) == true) return
        Thread {
            try {
                val o = context.contentResolver.openInputStream(uri)?.use { e ->
                    val s = java.io.ByteArrayOutputStream(); val b = ByteArray(65536)
                    while (true) { val n = e.read(b); if (n < 0) break; s.write(b, 0, n); if (s.size() > 20_000_000) return@use null }
                    s.toByteArray()
                }
                if (o != null) annoncer(String(o, Charsets.UTF_8))
            } catch (_: Exception) { annoncer("") }
        }.start()
    }
    private fun annoncer(t: String) = notifyListeners("recu", JSObject().put("texte", t), true)

    /** Le menu Partager, sans Survie dedans. */
    private fun choix(i: Intent) = Intent.createChooser(i, null).putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, arrayOf(ComponentName(context, MainActivity::class.java)))

    @PluginMethod
    fun croixRouge(call: PluginCall) = call.resolve(JSObject().put("installee", lancement() != null))

    @PluginMethod
    fun ouvrirCroixRouge(call: PluginCall) {
        val i = lancement() ?: return call.reject("L’app de la Croix-Rouge n’est plus installée.")
        activity.startActivity(i)
        call.resolve()
    }
}
