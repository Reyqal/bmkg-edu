package id.go.bmkg.bmkg_edu_mobile

import android.media.AudioAttributes
import android.media.MediaPlayer
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val channelName = "bmkg_edu/audio"
    private var mediaPlayer: MediaPlayer? = null
    private var methodChannel: MethodChannel? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName)
        methodChannel = channel

        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "playAsset" -> {
                    val path = call.argument<String>("path")
                    if (path.isNullOrBlank()) {
                        result.error("INVALID_ARG", "Asset path is required", null)
                        return@setMethodCallHandler
                    }
                    try {
                        stopPlayer()
                        val afd = assets.openFd("flutter_assets/$path")
                        val player = MediaPlayer().apply {
                            setAudioAttributes(
                                AudioAttributes.Builder()
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                    .setUsage(AudioAttributes.USAGE_MEDIA)
                                    .build()
                            )
                            setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
                            afd.close()
                            setOnCompletionListener {
                                stopPlayer()
                                runOnUiThread {
                                    methodChannel?.invokeMethod("onComplete", null)
                                }
                            }
                            prepare()
                            start()
                        }
                        mediaPlayer = player
                        result.success(true)
                    } catch (e: Exception) {
                        stopPlayer()
                        result.error("PLAY_ERROR", e.message, null)
                    }
                }
                "stop" -> {
                    stopPlayer()
                    result.success(true)
                }
                else -> result.notImplemented()
            }
        }
    }

    private fun stopPlayer() {
        try {
            mediaPlayer?.apply {
                if (isPlaying) stop()
                reset()
                release()
            }
        } catch (_: Exception) {
        } finally {
            mediaPlayer = null
        }
    }

    override fun onDestroy() {
        stopPlayer()
        super.onDestroy()
    }
}
