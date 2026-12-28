package app.survie.horsligne

import android.Manifest
import android.bluetooth.BluetoothManager
import android.os.Build
import com.bitchat.android.mesh.PowerManager
import com.bitchat.android.model.BitchatMessage
import com.bitchat.android.model.BitchatMessageType
import com.bitchat.android.model.DeliveryStatus
import com.bitchat.android.model.MessageAuthor
import com.bitchat.android.services.AppStateStore
import com.bitchat.android.services.ContactDirectory
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.util.Date
import java.util.UUID
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.sample
import kotlinx.coroutines.launch

/** Pont entre l'interface et le moteur bitchat. */
@CapacitorPlugin(
    name = "Proches",
    permissions = [
        Permission(
            alias = "bluetooth",
            strings = [Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_ADVERTISE]
        ),
        Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS]),
        Permission(alias = "position", strings = [Manifest.permission.ACCESS_FINE_LOCATION])
    ]
)
class ProchesPlugin : Plugin() {
    private val scope = CoroutineScope(Dispatchers.Default + SupervisorJob())
    private val mesh get() = ServiceMesh.getOrCreate(context)

    @OptIn(FlowPreview::class)
    override fun load() {
        PowerManager.getInstance(context.applicationContext).start()
        ContactDirectory.initialize(context.applicationContext) { null }
        AppStateStore.initializeConversationPersistence(context.applicationContext)
        scope.launch {
            combine(AppStateStore.peers, AppStateStore.directPeers, AppStateStore.publicMessages, AppStateStore.privateMessages) { _, _, _, _ -> }
                .sample(300)
                .collect { notifyListeners("etat", lireEtat()) }
        }
    }

    override fun handleOnDestroy() { scope.cancel() }

    @PluginMethod
    fun etat(call: PluginCall) = call.resolve(lireEtat())

