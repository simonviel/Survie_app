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
        val quand = memoire(c).getLong("quand", 0)
        if (quand <= 0) return
        if (i.action != AVIS) return programmer(c, quand)
        val n = c.getSystemService(NotificationManager::class.java)
        n.createNotificationChannel(NotificationChannel(CANAL, "Sacs à vérifier", NotificationManager.IMPORTANCE_DEFAULT))
        val ouvrir = PendingIntent.getActivity(c, 3, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        n.notify(ID, NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_notification).setContentTitle("Vérifie tes sacs")
            .setContentText("Dates, piles, eau, vêtements de saison. Touche pour ouvrir Survie.").setAutoCancel(true).setContentIntent(ouvrir).build())
        // Pas vérifié ? Un autre avis dans un mois. L'app remet la vraie date dès qu'on l'ouvre.
        programmer(c, System.currentTimeMillis() + 30L * 24 * 3600 * 1000)
    }
}

@CapacitorPlugin(name = "Rappel", permissions = [Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS])])
class RappelPlugin : Plugin() {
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
