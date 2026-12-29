package app.survie.horsligne

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import java.io.InputStream
import java.security.MessageDigest

/** Remplace l'app par une nouvelle version. Android refuse un fichier signé avec une autre clé. */
object Installeur {
    const val ACTION = "app.survie.horsligne.MISE_A_JOUR"

    /** Vrai si Android peut remplacer l'app sans rien demander : elle doit s'être déjà installée elle-même une fois. */
    fun silencieux(c: Context): Boolean =
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && c.packageManager.canRequestPackageInstalls() &&
            try { c.packageManager.getInstallSourceInfo(c.packageName).installingPackageName == c.packageName } catch (_: Exception) { false }

    /** Reçoit et vérifie le fichier. Rien n'est installé avant [lancer]. */
    fun preparer(c: Context, source: InputStream, octets: Long, sha256: String, avance: (Int) -> Unit): Int {
        val i = c.packageManager.packageInstaller
        val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(c.packageName)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = i.createSession(p)
        try {
            i.openSession(id).use { s ->
                val m = MessageDigest.getInstance("SHA-256")
                var recus = 0L; var pct = -1
                s.openWrite("survie.apk", 0, -1).use { o ->
                    val b = ByteArray(1 shl 16)
                    while (true) {
                        val n = source.read(b); if (n < 0) break
                        o.write(b, 0, n); m.update(b, 0, n); recus += n
                        val x = if (octets > 0) (recus * 100 / octets).toInt().coerceAtMost(100) else 0
                        if (x != pct) { pct = x; avance(x) }
                    }
                    s.fsync(o)
                }
                check(m.digest().joinToString("") { "%02x".format(it) } == sha256) { "Le fichier reçu est abîmé. Réessaie." }
            }
            return id
        } catch (e: Exception) { abandonner(c, id); throw e }
    }

    fun lancer(c: Context, id: Int) {
        val drapeaux = PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
        c.packageManager.packageInstaller.openSession(id).use { it.commit(PendingIntent.getBroadcast(c, id, Intent(ACTION).setPackage(c.packageName), drapeaux).intentSender) }
    }

    fun abandonner(c: Context, id: Int) { try { c.packageManager.packageInstaller.abandonSession(id) } catch (_: Exception) { } }
    fun existe(c: Context, id: Int) = c.packageManager.packageInstaller.mySessions.any { it.sessionId == id }
    /** Restes d'une mise à jour interrompue, sauf celle qui est prête. */
    fun nettoyer(c: Context, garder: Int?) = c.packageManager.packageInstaller.mySessions.forEach { if (it.sessionId != garder) abandonner(c, it.sessionId) }
}
