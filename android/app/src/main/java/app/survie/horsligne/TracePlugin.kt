package app.survie.horsligne

import android.Manifest
import android.content.pm.PackageManager
import android.location.LocationManager
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "Trace")
class TracePlugin : Plugin() {
    override fun load() {
        TraceService.surPoint = { l -> notifyListeners("point", JSObject().put("lat", l.latitude).put("lon", l.longitude).put("precision", if (l.hasAccuracy()) l.accuracy.toDouble() else 40.0).put("temps", l.time)) }
    }
    override fun handleOnDestroy() { TraceService.surPoint = null }

    @PluginMethod
    fun suivre(call: PluginCall) { TraceService.suivre = call.getBoolean("oui") ?: false; call.resolve() }

    @PluginMethod
    fun demarrer(call: PluginCall) {
        val lm = context.getSystemService(LocationManager::class.java)
        when {
            context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED -> call.reject("Il faut la position exacte. Change-la dans les réglages Android de l’app.")
            !lm.isProviderEnabled(LocationManager.GPS_PROVIDER) -> call.reject("Le GPS est fermé. Active la position du téléphone.")
            else -> { TraceService.demarrer(context); call.resolve() }
        }
    }

    @PluginMethod
    fun arreter(call: PluginCall) { TraceService.arreter(context); call.resolve() }

    @PluginMethod
    fun lire(call: PluginCall) {
        val points = JSArray()
        val f = TraceService.fichier(context)
        // La dernière ligne peut être coupée si le téléphone s'est éteint pendant l'écriture : on la saute.
        if (f.exists()) f.readLines().mapNotNull { l -> l.split(',').takeIf { it.size == 3 } }.mapNotNull { (t, la, lo) ->
            val a = t.toLongOrNull(); val b = la.toDoubleOrNull(); val c = lo.toDoubleOrNull()
            if (a == null || b == null || c == null) null else JSArray().put(a).put(b).put(c)
        }.drop(call.getInt("depuis") ?: 0).forEach { points.put(it) }
        call.resolve(JSObject().put("actif", TraceService.actif).put("points", points))
    }

    @PluginMethod
    fun effacer(call: PluginCall) { if (!TraceService.actif) TraceService.fichier(context).delete(); call.resolve() }
}
