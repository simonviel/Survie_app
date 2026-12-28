package app.survie.horsligne

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import org.json.JSONObject
import org.kiwix.libzim.Archive
import org.kiwix.libzim.Entry
import org.kiwix.libzim.Query
import org.kiwix.libzim.Searcher
import org.kiwix.libzim.SuggestionSearcher

/** Livres Kiwix (fichiers ZIM) gardés sur le téléphone : téléchargement, vérification, lecture et recherche. */
object Livres {
    private const val SERVEUR = "https://download.kiwix.org/zim"
    private val ouverts = ConcurrentHashMap<String, Archive>()
    private val descripteurs = ConcurrentHashMap<String, ParcelFileDescriptor>()
    private val verifies = ConcurrentHashMap.newKeySet<String>()

    // libkiwix ne charge pas ses bibliothèques natives elle-même.
    init { for (l in listOf("c++_shared", "zim", "kiwix", "zim_wrapper", "kiwix_wrapper")) System.loadLibrary(l) }

    data class Resultat(val livre: String, val titre: String, val chemin: String)

    private fun prefs(c: Context) = c.getSharedPreferences("livres", Context.MODE_PRIVATE)
    private fun dossier(c: Context) = File(c.getExternalFilesDir(null) ?: c.filesDir, "livres").apply { mkdirs() }
    private fun lireFiche(c: Context, id: String) = prefs(c).getString(id, null)?.let(::JSONObject)
    private fun garder(c: Context, id: String, f: JSONObject) = prefs(c).edit().putString(id, f.toString()).apply()
    private fun fichier(c: Context, f: JSONObject) = File(dossier(c), f.getString("fichier"))

    /** Trouve l'édition la plus récente, son empreinte, puis confie le fichier au gestionnaire de téléchargements d'Android. */
    fun telecharger(c: Context, id: String, sousDossier: String, titre: String) {
        require(id.matches(Regex("[\\w.-]+")) && sousDossier.matches(Regex("\\w+")))
        val liste = texte("$SERVEUR/$sousDossier/")
        val nom = Regex("\"(${Regex.escape(id)}_\\d{4}-\\d{2}[a-z]?\\.zim)\"").findAll(liste).map { it.groupValues[1] }.maxOrNull()
            ?: throw IllegalStateException("Ce livre n’est plus offert par Kiwix.")
        val sha = Regex("^[0-9a-f]{64}").find(texte("$SERVEUR/$sousDossier/$nom.sha256"))?.value
            ?: throw IllegalStateException("L’empreinte du livre est introuvable.")
        retirer(c, id)
        val d = DownloadManager.Request(Uri.parse("$SERVEUR/$sousDossier/$nom"))
            .setTitle(titre)
            .setDestinationUri(Uri.fromFile(File(dossier(c), nom)))
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
        val n = c.getSystemService(DownloadManager::class.java).enqueue(d)
        garder(c, id, JSONObject().put("titre", titre).put("fichier", nom).put("sha", sha).put("dl", n))
    }

    private fun texte(url: String): String {
        val h = URL(url).openConnection() as HttpURLConnection
        h.connectTimeout = 15000; h.readTimeout = 20000
        try {
            check(h.responseCode == 200) { "Kiwix a répondu ${h.responseCode}." }
            return h.inputStream.bufferedReader().readText()
        } finally { h.disconnect() }
    }

    /** Un fichier ZIM déjà sur le téléphone ou sur une carte mémoire : lu sur place, sans copie. */
    fun ajouter(c: Context, uri: Uri): String {
        c.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        val nom = c.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
        val id = "uri_" + MessageDigest.getInstance("SHA-256").digest(uri.toString().toByteArray()).take(8).joinToString("") { "%02x".format(it) }
        garder(c, id, JSONObject().put("uri", uri.toString()).put("titre", nom ?: "Livre"))
        try {
            val a = ouvrir(c, id)
            garder(c, id, lireFiche(c, id)!!.put("titre", meta(a, "Title") ?: nom ?: "Livre"))
            return id
        } catch (e: Exception) {
            retirer(c, id)
            throw IllegalStateException("Ce fichier n’est pas un livre Kiwix (.zim) lisible.")
        }
    }

    private fun meta(a: Archive, cle: String) = try { a.getMetadata(cle).takeIf { it.isNotBlank() } } catch (e: Exception) { null }

    fun retirer(c: Context, id: String) {
        val f = lireFiche(c, id) ?: return
        synchronized(this) { ouverts.remove(id)?.dispose(); descripteurs.remove(id)?.close(); verifies.remove(id) }
        if (f.has("uri")) try {
            c.contentResolver.releasePersistableUriPermission(Uri.parse(f.getString("uri")), Intent.FLAG_GRANT_READ_URI_PERMISSION)
        } catch (_: SecurityException) { }
        else {
            if (f.has("dl")) c.getSystemService(DownloadManager::class.java).remove(f.getLong("dl"))
            fichier(c, f).delete()
        }
        prefs(c).edit().remove(id).apply()
    }

    fun titre(c: Context, id: String) = lireFiche(c, id)?.optString("titre").orEmpty()
    private fun ids(c: Context) = prefs(c).all.keys.sorted()