    @PluginMethod
    fun demarrer(call: PluginCall) {
        // Avant Android 12, la recherche Bluetooth passe par la permission de position.
        val alias = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) "bluetooth" else "position"
        val voulues = buildList {
            if (getPermissionState(alias) != PermissionState.GRANTED) add(alias)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState("notifications") == PermissionState.PROMPT) add("notifications")
        }
        if (voulues.isEmpty()) lancer(call) else requestPermissionForAliases(voulues.toTypedArray(), call, "apresPermissions")
    }

    @PermissionCallback
    private fun apresPermissions(call: PluginCall) {
        val alias = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) "bluetooth" else "position"
        if (getPermissionState(alias) == PermissionState.GRANTED) lancer(call)
        else call.reject("Permission « Appareils à proximité » refusée. Active-la dans les réglages Android de l’app.")
    }

    private fun lancer(call: PluginCall) {
        if (context.getSystemService(BluetoothManager::class.java)?.adapter?.isEnabled != true) {
            call.reject("Le Bluetooth est éteint. Allume-le, puis réessaie.")
            return
        }
        scope.launch {
            try {
                mesh.setNickname(call.getString("nom").orEmpty())
                ServiceProches.demarrer(context)
                repeat(20) { if (!mesh.isRunning()) delay(100) }
                if (mesh.isRunning()) call.resolve() else call.reject("Le réseau de proximité n’a pas démarré.")
            } catch (e: Exception) {
                call.reject("Le réseau de proximité n’a pas démarré : ${e.message}")
            }
            notifyListeners("etat", lireEtat())
        }
    }

    @PluginMethod
    fun arreter(call: PluginCall) {
        ServiceProches.arreter(context)
        scope.launch {
            repeat(20) { if (mesh.isRunning()) delay(100) }
            call.resolve()
            notifyListeners("etat", lireEtat())
        }
    }

    @PluginMethod
    fun envoyer(call: PluginCall) {
        val texte = call.getString("texte")?.trim().orEmpty()
        val a = call.getString("a")
        when {
            texte.isEmpty() -> call.reject("Message vide.")
            !mesh.isRunning() -> call.reject("Le réseau de proximité est arrêté.")
            a == null -> { envoyerPublic(texte); call.resolve() }
            a !in AppStateStore.peers.value -> call.reject("Cette personne n’est plus à portée.")
            else -> { envoyerPrive(texte, a); call.resolve() }
        }
    }

    private fun envoyerPublic(texte: String) {
        // Les autres cells dérivent l'identifiant du message de son heure : les deux doivent concorder.
        val t = Date()
        mesh.sendMessage(texte, timestampMs = t.time)
        AppStateStore.addPublicMessage(
            BitchatMessage(sender = mesh.nickname, content = texte, timestamp = t, senderPeerID = mesh.myPeerID, deliveryStatus = DeliveryStatus.Sent, author = MessageAuthor.Me)
        )
    }

    /** Le moteur jette un message privé tant que la session chiffrée n'est pas établie : on attend qu'elle le soit. */
    private fun envoyerPrive(texte: String, a: String) {
        val id = UUID.randomUUID().toString()
        val nom = mesh.getPeerNickname(a) ?: a.take(8)
        val pret = mesh.hasEstablishedSession(a)
        AppStateStore.addPrivateMessage(
            a,
            BitchatMessage(
                id = id, sender = mesh.nickname, content = texte, timestamp = Date(), isPrivate = true, recipientNickname = nom,
                senderPeerID = mesh.myPeerID, deliveryStatus = if (pret) DeliveryStatus.Sent else DeliveryStatus.Sending, author = MessageAuthor.Me
            )
        )
        if (pret) { mesh.sendPrivateMessageWithId(texte, a, nom, id); return }
        mesh.initiateNoiseHandshake(a)
        mesh.serviceScope.launch {
            repeat(50) {
                if (mesh.hasEstablishedSession(a)) {
                    mesh.sendPrivateMessageWithId(texte, a, nom, id)
                    AppStateStore.updatePrivateMessageStatus(id, DeliveryStatus.Sent)
                    return@launch
                }
                delay(400)
            }
        }
    }

    private fun lireEtat(): JSObject {
        val m = ServiceMesh.peek()
        val noms = m?.getPeerNicknames().orEmpty()
        val directs = AppStateStore.directPeers.value
        val pairs = JSArray()
        if (m?.isRunning() == true) AppStateStore.peers.value.filter { it != m.myPeerID }.forEach { id ->
            pairs.put(
                JSObject().put("id", id).put("fil", ContactDirectory.canonicalConversationId(id)).put("nom", noms[id] ?: id.take(8))
                    .put("direct", id in directs).put("chiffre", m.hasEstablishedSession(id))
            )
        }
        val messages = JSArray()
        AppStateStore.publicMessages.value.takeLast(200).forEach { messages.put(versJs(it, null)) }
        AppStateStore.privateMessages.value.forEach { (fil, l) -> l.takeLast(200).forEach { messages.put(versJs(it, fil)) } }
        return JSObject().put("actif", m?.isRunning() == true).put("pairs", pairs).put("messages", messages)
    }

    private fun versJs(m: BitchatMessage, fil: String?): JSObject = JSObject()
        .put("id", m.id).put("de", m.sender)
        .put("texte", if (m.type == BitchatMessageType.Message) m.content else "Fichier reçu. Ouvre l’app bitchat pour les photos et la voix.")
        .put("temps", m.timestamp.time).put("prive", fil != null).put("avec", fil ?: org.json.JSONObject.NULL)
        .put("moi", m.author == MessageAuthor.Me)
        .put(
            "etat",
            when (m.deliveryStatus) {
                is DeliveryStatus.Sending -> "En attente de la personne"
                is DeliveryStatus.Sent -> "Envoyé"
                is DeliveryStatus.Delivered -> "Reçu"
                is DeliveryStatus.Read -> "Lu"
                is DeliveryStatus.Failed -> "Pas envoyé"
                else -> ""
            }
        )
}
