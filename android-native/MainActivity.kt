package com.fawzan.heritage

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ServiceWorkerClient
import android.webkit.ServiceWorkerController
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStream
import java.util.Locale
import java.util.UUID

/**
 * Native Android bridge for «تراث الشيخ صالح الفوزان».
 * Exposes window.FawzanNative inside WebView with:
 * - Neutral multi-engine TTS discovery (no hardcoded vendor lock-in)
 * - KEY_FEATURE_NOT_INSTALLED filtering + short voice ID + status + installed count
 * - setVoice rc & isLanguageAvailable checks + auto-clearing invalid saved voice
 * - AudioAttributes (USAGE_MEDIA / CONTENT_TYPE_SPEECH) configured once in onInit (no KEY_PARAM_STREAM on API 21+)
 * - AudioFocus request / abandon lifecycle
 * - mainHandler + @Volatile PendingTtsRequest + cached voices JSON
 * - onResume() re-check strictly when state is unavailable or ready_no_arabic
 * - UtteranceProgressListener error mapping (code_-8, code_-3, speak_rc_*, init_failed, missing_arabic, unavailable)
 * - Android DownloadManager bridge for PDFs/audio
 * - Android MediaStore bridge for saving PNG gallery cards
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var prefs: SharedPreferences
    private lateinit var audioManager: AudioManager
    private val mainHandler = Handler(Looper.getMainLooper())

    private var tts: TextToSpeech? = null
    private var currentEnginePackage: String? = null
    private var ttsState: String = STATE_UNAVAILABLE // ready | ready_no_arabic | unavailable | initializing
    private var cachedVoicesJson: String = "[]"
    private var audioFocusRequest: AudioFocusRequest? = null

    @Volatile
    private var pendingRequest: PendingTtsRequest? = null

    @Volatile
    private var activeTtsUtteranceId: String? = null

    private data class PendingTtsRequest(
        val text: String,
        val utteranceId: String,
        val voiceName: String?,
        val rate: Float,
        val pitch: Float
    )

    companion object {
        private const val REQUEST_FILES = 2001
        private const val PREFS_NAME = "fawzan_native_prefs"
        private const val KEY_ENGINE = "tts_engine_pkg"
        private const val KEY_VOICE = "tts_voice_name"
        private const val KEY_RATE = "tts_rate"
        private const val KEY_PITCH = "tts_pitch"

        private const val STATE_UNAVAILABLE = "unavailable"
        private const val STATE_INITIALIZING = "initializing"
        private const val STATE_READY_NO_ARABIC = "ready_no_arabic"
        private const val STATE_READY = "ready"
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                    LocalServer.handle(assets, request)
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    view: WebView,
                    callback: ValueCallback<Array<Uri>>,
                    params: FileChooserParams
                ): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = callback
                    return try {
                        val pick = params.createIntent().apply {
                            type = "*/*"
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                        }
                        startActivityForResult(pick, REQUEST_FILES)
                        true
                    } catch (_: Throwable) {
                        fileCallback = null
                        false
                    }
                }
            }
            addJavascriptInterface(FawzanNativeBridge(), "FawzanNative")
        }
        setContentView(webView)

        // The service worker makes its own requests; serve them from the app too
        ServiceWorkerController.getInstance().setServiceWorkerClient(object : ServiceWorkerClient() {
            override fun shouldInterceptRequest(request: WebResourceRequest) =
                LocalServer.handle(assets, request)
        })

        val savedEngine = prefs.getString(KEY_ENGINE, null)
        initializeTts(savedEngine)

        // Load bundled web app asset or configured production URL
        val targetUrl = intent?.getStringExtra("app_url") ?: "https://localhost"
        webView.loadUrl(targetUrl)
    }

    private var fileCallback: ValueCallback<Array<Uri>>? = null

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQUEST_FILES) return
        val clip = data?.clipData
        val uris = when {
            resultCode != RESULT_OK -> null
            clip != null -> Array(clip.itemCount) { clip.getItemAt(it).uri }
            else -> data?.data?.let { arrayOf(it) }
        }
        fileCallback?.onReceiveValue(uris)
        fileCallback = null
    }

    override fun onResume() {
        super.onResume()
        // Requirement: re-check ONLY when state is unavailable or ready_no_arabic
        if (ttsState == STATE_UNAVAILABLE || ttsState == STATE_READY_NO_ARABIC) {
            val savedEngine = prefs.getString(KEY_ENGINE, currentEnginePackage)
            initializeTts(savedEngine)
        }
    }

    override fun onDestroy() {
        abandonAudioFocusCompat()
        mainHandler.removeCallbacksAndMessages(null)
        tts?.stop()
        tts?.shutdown()
        tts = null
        super.onDestroy()
    }

    private fun discoverTtsEngines(): JSONArray {
        val array = JSONArray()
        val intent = Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE)
        val services = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            packageManager.queryIntentServices(
                intent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            packageManager.queryIntentServices(intent, PackageManager.MATCH_DEFAULT_ONLY)
        }

        val seen = mutableSetOf<String>()
        for (resolveInfo in services) {
            val pkg = resolveInfo.serviceInfo?.packageName ?: continue
            if (!seen.add(pkg)) continue
            val label = resolveInfo.loadLabel(packageManager)?.toString() ?: pkg
            array.put(
                JSONObject().apply {
                    put("packageName", pkg)
                    put("label", label)
                }
            )
        }
        return array
    }

    private fun initializeTts(enginePackage: String?) {
        mainHandler.post {
            try {
                tts?.stop()
                tts?.shutdown()
            } catch (_: Throwable) {
            }

            ttsState = STATE_INITIALIZING
            currentEnginePackage = enginePackage?.takeIf { it.isNotBlank() }

            val listener = TextToSpeech.OnInitListener { status ->
                mainHandler.post {
                    handleTtsInit(status)
                }
            }

            tts = if (!currentEnginePackage.isNullOrBlank()) {
                TextToSpeech(applicationContext, listener, currentEnginePackage)
            } else {
                TextToSpeech(applicationContext, listener)
            }
        }
    }

    private fun handleTtsInit(status: Int) {
        val instance = tts
        if (status != TextToSpeech.SUCCESS || instance == null) {
            ttsState = STATE_UNAVAILABLE
            cachedVoicesJson = "[]"
            emitEvent(
                JSONObject().apply {
                    put("type", "error")
                    put("code", "init_failed")
                    put("state", ttsState)
                }
            )
            emitStatus()
            return
        }

        // Configure AudioAttributes ONCE inside onInit (no KEY_PARAM_STREAM on API 21+)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            instance.setAudioAttributes(attrs)
        }

        instance.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {
                mainHandler.post {
                    if (utteranceId == null || utteranceId != activeTtsUtteranceId) return@post
                    emitEvent(
                        JSONObject().apply {
                            put("type", "start")
                            put("utteranceId", utteranceId ?: "")
                        }
                    )
                }
            }

            override fun onDone(utteranceId: String?) {
                mainHandler.post {
                    if (utteranceId == null || utteranceId != activeTtsUtteranceId) return@post
                    activeTtsUtteranceId = null
                    abandonAudioFocusCompat()
                    emitEvent(
                        JSONObject().apply {
                            put("type", "done")
                            put("utteranceId", utteranceId ?: "")
                        }
                    )
                }
            }

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                mainHandler.post {
                    if (utteranceId == null || utteranceId != activeTtsUtteranceId) return@post
                    activeTtsUtteranceId = null
                    abandonAudioFocusCompat()
                    emitEvent(
                        JSONObject().apply {
                            put("type", "error")
                            put("code", "code_-1")
                            put("utteranceId", utteranceId ?: "")
                        }
                    )
                }
            }

            override fun onError(utteranceId: String?, errorCode: Int) {
                mainHandler.post {
                    if (utteranceId == null || utteranceId != activeTtsUtteranceId) return@post
                    activeTtsUtteranceId = null
                    abandonAudioFocusCompat()
                    emitEvent(
                        JSONObject().apply {
                            put("type", "error")
                            put("code", "code_$errorCode")
                            put("utteranceId", utteranceId ?: "")
                        }
                    )
                }
            }
        })

        // Validate Arabic language availability
        val arAvail = instance.isLanguageAvailable(Locale("ar"))
        val arSaAvail = instance.isLanguageAvailable(Locale("ar", "SA"))
        val arEgAvail = instance.isLanguageAvailable(Locale("ar", "EG"))
        val hasArabicLang = arAvail >= TextToSpeech.LANG_AVAILABLE ||
            arSaAvail >= TextToSpeech.LANG_AVAILABLE ||
            arEgAvail >= TextToSpeech.LANG_AVAILABLE

        val voicesInfo = refreshVoicesCache(instance)
        val installedArabicCount = voicesInfo.optInt("installedArabicCount", 0)

        if (!hasArabicLang || installedArabicCount == 0) {
            ttsState = STATE_READY_NO_ARABIC
            emitEvent(
                JSONObject().apply {
                    put("type", "error")
                    put("code", "missing_arabic")
                    put("state", ttsState)
                }
            )
            emitStatus()
            return
        }

        val langRc = when {
            arSaAvail >= TextToSpeech.LANG_AVAILABLE -> instance.setLanguage(Locale("ar", "SA"))
            arEgAvail >= TextToSpeech.LANG_AVAILABLE -> instance.setLanguage(Locale("ar", "EG"))
            else -> instance.setLanguage(Locale("ar"))
        }

        if (langRc == TextToSpeech.LANG_MISSING_DATA || langRc == TextToSpeech.LANG_NOT_SUPPORTED) {
            ttsState = STATE_READY_NO_ARABIC
            emitStatus()
            return
        }

        // Validate saved voice and clear if broken / uninstalled
        val savedVoice = prefs.getString(KEY_VOICE, null)
        if (!savedVoice.isNullOrBlank()) {
            val matched = findArabicVoice(instance, savedVoice)
            if (matched == null || !isVoiceInstalled(matched)) {
                prefs.edit().remove(KEY_VOICE).apply()
            } else {
                val rc = instance.setVoice(matched)
                if (rc != TextToSpeech.SUCCESS) {
                    prefs.edit().remove(KEY_VOICE).apply()
                }
            }
        }

        ttsState = STATE_READY
        emitStatus()

        val queued = pendingRequest
        if (queued != null) {
            pendingRequest = null
            executeSpeak(queued)
        }
    }

    private fun isVoiceInstalled(voice: Voice): Boolean {
        val features = voice.features ?: return true
        return !features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)
    }

    private fun makeShortVoiceId(name: String): String {
        val cleaned = name.substringAfterLast('-').substringAfterLast('_')
        return if (cleaned.length <= 16) cleaned else name.takeLast(16)
    }

    private fun refreshVoicesCache(instance: TextToSpeech): JSONObject {
        val arr = JSONArray()
        var installedArabicCount = 0

        val voices = try {
            instance.voices ?: emptySet()
        } catch (_: Throwable) {
            emptySet()
        }

        for (voice in voices) {
            val lang = voice.locale?.language?.lowercase(Locale.ROOT) ?: continue
            if (lang != "ar") continue

            val installed = isVoiceInstalled(voice)
            if (installed) installedArabicCount++

            val status = when {
                !installed -> "not_installed"
                voice.isNetworkConnectionRequired -> "online"
                else -> "offline"
            }

            arr.put(
                JSONObject().apply {
                    put("name", voice.name)
                    put("shortId", makeShortVoiceId(voice.name))
                    put("locale", voice.locale.toLanguageTag())
                    put("status", status)
                    put("installed", installed)
                    put("networkRequired", voice.isNetworkConnectionRequired)
                    put("quality", voice.quality)
                }
            )
        }

        cachedVoicesJson = arr.toString()
        return JSONObject().apply {
            put("installedArabicCount", installedArabicCount)
            put("voices", arr)
        }
    }

    private fun findArabicVoice(instance: TextToSpeech, voiceName: String): Voice? {
        return try {
            instance.voices?.firstOrNull { it.name == voiceName }
        } catch (_: Throwable) {
            null
        }
    }

    private fun requestAudioFocusCompat(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attrs)
                .setAcceptsDelayedFocusGain(false)
                .setOnAudioFocusChangeListener { change ->
                    if (change == AudioManager.AUDIOFOCUS_LOSS ||
                        change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
                    ) {
                        mainHandler.post { tts?.stop() }
                    }
                }
                .build()
            audioFocusRequest = req
            audioManager.requestAudioFocus(req) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
        } else {
            @Suppress("DEPRECATION")
            audioManager.requestAudioFocus(
                null,
                AudioManager.STREAM_MUSIC,
                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
            ) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
        }
    }

    private fun abandonAudioFocusCompat() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                audioFocusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
                audioFocusRequest = null
            } else {
                @Suppress("DEPRECATION")
                audioManager.abandonAudioFocus(null)
            }
        } catch (_: Throwable) {
        }
    }

    private fun executeSpeak(req: PendingTtsRequest) {
        val instance = tts
        if (instance == null || ttsState == STATE_UNAVAILABLE) {
            emitEvent(
                JSONObject().apply {
                    put("type", "error")
                    put("code", "unavailable")
                    put("utteranceId", req.utteranceId)
                }
            )
            return
        }

        if (ttsState == STATE_READY_NO_ARABIC) {
            emitEvent(
                JSONObject().apply {
                    put("type", "error")
                    put("code", "missing_arabic")
                    put("utteranceId", req.utteranceId)
                }
            )
            return
        }

        if (!req.voiceName.isNullOrBlank()) {
            val voice = findArabicVoice(instance, req.voiceName)
            if (voice != null && isVoiceInstalled(voice)) {
                val rc = instance.setVoice(voice)
                if (rc != TextToSpeech.SUCCESS) {
                    prefs.edit().remove(KEY_VOICE).apply()
                    emitEvent(
                        JSONObject().apply {
                            put("type", "error")
                            put("code", "speak_rc_$rc")
                            put("utteranceId", req.utteranceId)
                        }
                    )
                }
            } else {
                prefs.edit().remove(KEY_VOICE).apply()
            }
        }

        instance.setSpeechRate(req.rate.coerceIn(0.5f, 2.0f))
        instance.setPitch(req.pitch.coerceIn(0.5f, 2.0f))

        activeTtsUtteranceId = req.utteranceId
        requestAudioFocusCompat()

        // No KEY_PARAM_STREAM on API 21+ — AudioAttributes already configured once in onInit
        val params = Bundle()
        val rc = instance.speak(req.text, TextToSpeech.QUEUE_FLUSH, params, req.utteranceId)
        if (rc != TextToSpeech.SUCCESS) {
            if (activeTtsUtteranceId == req.utteranceId) activeTtsUtteranceId = null
            abandonAudioFocusCompat()
            emitEvent(
                JSONObject().apply {
                    put("type", "error")
                    put("code", "speak_rc_$rc")
                    put("utteranceId", req.utteranceId)
                }
            )
        }
    }

    private fun buildStatusJson(): JSONObject {
        val instance = tts
        val voicesArr = try {
            JSONArray(cachedVoicesJson)
        } catch (_: Throwable) {
            JSONArray()
        }
        var installedCount = 0
        for (i in 0 until voicesArr.length()) {
            if (voicesArr.optJSONObject(i)?.optBoolean("installed", false) == true) {
                installedCount++
            }
        }
        return JSONObject().apply {
            put("state", ttsState)
            put("enginePackage", currentEnginePackage ?: instance?.defaultEngine ?: "")
            put("savedVoice", prefs.getString(KEY_VOICE, "") ?: "")
            put("rate", prefs.getFloat(KEY_RATE, 1.0f).toDouble())
            put("pitch", prefs.getFloat(KEY_PITCH, 1.0f).toDouble())
            put("installedArabicCount", installedCount)
            put("engines", discoverTtsEngines())
            put("voices", voicesArr)
        }
    }

    private fun emitStatus() {
        emitEvent(
            JSONObject().apply {
                put("type", "status")
                put("payload", buildStatusJson())
            }
        )
    }

    private fun emitEvent(eventObj: JSONObject) {
        val js = "window.__onFawzanNativeTtsEvent && window.__onFawzanNativeTtsEvent(${eventObj});"
        webView.evaluateJavascript(js, null)
    }

    inner class FawzanNativeBridge {

        @JavascriptInterface
        fun getTtsStatus(): String = buildStatusJson().toString()

        @JavascriptInterface
        fun getEngines(): String = discoverTtsEngines().toString()

        @JavascriptInterface
        fun getVoices(): String = cachedVoicesJson

        @JavascriptInterface
        fun setEngine(enginePackage: String) {
            mainHandler.post {
                val clean = enginePackage.trim()
                if (clean.isEmpty()) {
                    prefs.edit().remove(KEY_ENGINE).remove(KEY_VOICE).apply()
                    initializeTts(null)
                } else {
                    prefs.edit().putString(KEY_ENGINE, clean).remove(KEY_VOICE).apply()
                    initializeTts(clean)
                }
            }
        }

        @JavascriptInterface
        fun saveTtsPreferences(voiceName: String, rate: Float, pitch: Float) {
            val editor = prefs.edit()
                .putFloat(KEY_RATE, rate.coerceIn(0.5f, 2.0f))
                .putFloat(KEY_PITCH, pitch.coerceIn(0.5f, 2.0f))
            if (voiceName.isBlank()) {
                editor.remove(KEY_VOICE)
            } else {
                editor.putString(KEY_VOICE, voiceName)
            }
            editor.apply()
        }

        @JavascriptInterface
        fun speak(text: String, voiceName: String, rate: Float, pitch: Float): String {
            val safeText = text.trim()
            if (safeText.isEmpty()) return ""

            val req = PendingTtsRequest(
                text = safeText,
                utteranceId = UUID.randomUUID().toString(),
                voiceName = voiceName.takeIf { it.isNotBlank() },
                rate = rate.coerceIn(0.5f, 2.0f),
                pitch = pitch.coerceIn(0.5f, 2.0f)
            )

            mainHandler.post {
                if (ttsState == STATE_INITIALIZING) {
                    pendingRequest = req
                } else {
                    executeSpeak(req)
                }
            }
            // Return synchronously so JavaScript can reject late callbacks from
            // previous utterances after the user stops or starts a new reading.
            return req.utteranceId
        }

        @JavascriptInterface
        fun stop() {
            mainHandler.post {
                pendingRequest = null
                activeTtsUtteranceId = null
                abandonAudioFocusCompat()
                tts?.stop()
                emitEvent(JSONObject().apply { put("type", "stop") })
            }
        }

        @JavascriptInterface
        fun openInstallTtsData() {
            mainHandler.post {
                try {
                    val intent = Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)
                    if (!currentEnginePackage.isNullOrBlank()) {
                        intent.setPackage(currentEnginePackage)
                    }
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(intent)
                } catch (_: Throwable) {
                    openTtsSettings()
                }
            }
        }

        @JavascriptInterface
        fun openTtsSettings() {
            mainHandler.post {
                try {
                    val intent = Intent("com.android.settings.TTS_SETTINGS")
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(intent)
                } catch (_: Throwable) {
                    emitEvent(
                        JSONObject().apply {
                            put("type", "error")
                            put("code", "unavailable")
                        }
                    )
                }
            }
        }

        @JavascriptInterface
        fun downloadFile(url: String, fileName: String, mimeType: String): Boolean {
            return try {
                val safeName = fileName.replace(Regex("[\\\\/:*?\"<>|]"), "_").ifBlank { "fawzan_file" }
                val request = DownloadManager.Request(Uri.parse(url)).apply {
                    setTitle(safeName)
                    setDescription("تراث الشيخ صالح الفوزان")
                    setMimeType(mimeType.ifBlank { "application/octet-stream" })
                    setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeName)
                }
                val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                dm.enqueue(request)
                true
            } catch (_: Throwable) {
                false
            }
        }

        private val openFiles = java.util.concurrent.ConcurrentHashMap<String, Pair<Uri, OutputStream>>()

        @JavascriptInterface
        fun beginFile(fileName: String, mimeType: String): String {
            var createdUri: Uri? = null
            return try {
                val safeName = fileName.replace(Regex("[\\\\/:*?\"<>|]"), "_").ifBlank { "fawzan_file" }
                val mime = mimeType.ifBlank { "application/octet-stream" }
                val uri: Uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(MediaStore.Downloads.MIME_TYPE, mime)
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return ""
                } else {
                    if (!ensureStoragePermission()) return ""
                    val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    dir.mkdirs()
                    Uri.fromFile(java.io.File(dir, safeName))
                }
                createdUri = uri
                val out: OutputStream? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    contentResolver.openOutputStream(uri)
                } else {
                    // File URIs are not ContentProvider entries on pre-Android 10.
                    uri.path?.let { java.io.FileOutputStream(java.io.File(it)) }
                }
                if (out == null) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) contentResolver.delete(uri, null, null)
                    else uri.path?.let { java.io.File(it).delete() }
                    return ""
                }
                val id = UUID.randomUUID().toString()
                openFiles[id] = Pair(uri, out)
                id
            } catch (_: Throwable) {
                createdUri?.let { uri ->
                    try {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) contentResolver.delete(uri, null, null)
                        else uri.path?.let { java.io.File(it).delete() }
                    } catch (_: Throwable) { }
                }
                ""
            }
        }

        @JavascriptInterface
        fun appendFile(id: String, base64Chunk: String): Boolean {
            return try {
                val entry = openFiles[id] ?: return false
                entry.second.write(Base64.decode(base64Chunk, Base64.DEFAULT))
                true
            } catch (_: Throwable) {
                false
            }
        }

        @JavascriptInterface
        fun finishFile(id: String, ok: Boolean): Boolean {
            val (uri, out) = openFiles.remove(id) ?: return false
            return try {
                out.close()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    if (ok) {
                        val values = ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }
                        if (contentResolver.update(uri, values, null, null) <= 0) {
                            throw IllegalStateException("تعذر إظهار الملف في التنزيلات")
                        }
                    } else {
                        contentResolver.delete(uri, null, null)
                    }
                } else if (!ok) {
                    uri.path?.let { java.io.File(it).delete() }
                }
                if (ok) showNotification("تراث الشيخ صالح الفوزان", "اكتمل حفظ الملف في التنزيلات")
                ok
            } catch (_: Throwable) {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) contentResolver.delete(uri, null, null)
                    else uri.path?.let { java.io.File(it).delete() }
                } catch (_: Throwable) { }
                false
            }
        }

        @JavascriptInterface
        fun showNotification(title: String, body: String) {
            mainHandler.post {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                        checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=
                        PackageManager.PERMISSION_GRANTED
                    ) {
                        requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 1002)
                        return@post
                    }
                    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
                    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        manager.createNotificationChannel(
                            android.app.NotificationChannel(
                                "fawzan_saves",
                                "الحفظ والتنزيل",
                                android.app.NotificationManager.IMPORTANCE_DEFAULT
                            )
                        )
                        android.app.Notification.Builder(this@MainActivity, "fawzan_saves")
                    } else {
                        @Suppress("DEPRECATION")
                        android.app.Notification.Builder(this@MainActivity)
                    }
                    manager.notify(
                        (System.currentTimeMillis() % Int.MAX_VALUE).toInt(),
                        builder.setSmallIcon(android.R.drawable.stat_sys_download_done)
                            .setContentTitle(title)
                            .setContentText(body)
                            .setAutoCancel(true)
                            .build()
                    )
                } catch (_: Throwable) {
                }
            }
        }

        private fun ensureStoragePermission(): Boolean {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) return true
            val permission = android.Manifest.permission.WRITE_EXTERNAL_STORAGE
            if (checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) return true
            mainHandler.post { requestPermissions(arrayOf(permission), 1001) }
            return false
        }

        @JavascriptInterface
        fun saveImageToGallery(base64Png: String, fileName: String): Boolean {
            return try {
                if (!ensureStoragePermission()) return false
                val cleanBase64 = base64Png.substringAfter("base64,", base64Png)
                val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
                val safeName = fileName.replace(Regex("[\\\\/:*?\"<>|]"), "_")
                    .ifBlank { "fawzan_pearl_${System.currentTimeMillis()}.png" }

                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, safeName)
                    put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/FawzanHeritage")
                        put(MediaStore.Images.Media.IS_PENDING, 1)
                    }
                }

                val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                    ?: return false

                try {
                    contentResolver.openOutputStream(uri)?.use { out: OutputStream ->
                        out.write(bytes)
                        out.flush()
                    } ?: throw IllegalStateException("تعذر فتح ملف الصورة للحفظ")

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val publishValues = ContentValues().apply {
                            put(MediaStore.Images.Media.IS_PENDING, 0)
                        }
                        if (contentResolver.update(uri, publishValues, null, null) <= 0) {
                            throw IllegalStateException("تعذر إظهار الصورة في المعرض")
                        }
                    }
                    true
                } catch (error: Throwable) {
                    try { contentResolver.delete(uri, null, null) } catch (_: Throwable) { }
                    throw error
                }
            } catch (_: Throwable) {
                false
            }
        }
    }
}
