package app.survie.horsligne

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(ProchesPlugin::class.java)
        registerPlugin(LivresPlugin::class.java)
        registerPlugin(MiseAJourPlugin::class.java)
        registerPlugin(CoffrePlugin::class.java)
        registerPlugin(TracePlugin::class.java)
        registerPlugin(AppsPlugin::class.java)
        registerPlugin(RappelPlugin::class.java)
        registerPlugin(PositionPlugin::class.java)
        registerPlugin(OutilsPlugin::class.java)
        registerPlugin(NoticesPlugin::class.java)
        registerPlugin(VeillePlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
