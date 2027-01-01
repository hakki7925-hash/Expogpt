package expo.modules.nexus

import android.app.Activity
import android.app.ActivityManager
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.BatteryManager
import android.os.Build
import android.provider.Settings
import android.net.Uri
import android.view.WindowManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import kotlin.math.abs

class NexusModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NexusAndroid")

    AsyncFunction("getDeviceInfo") { getDeviceInfo() }
    AsyncFunction("getMemoryInfo") { getMemoryInfo() }
    AsyncFunction("getBatteryInfo") { getBatteryInfo() }
    AsyncFunction("getDisplayModes") { getDisplayModes() }
    AsyncFunction("getCpuInfo") { getCpuInfo() }
    AsyncFunction("getThermalInfo") { getThermalInfo() }
    AsyncFunction("setPreferredRefreshRate") { hz: Double -> setPreferredRefreshRate(hz) }
    AsyncFunction("getLaunchableApps") { getLaunchableApps() }
    AsyncFunction("prepareForGame") { prepareForGame() }
    AsyncFunction("launchGame") { pkg: String -> launchGame(pkg) }
    AsyncFunction("canDrawOverlays") { canDrawOverlays() }
    AsyncFunction("requestOverlayPermission") { requestOverlayPermission() }
    AsyncFunction("startHudOverlay") { startHudOverlay() }
    AsyncFunction("stopHudOverlay") { stopHudOverlay() }
    AsyncFunction("openAppManagementSettings") { openAppManagementSettings() }
  }

  private fun context() = appContext.reactContext ?: throw IllegalStateException("Android context is unavailable")

  private fun getDeviceInfo(): Map<String, String> {
    val soc = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      listOfNotNull(Build.SOC_MANUFACTURER, Build.SOC_MODEL).filter { it.isNotBlank() }.joinToString(" ")
    } else Build.HARDWARE
    return mapOf(
      "model" to "${Build.MANUFACTURER} ${Build.MODEL}".trim(),
      "soc" to soc.ifBlank { Build.HARDWARE.ifBlank { "Bilinmiyor" } },
      "android" to "Android ${Build.VERSION.RELEASE}"
    )
  }

  private fun getMemoryInfo(): Map<String, Any> {
    val manager = context().getSystemService(ActivityManager::class.java)
    val info = ActivityManager.MemoryInfo()
    manager.getMemoryInfo(info)
    return mapOf("total" to info.totalMem, "available" to info.availMem, "low" to info.lowMemory)
  }

  private fun getBatteryInfo(): Map<String, Any?> {
    val ctx = context()
    val battery = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
    val level = battery?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
    val scale = battery?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
    val temp = battery?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, -1) ?: -1
    return mapOf(
      "level" to if (level >= 0 && scale > 0) (level * 100 / scale) else null,
      "temperature" to if (temp >= 0) temp / 10.0 else null
    )
  }

  private fun display(): Display? {
    val activity = appContext.currentActivity ?: return null
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      activity.display
    } else {
      @Suppress("DEPRECATION")
      (activity.getSystemService(Activity.WINDOW_SERVICE) as WindowManager).defaultDisplay
    }
  }

  private fun getDisplayModes(): Map<String, Any> {
    val display = display() ?: return mapOf("current" to 0.0, "supported" to emptyList<Double>())
    val supported = display.supportedModes.map { it.refreshRate.toDouble() }.distinct().sorted()
    return mapOf("current" to display.refreshRate.toDouble(), "supported" to supported)
  }

  private fun setPreferredRefreshRate(hz: Double) {
    val activity = appContext.currentActivity ?: throw IllegalStateException("Aktif pencere bulunamadı")
    val display = display() ?: throw IllegalStateException("Ekran bilgisi alınamadı")
    val mode = display.supportedModes.minByOrNull { abs(it.refreshRate.toDouble() - hz) }
      ?: throw IllegalStateException("Desteklenen ekran modu bulunamadı")
    val attributes = activity.window.attributes
    attributes.preferredDisplayModeId = mode.modeId
    @Suppress("DEPRECATION")
    run { attributes.preferredRefreshRate = mode.refreshRate }
    activity.window.attributes = attributes
  }

  private fun readCpuGhz(): Double? {
    val values = mutableListOf<Double>()
    val maxCores = Runtime.getRuntime().availableProcessors().coerceAtMost(16)
    for (core in 0 until maxCores) {
      val paths = listOf(
        "/sys/devices/system/cpu/cpu$core/cpufreq/scaling_cur_freq",
        "/sys/devices/system/cpu/cpu$core/cpufreq/cpuinfo_cur_freq"
      )
      val khz = paths.firstNotNullOfOrNull { path ->
        try { java.io.File(path).readText().trim().toLongOrNull() } catch (_: Exception) { null }
      }
      if (khz != null && khz > 100_000) values.add(khz / 1_000_000.0)
    }
    return if (values.isEmpty()) null else values.average()
  }

  private fun getCpuInfo(): Map<String, Any?> = mapOf("ghz" to readCpuGhz())

  private fun getThermalInfo(): Map<String, Any?> {
    val candidates = mutableListOf<Pair<Int, Double>>()
    for (index in 0..60) {
      val base = java.io.File("/sys/class/thermal/thermal_zone$index")
      val type = try { java.io.File(base, "type").readText().trim().lowercase() } catch (_: Exception) { continue }
      val raw = try { java.io.File(base, "temp").readText().trim().toDouble() } catch (_: Exception) { continue }
      val celsius = if (raw > 1000) raw / 1000.0 else raw
      if (celsius !in 0.0..125.0) continue
      val score = when {
        "soc" in type || "cpu" in type || "tsens" in type || "ap" in type -> 5
        "gpu" in type -> 4
        else -> 1
      }
      candidates.add(score to celsius)
    }
    val best = candidates.maxByOrNull { it.first }
    if (best != null && best.first >= 4) {
      val label = if (best.first == 4) "GPU" else "SoC"
      return mapOf("celsius" to best.second, "source" to label)
    }
    val battery = getBatteryInfo()["temperature"] as? Double
    return mapOf("celsius" to battery, "source" to if (battery != null) "Pil" else "Yok")
  }

  private fun iconBase64(info: ApplicationInfo): String {
    return try {
      val drawable = context().packageManager.getApplicationIcon(info)
      val width = 96
      val height = 96
      val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      val canvas = android.graphics.Canvas(bitmap)
      drawable.setBounds(0, 0, width, height)
      drawable.draw(canvas)
      val output = ByteArrayOutputStream()
      bitmap.compress(Bitmap.CompressFormat.PNG, 90, output)
      bitmap.recycle()
      android.util.Base64.encodeToString(output.toByteArray(), android.util.Base64.NO_WRAP)
    } catch (_: Exception) { "" }
  }

  private fun getLaunchableApps(): List<Map<String, Any>> {
    val ctx = context()
    val pm = ctx.packageManager
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    val results = if (Build.VERSION.SDK_INT >= 33) {
      pm.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0L))
    } else {
      @Suppress("DEPRECATION")
      pm.queryIntentActivities(intent, 0)
    }
    return results.mapNotNull { resolve ->
      val info = resolve.activityInfo?.applicationInfo ?: return@mapNotNull null
      val pkg = info.packageName
      if (pkg == ctx.packageName) return@mapNotNull null
      val name = try { pm.getApplicationLabel(info).toString() } catch (_: Exception) { pkg }
      val isGame = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) info.category == ApplicationInfo.CATEGORY_GAME else false
      mapOf("pkg" to pkg, "name" to name, "isGame" to isGame, "icon" to iconBase64(info))
    }.distinctBy { it["pkg"] }.sortedBy { (it["name"] as String).lowercase() }
  }

  private fun prepareForGame(): Map<String, Any> {
    // Android's memory manager, not a third-party app, controls other apps' processes.
    // This garbage collection only targets NEXUS's own runtime before it moves to background.
    System.gc()
    return getMemoryInfo()
  }

  private fun launchGame(pkg: String) {
    val ctx = context()
    val launchIntent = ctx.packageManager.getLaunchIntentForPackage(pkg)
      ?: throw IllegalArgumentException("Bu uygulama başlatılamıyor veya artık yüklü değil.")
    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    ctx.startActivity(launchIntent)
  }

  private fun canDrawOverlays(): Boolean {
    val ctx = context()
    return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(ctx)
  }

  private fun requestOverlayPermission(): Boolean {
    val ctx = context()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(ctx)) return true
    val activity = appContext.currentActivity ?: throw IllegalStateException("İzin ekranı açılamadı")
    val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${ctx.packageName}"))
    activity.startActivity(intent)
    return false
  }

  private fun startHudOverlay(): Boolean {
    val ctx = context()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(ctx)) {
      requestOverlayPermission()
      return false
    }
    val intent = Intent(ctx, NexusHudService::class.java).setAction(NexusHudService.ACTION_START)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.startForegroundService(intent) else ctx.startService(intent)
    return true
  }

  private fun stopHudOverlay() {
    context().stopService(Intent(context(), NexusHudService::class.java))
  }

  private fun openAppManagementSettings() {
    val activity: Activity = appContext.currentActivity ?: throw IllegalStateException("Ayarlar açılamadı")
    activity.startActivity(Intent(Settings.ACTION_APPLICATION_SETTINGS))
  }
}
