package app.survie.horsligne

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(ProchesPlugin::class.java)
        registerPlugin(LivresPlugin::class.java)
        registerPlugin(MiseAJourPlugin::class.java)
        registerPlugin(CoffrePlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
