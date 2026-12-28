package app.survie.horsligne

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.ContextThemeWrapper
import android.view.Menu
import android.view.MenuItem
import android.view.ViewGroup
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.addCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.Toolbar
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import java.io.ByteArrayInputStream
import org.kiwix.libzim.Archive

/**
 * Lecteur d'un livre. Séparé de l'écran principal : le code contenu dans un livre
 * n'a accès ni aux ponts de l'app, ni à ses données, ni au réseau.
 */
class LivreActivity : AppCompatActivity() {
    private lateinit var web: WebView
    private lateinit var hote: String

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val id = intent.getStringExtra("id").orEmpty()
        val livre = try { Livres.ouvrir(this, id) } catch (e: Exception) {
            Toast.makeText(this, "Ce livre ne s’ouvre pas : ${e.message}", Toast.LENGTH_LONG).show(); finish(); return
        }
        hote = "${id.lowercase().filter { it.isLetterOrDigit() }}.livre.invalid"
        val barre = Toolbar(ContextThemeWrapper(this, androidx.appcompat.R.style.ThemeOverlay_AppCompat_Dark_ActionBar)).apply { setBackgroundColor(FOND); setTitleTextColor(TEXTE) }
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.builtInZoomControls = true
            settings.displayZoomControls = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            webViewClient = Client(livre)
        }
        val cadre = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(FOND)
            addView(barre, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            addView(web, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        }
        setContentView(cadre)
        WindowCompat.getInsetsController(window, cadre).isAppearanceLightStatusBars = false
        ViewCompat.setOnApplyWindowInsetsListener(cadre) { v, i ->
            val b = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            v.setPadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        setSupportActionBar(barre)
        title = Livres.titre(this, id)
        onBackPressedDispatcher.addCallback(this) { if (web.canGoBack()) web.goBack() else finish() }

        if (savedInstanceState != null) { web.restoreState(savedInstanceState); return }
        val chemin = intent.getStringExtra("chemin") ?: try { livre.mainEntry.getItem(true).path } catch (e: Exception) { "" }
        web.loadUrl(adresse(chemin))
    }

    /** WebView n'a pas de lecteur PDF : on passe par celui de l'app, dans assets/lecteur-pdf. */
    private fun adresse(chemin: String) =
        if (chemin.endsWith(".pdf")) "https://$hote/$LECTEUR_PDF/index.html?file=" + Uri.encode("/" + Uri.encode(chemin, "/")) else "https://$hote/" + Uri.encode(chemin, "/")

    override fun onCreateOptionsMenu(menu: Menu): Boolean {
        menu.add("Fermer").setShowAsAction(MenuItem.SHOW_AS_ACTION_ALWAYS)
        return true
    }
    override fun onOptionsItemSelected(item: MenuItem): Boolean { finish(); return true }
    override fun onSaveInstanceState(etat: Bundle) { super.onSaveInstanceState(etat); if (::web.isInitialized) web.saveState(etat) }
    override fun onDestroy() { if (::web.isInitialized) web.destroy(); super.onDestroy() }

    private inner class Client(private val livre: Archive) : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (r.url.host == hote) {
                if (r.url.path.orEmpty().endsWith(".pdf")) { v.loadUrl(adresse(r.url.path!!.removePrefix("/"))); return true }
                return false
            }
            if (r.hasGesture() && r.url.scheme in setOf("http", "https")) try {
                startActivity(Intent(Intent.ACTION_VIEW, r.url))
            } catch (_: ActivityNotFoundException) { }
            return true
        }

        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse =
            try { if (r.url.host == hote) servir(r) else vide(403) } catch (e: Exception) { vide(404) }

        private fun servir(r: WebResourceRequest): WebResourceResponse {
            val chemin = Uri.decode(r.url.encodedPath.orEmpty().removePrefix("/"))
            if (chemin.startsWith("$LECTEUR_PDF/")) {
                val nom = chemin.removePrefix("$LECTEUR_PDF/")
                return reponse(TYPES[nom.substringAfterLast('.')] ?: "application/octet-stream", assets.open("lecteur-pdf/$nom").use { it.readBytes() })
            }
            val e = r.url.encodedQuery?.let { Livres.entree(livre, "$chemin?${Uri.decode(it)}") } ?: Livres.entree(livre, chemin) ?: return vide(404)
            if (e.isRedirect && r.isForMainFrame) {
                val vers = "/" + Uri.encode(e.getItem(true).path, "/")
                return reponse("text/html", "<!doctype html><meta http-equiv=\"refresh\" content=\"0;url=$vers\">".toByteArray())
            }
            val i = e.getItem(true)
            return reponse(i.mimetype.substringBefore(';').trim(), i.data.data)
        }

        private fun reponse(mime: String, d: ByteArray) = WebResourceResponse(mime, if (mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json")) "utf-8" else null, 200, "OK", REGLES, ByteArrayInputStream(d))
        private fun vide(code: Int) = WebResourceResponse("text/plain", "utf-8", code, "Absent", REGLES, ByteArrayInputStream(ByteArray(0)))
    }

    private companion object {
        const val FOND = 0xFF12232B.toInt()
        const val TEXTE = 0xFFE8EFEB.toInt()
        const val LECTEUR_PDF = "-lecteur-pdf-"
        val TYPES = mapOf("html" to "text/html", "mjs" to "text/javascript", "js" to "text/javascript", "wasm" to "application/wasm")
        /** Bloque aussi les connexions que shouldInterceptRequest ne voit pas, comme les WebSocket. */
        val REGLES = mapOf("Content-Security-Policy" to "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; form-action 'self'")
    }
}
