package app.survie.horsligne

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import org.json.JSONArray
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/** Le nom de l'app devant chaque avis : la montre de Simon montre le titre et le texte, pas d'où ils viennent. */
internal fun titreAvis(t: String?) = "Survie : ${t.orEmpty()}"

/** Avis « vérifie tes sacs ». Android oublie les alarmes au redémarrage : la date est gardée, puis reprogrammée. */
class Rappel : BroadcastReceiver() {
    companion object {
        private const val CANAL = "sacs"
        private const val ID = 4
        private const val AVIS = "app.survie.horsligne.VERIFIER_SACS"
        private fun memoire(c: Context) = c.getSharedPreferences("rappel", Context.MODE_PRIVATE)

        /** 0 retire l'avis. */
        fun programmer(c: Context, quand: Long) {
            memoire(c).edit().putLong("quand", quand).apply()
            val am = c.getSystemService(AlarmManager::class.java)
            val i = PendingIntent.getBroadcast(c, 0, Intent(c, Rappel::class.java).setAction(AVIS), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            // À quelques minutes près : pas besoin de l'autorisation des alarmes exactes.
            if (quand > 0) am.setAndAllowWhileIdle(AlarmManager.RTC, quand, i) else am.cancel(i)
        }
    }

    override fun onReceive(c: Context, i: Intent) {
        if (i.action != AVIS) { Expirations.armer(c); Doses.armer(c) }
        val quand = memoire(c).getLong("quand", 0)
        if (quand <= 0) return
        if (i.action != AVIS) return programmer(c, quand)
        val n = c.getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CANAL, "Sacs à vérifier", NotificationManager.IMPORTANCE_DEFAULT))
        val ouvrir = PendingIntent.getActivity(c, 3, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        n.notify(ID, NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle(titreAvis("vérifie tes sacs"))
            .setContentText("Dates, piles, eau, vêtements de saison. Touche pour ouvrir Survie.").setAutoCancel(true).setContentIntent(ouvrir).build())
        // Pas vérifié ? Un autre avis dans un mois. L'app remet la vraie date dès qu'on l'ouvre.
        programmer(c, System.currentTimeMillis() + 30L * 24 * 3600 * 1000)
    }
}

