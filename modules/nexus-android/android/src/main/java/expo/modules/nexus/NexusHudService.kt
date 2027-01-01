package expo.modules.nexus

import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Gravity
import android.view.WindowManager
import android.widget.TextView
import android.provider.Settings

class NexusHudService : Service() {
  companion object {
    const val ACTION_START = "expo.modules.nexus.action.START_HUD"
    private const val CHANNEL_ID = "nexus_game_hud"
    private const val NOTIFICATION_ID = 2401
  }

  private val handler = Handler(Looper.getMainLooper())
  private var windowManager: WindowManager? = null
  private var hudView: TextView? = null
  private val refreshTask = object : Runnable {
    override fun run() {
      updateHud()
      handler.postDelayed(this, 1800)
    }
  }

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
    startForegroundCompat()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)) {
      addHudView()
      handler.post(refreshTask)
    } else {
      stopSelf()
    }
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    return START_STICKY
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(CHANNEL_ID, "NEXUS oyun HUD", NotificationManager.IMPORTANCE_MIN).apply {
        description = "Oyun sırasında performans göstergesinin çalıştığını bildirir."
      }
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
  }

  private fun startForegroundCompat() {
    val notification: Notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
        .setSmallIcon(android.R.drawable.ic_menu_info_details)
        .setContentTitle("NEXUS oyun HUD aktif")
        .setContentText("Performans göstergesi ekranda gösteriliyor.")
        .setOngoing(true)
        .build()
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
        .setSmallIcon(android.R.drawable.ic_menu_info_details)
        .setContentTitle("NEXUS oyun HUD aktif")
        .setContentText("Performans göstergesi ekranda gösteriliyor.")
        .setOngoing(true)
        .build()
    }
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(NOTIFICATION_ID, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private fun addHudView() {
    try {
      windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
      val hudText = TextView(this).apply {
        setTextColor(Color.WHITE)
        textSize = 10.5f
        typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        gravity = Gravity.CENTER
        maxLines = 1
        setPadding(dp(12), dp(7), dp(12), dp(7))
        background = GradientDrawable().apply {
          setColor(Color.argb(232, 13, 15, 20))
          cornerRadius = dp(16).toFloat()
          setStroke(dp(1), Color.argb(190, 255, 38, 74))
        }
        text = "NEXUS  •  HUD hazırlanıyor…"
      }
      hudView = hudText
      val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION")
        WindowManager.LayoutParams.TYPE_PHONE
      }
      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.MATCH_PARENT,
        dp(34),
        overlayType,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
          WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
          WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT
      ).apply {
        gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        y = dp(3)
      }
      windowManager?.addView(hudText, params)
    } catch (_: Exception) {
      stopSelf()
    }
  }

  private fun readCpuGhz(): Double? {
    val frequencies = mutableListOf<Double>()
    val cores = Runtime.getRuntime().availableProcessors().coerceAtMost(16)
    for (core in 0 until cores) {
      val candidates = listOf(
        "/sys/devices/system/cpu/cpu$core/cpufreq/scaling_cur_freq",
        "/sys/devices/system/cpu/cpu$core/cpufreq/cpuinfo_cur_freq"
      )
      val value = candidates.firstNotNullOfOrNull { path ->
        try { java.io.File(path).readText().trim().toLongOrNull() } catch (_: Exception) { null }
      }
      if (value != null && value > 100_000) frequencies.add(value / 1_000_000.0)
    }
    return if (frequencies.isEmpty()) null else frequencies.average()
  }

  private fun readTemperature(): Pair<Double?, String> {
    var best: Pair<Int, Double>? = null
    for (index in 0..60) {
      val base = java.io.File("/sys/class/thermal/thermal_zone$index")
      val type = try { java.io.File(base, "type").readText().trim().lowercase() } catch (_: Exception) { continue }
      val raw = try { java.io.File(base, "temp").readText().trim().toDouble() } catch (_: Exception) { continue }
      val value = if (raw > 1000) raw / 1000.0 else raw
      if (value !in 0.0..125.0) continue
      val score = when {
        "soc" in type || "cpu" in type || "tsens" in type || "ap" in type -> 5
        "gpu" in type -> 4
        else -> 1
      }
      if (best == null || score > best!!.first) best = score to value
    }
    if (best != null && best!!.first >= 4) return best!!.second to if (best!!.first == 4) "GPU" else "SoC"
    val battery = registerReceiver(null, android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED))
      ?.getIntExtra(android.os.BatteryManager.EXTRA_TEMPERATURE, -1) ?: -1
    return (if (battery >= 0) battery / 10.0 else null) to if (battery >= 0) "Pil" else "—"
  }

  private fun updateHud() {
    val display = try { (getSystemService(Context.WINDOW_SERVICE) as WindowManager).defaultDisplay.refreshRate } catch (_: Exception) { 0f }
    val cpu = readCpuGhz()?.let { String.format(java.util.Locale.US, "%.2fGHz", it) } ?: "CPU —"
    val (temp, source) = readTemperature()
    val tempText = temp?.let { "${it.toInt()}°C" } ?: "—"
    val manager = getSystemService(ActivityManager::class.java)
    val memory = ActivityManager.MemoryInfo()
    manager.getMemoryInfo(memory)
    val used = (memory.totalMem - memory.availMem).coerceAtLeast(0)
    val ramText = "RAM ${String.format(java.util.Locale.US, "%.1f", used / 1073741824.0)}/${String.format(java.util.Locale.US, "%.1f", memory.totalMem / 1073741824.0)}G"
    val hzText = if (display > 0) "${display.toInt()}Hz" else "Hz —"
    hudView?.text = "NEXUS   •   $hzText   •   $cpu   •   $source $tempText   •   $ramText"
  }

  override fun onDestroy() {
    handler.removeCallbacks(refreshTask)
    try { hudView?.let { windowManager?.removeView(it) } } catch (_: Exception) { }
    hudView = null
    windowManager = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null
}
