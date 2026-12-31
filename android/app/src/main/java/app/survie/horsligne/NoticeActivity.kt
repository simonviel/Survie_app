package app.survie.horsligne

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.ContextThemeWrapper
import android.view.Menu
import android.view.MenuItem
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.addCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.Toolbar
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/** Cherche un guide d'utilisation sur le Web. Séparé de l'écran principal, comme LivreActivity : aucun pont, aucun fichier du téléphone. Un PDF touché est offert à garder. */
class NoticeActivity : AppCompatActivity() {
    private lateinit var web: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val q = intent.getStringExtra("q").orEmpty()
        val barre = Toolbar(ContextThemeWrapper(this, androidx.appcompat.R.style.ThemeOverlay_AppCompat_Dark_ActionBar)).apply { setBackgroundColor(FOND); setTitleTextColor(TEXTE); setSubtitleTextColor(TEXTE) }
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.builtInZoomControls = true
            settings.displayZoomControls = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean = r.url.scheme != "https" && r.url.scheme != "http"
            }
            setDownloadListener { url, agent, _, type, _ -> offrir(url, agent, type) }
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
        title = q
        supportActionBar?.subtitle = "Touche un PDF pour le garder"
        onBackPressedDispatcher.addCallback(this) { if (web.canGoBack()) web.goBack() else finish() }
        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl("https://duckduckgo.com/?q=" + Uri.encode("$q user manual filetype:pdf"))
    }

    private fun offrir(url: String, agent: String?, type: String?) {
        if (isFinishing) return
        if (type?.contains("pdf") != true && Uri.parse(url).path?.endsWith(".pdf", true) != true) { Toast.makeText(this, "Ce n’est pas un PDF.", Toast.LENGTH_LONG).show(); return }
        AlertDialog.Builder(this).setTitle("Garder ce guide ?").setMessage("${Uri.parse(url).host}\n${Uri.parse(url).lastPathSegment.orEmpty()}")
            .setNegativeButton("Non", null)
            .setPositiveButton("Garder") { _, _ ->
                setResult(Activity.RESULT_OK, Intent().putExtra("url", url).putExtra("agent", agent).putExtra("temoin", CookieManager.getInstance().getCookie(url)).putExtra("source", web.url))
                finish()
            }.show()
    }

    override fun onCreateOptionsMenu(menu: Menu): Boolean { menu.add("Fermer").setShowAsAction(MenuItem.SHOW_AS_ACTION_ALWAYS); return true }
    override fun onOptionsItemSelected(item: MenuItem): Boolean { finish(); return true }
    override fun onSaveInstanceState(etat: Bundle) { super.onSaveInstanceState(etat); if (::web.isInitialized) web.saveState(etat) }
    override fun onDestroy() { if (::web.isInitialized) web.destroy(); super.onDestroy() }

    private companion object { const val FOND = 0xFF12232B.toInt(); const val TEXTE = 0xFFE8EFEB.toInt() }
}