/** Avis avant qu'une chose expire. La liste vient de l'app (src/lib/expiration.ts); une seule alarme attend, pour le prochain. */
class Expirations : BroadcastReceiver() {
    companion object {
        private const val CANAL = "expirations"
        private const val ID = 8
        private const val ESSAI = "app.survie.horsligne.ESSAI_AVIS"
        private fun memoire(c: Context) = c.getSharedPreferences("expirations", Context.MODE_PRIVATE)
        private fun lire(c: Context) = try { JSONArray(memoire(c).getString("avis", "[]")) } catch (_: Exception) { JSONArray() }

        fun programmer(c: Context, avis: JSONArray) {
            livrer(c) // Un avis dû qu'Android retarde encore ne doit pas se perdre.
            memoire(c).edit().putString("avis", avis.toString()).apply()
            armer(c)
        }
        /** Un moment déjà passé, téléphone éteint par exemple, sonne tout de suite. */
        fun armer(c: Context) {
            val l = lire(c)
            val am = c.getSystemService(AlarmManager::class.java)
            val p = PendingIntent.getBroadcast(c, 1, Intent(c, Expirations::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            if (l.length() > 0) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, l.getJSONObject(0).getLong("quand"), p) else am.cancel(p)
        }
        fun livrer(c: Context) {
            val l = lire(c)
            val reste = JSONArray()
            val dus = LinkedHashMap<String, String>() // nom et date, puis ce qui est écrit
            for (k in 0 until l.length()) {
                val a = l.getJSONObject(k)
                if (a.getLong("quand") > System.currentTimeMillis()) { reste.put(a); continue }
                val x = a.getJSONArray("l")
                for (m in 0 until x.length()) { val o = x.getJSONObject(m); dus[o.getString("n") + o.getString("j")] = o.getString("n") + " : " + dans(o.getString("j")) }
            }
            if (dus.isEmpty()) return
            memoire(c).edit().putString("avis", reste.toString()).apply()
            montrer(c, dus.values.toList())
        }
        /** Compté au moment de l'avis : il peut arriver en retard. */
        private fun dans(jour: String): String {
            val j = ChronoUnit.DAYS.between(LocalDate.now(), LocalDate.parse(jour))
            return when { j < 0 -> "expiré"; j == 0L -> "expire aujourd’hui"; j == 1L -> "expire demain"; else -> "expire dans $j jours" }
        }
        private fun canal(c: Context) = c.getSystemService(NotificationManager::class.java).also { it.createNotificationChannel(NotificationChannel(CANAL, "Choses qui expirent", NotificationManager.IMPORTANCE_DEFAULT)) }
        /** Essai demandé par Simon, pour sa montre : même canal et même genre d'alarme que les vrais avis, sans toucher à leur liste. Faux si le canal est coupé. */
        fun essayer(c: Context): Boolean {
            if (canal(c).getNotificationChannel(CANAL)?.importance == NotificationManager.IMPORTANCE_NONE) return false
            montrerEssai(c, 9, "essai 1", "Le deuxième arrive dans une minute.")
            val p = PendingIntent.getBroadcast(c, 2, Intent(c, Expirations::class.java).setAction(ESSAI), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            c.getSystemService(AlarmManager::class.java).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 60_000, p)
            return true
        }
        private fun montrerEssai(c: Context, id: Int, titre: String, texte: String) {
            val ouvrir = PendingIntent.getActivity(c, 9, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            canal(c).notify(id, NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle(titreAvis(titre)).setContentText(texte).setAutoCancel(true).setContentIntent(ouvrir).build())
        }
        private fun montrer(c: Context, l: List<String>) {
            val n = canal(c)
            val ouvrir = PendingIntent.getActivity(c, 8, Intent(c, MainActivity::class.java).putExtra("page", "#/inventaire"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            fun base(titre: String) = NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle(titreAvis(titre)).setAutoCancel(true).setContentIntent(ouvrir)
            val titre = if (l.size == 1) l[0] else "${l.size} choses à renouveler"
            val texte = if (l.size == 1) "Touche pour ouvrir l’inventaire, puis « Renouvelé »." else l.joinToString("\n")
            // Écran verrouillé en mode discret : les noms restent cachés, ils peuvent parler de santé.
            n.notify(ID, base(titre).setContentText(texte.replace("\n", ", ")).setStyle(NotificationCompat.BigTextStyle().bigText(texte))
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setPublicVersion(base("des choses à renouveler").build()).build())
        }
    }

    override fun onReceive(c: Context, i: Intent) {
        if (i.action == ESSAI) return montrerEssai(c, 10, "essai 2", "Tes rappels arriveront comme ça.")
        livrer(c); armer(c)
    }
}

/** Avis quand une dose redevient permise (carnet du coffre, src/lib/doses.ts). Seules des heures sont gardées ici : ni le médicament ni la personne ne sortent du coffre. */
class Doses : BroadcastReceiver() {
    companion object {
        private const val CANAL = "doses"
        private const val ID = 11
        private fun memoire(c: Context) = c.getSharedPreferences("doses", Context.MODE_PRIVATE)
        private fun lire(c: Context) = memoire(c).getString("quand", "").orEmpty().split(',').mapNotNull { it.toLongOrNull() }.sorted()
        private fun garder(c: Context, l: List<Long>) = memoire(c).edit().putString("quand", l.joinToString(",")).apply()

        /** Le carnet vient de changer, à l'écran : l'ancien avis ne vaut plus. */
        fun programmer(c: Context, l: List<Long>) { garder(c, l); c.getSystemService(NotificationManager::class.java).cancel(ID); armer(c) }
        fun armer(c: Context) {
            val am = c.getSystemService(AlarmManager::class.java)
            val p = PendingIntent.getBroadcast(c, 4, Intent(c, Doses::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val t = lire(c).firstOrNull()
            if (t != null) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p) else am.cancel(p)
        }
    }

    override fun onReceive(c: Context, i: Intent) {
        val (dus, reste) = lire(c).partition { it <= System.currentTimeMillis() }
        garder(c, reste)
        armer(c)
        if (dus.isEmpty()) return
        val n = c.getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CANAL, "Prochaine dose permise", NotificationManager.IMPORTANCE_DEFAULT))
        val ouvrir = PendingIntent.getActivity(c, 11, Intent(c, MainActivity::class.java).putExtra("page", "#/famille"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        n.notify(ID, NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle(titreAvis("dose permise"))
            .setContentText("Vérifie le carnet avant d’en prendre.").setAutoCancel(true).setContentIntent(ouvrir).build())
    }
}

@CapacitorPlugin(name = "Rappel", permissions = [Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS])])
class RappelPlugin : Plugin() {
    override fun load() = ouvrir(activity.intent)
    override fun handleOnNewIntent(intent: Intent) = ouvrir(intent)
    /** Avis touché : l'app s'ouvre sur la bonne page. */
    private fun ouvrir(i: Intent?) { val p = i?.getStringExtra("page") ?: return; i.removeExtra("page"); notifyListeners("ouvrir", JSObject().put("page", p), true) }

    @PluginMethod
    fun expirations(call: PluginCall) { Expirations.programmer(context, call.getArray("avis")); call.resolve() }

    @PluginMethod
    fun doses(call: PluginCall) { val l = call.getArray("quand"); Doses.programmer(context, (0 until l.length()).map { l.getLong(it) }); call.resolve() }

    @PluginMethod
    fun essayer(call: PluginCall) { call.resolve(JSObject().put("oui", Expirations.essayer(context))) }

    @PluginMethod
    fun programmer(call: PluginCall) { Rappel.programmer(context, call.getLong("quand") ?: 0); call.resolve() }

    @PluginMethod
    fun permettre(call: PluginCall) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) repondre(call)
        else requestPermissionForAlias("notifications", call, "repondre")
    }

    @PermissionCallback
    private fun repondre(call: PluginCall) {
        val oui = context.getSystemService(NotificationManager::class.java).areNotificationsEnabled()
        call.resolve(JSObject().put("notifications", if (oui) "granted" else "denied"))
    }
}