    fun etat(c: Context): List<JSONObject> = ids(c).mapNotNull { id ->
        val f = lireFiche(c, id) ?: return@mapNotNull null
        val r = JSONObject().put("id", id).put("titre", f.getString("titre")).put("perso", f.has("uri"))
        if (f.has("dl")) suivre(c, id, f, r) else r.put("etat", if (f.has("uri") || fichier(c, f).exists()) "pret" else "erreur")
        if (!f.has("uri")) r.put("octets", fichier(c, f).length())
        r
    }

    private fun suivre(c: Context, id: String, f: JSONObject, r: JSONObject) {
        val q = DownloadManager.Query().setFilterById(f.getLong("dl"))
        c.getSystemService(DownloadManager::class.java).query(q).use {
            if (!it.moveToFirst()) { r.put("etat", "erreur").put("detail", "Téléchargement annulé."); return }
            fun col(n: String) = it.getLong(it.getColumnIndexOrThrow(n))
            r.put("recus", col(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)).put("total", col(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
            when (col(DownloadManager.COLUMN_STATUS).toInt()) {
                DownloadManager.STATUS_SUCCESSFUL -> { r.put("etat", "verification"); verifier(c, id, f) }
                DownloadManager.STATUS_FAILED -> r.put("etat", "erreur").put(
                    "detail",
                    if (col(DownloadManager.COLUMN_REASON).toInt() == DownloadManager.ERROR_INSUFFICIENT_SPACE) "Pas assez d’espace sur le téléphone." else "Le téléchargement a échoué."
                )
                DownloadManager.STATUS_PAUSED -> r.put("etat", "attente")
                else -> r.put("etat", "telechargement")
            }
        }
    }

    /** Les fichiers viennent de serveurs miroirs : on les compare à l'empreinte publiée par Kiwix avant de les ouvrir. */
    private fun verifier(c: Context, id: String, f: JSONObject) {
        if (!verifies.add(id)) return
        Thread {
            val m = MessageDigest.getInstance("SHA-256")
            val bon = try {
                fichier(c, f).inputStream().use { s -> val b = ByteArray(1 shl 20); while (true) { val n = s.read(b); if (n < 0) break; m.update(b, 0, n) } }
                m.digest().joinToString("") { "%02x".format(it) } == f.getString("sha")
            } catch (e: Exception) { false }
            // La personne a pu l'effacer ou le relancer pendant le calcul.
            if (lireFiche(c, id)?.optLong("dl", -1) != f.getLong("dl")) return@Thread
            if (!bon) fichier(c, f).delete()
            garder(c, id, JSONObject(f.toString()).apply { remove("dl") })
            verifies.remove(id)
        }.start()
    }

    @Synchronized
    fun ouvrir(c: Context, id: String): Archive = ouverts.getOrPut(id) {
        val f = lireFiche(c, id) ?: throw IllegalStateException("Livre introuvable.")
        check(!f.has("dl")) { "Ce livre n’est pas encore prêt." }
        if (f.has("uri")) {
            val d = c.contentResolver.openFileDescriptor(Uri.parse(f.getString("uri")), "r") ?: throw IllegalStateException("Fichier introuvable.")
            try { Archive(d.fileDescriptor).also { descripteurs[id] = d } } catch (e: Exception) { d.close(); throw e }
        } else Archive(fichier(c, f).path)
    }

    fun entree(a: Archive, chemin: String): Entry? = try { a.getEntryByPath(chemin) } catch (e: Exception) { null }

    /** Titres d'abord, puis texte intégral quand le livre a un index. */
    fun chercher(c: Context, q: String): List<Resultat> = ids(c).flatMap { id ->
        try { synchronized(this) { dansLivre(id, ouvrir(c, id), q) } } catch (e: Exception) { emptyList() }
    }

    private fun dansLivre(id: String, a: Archive, q: String): List<Resultat> {
        val r = LinkedHashMap<String, Resultat>()
        catalogueZimgit(a)?.let { docs ->
            val mots = q.lowercase().split(Regex("\\W+")).filter { it.length > 2 }
            docs.filter { d -> mots.isNotEmpty() && mots.all { d.recherche.contains(it) } }.take(8).forEach { r[it.chemin] = Resultat(id, it.titre, it.chemin) }
            return r.values.toList()
        }
        val s = SuggestionSearcher(a)
        try { s.suggest(q).getResults(0, 5).forEach { r.putIfAbsent(it.path, Resultat(id, it.title, it.path)) } } finally { s.dispose() }
        if (a.hasFulltextIndex()) {
            val f = Searcher(a)
            try {
                val i = f.search(Query(q)).getResults(0, 8)
                while (i.hasNext()) { val t = i.title; val p = i.path; i.next(); r.putIfAbsent(p, Resultat(id, t, p)) }
            } finally { f.dispose() }
        }
        return r.values.toList()
    }

    private class Doc(val titre: String, val chemin: String, val recherche: String)

    /** Les livres « zimgit » sont des lots de PDF; leurs vrais titres sont seulement dans database.js. */
    private fun catalogueZimgit(a: Archive): List<Doc>? {
        val e = entree(a, "database.js") ?: return null
        val js = String(e.getItem(true).data.data)
        val ligne = Regex("'ti': (['\"])(.*?)\\1, 'dsc': (['\"])(.*?)\\3,.*?'fp': \\[(['\"])(.*?)\\5")
        return ligne.findAll(js).map { Doc(it.groupValues[2], "files/" + it.groupValues[6], (it.groupValues[2] + " " + it.groupValues[4]).lowercase()) }.toList()
    }
}
