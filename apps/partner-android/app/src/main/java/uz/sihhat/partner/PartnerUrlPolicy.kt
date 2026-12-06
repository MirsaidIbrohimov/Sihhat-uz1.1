package uz.sihhat.partner

import java.net.URI
import java.util.Locale

enum class NavigationAction {
    LOAD_IN_APP,
    OPEN_EXTERNAL,
    BLOCK,
}

object PartnerUrlPolicy {
    private val EXTERNAL_SCHEMES = setOf("tel", "mailto", "sms", "tg")
    private val MIME_EXTENSION_MAP = mapOf(
        "jpg" to "image/jpeg",
        "jpeg" to "image/jpeg",
        "png" to "image/png",
        "webp" to "image/webp",
        "gif" to "image/gif",
        "svg" to "image/svg+xml",
        "pdf" to "application/pdf",
        "csv" to "text/csv",
        "xlsx" to "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "xls" to "application/vnd.ms-excel",
        "doc" to "application/msword",
        "docx" to "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "mp4" to "video/mp4",
        "txt" to "text/plain",
        "zip" to "application/zip",
    )

    fun allowedHosts(configuredHost: String): Set<String> {
        val clean = configuredHost.trim().lowercase(Locale.US)
        if (clean.isEmpty()) return setOf("sihhat.uz", "www.sihhat.uz")
        val bare = clean.removePrefix("www.")
        return setOf(clean, bare, "www.$bare")
    }

    fun isPartnerHost(host: String?, configuredHost: String): Boolean {
        val clean = host?.trim()?.lowercase(Locale.US).orEmpty()
        if (clean.isEmpty()) return false
        return clean in allowedHosts(configuredHost)
    }

    fun isPartnerPanelPath(path: String?): Boolean {
        val p = path.orEmpty()
        return p == "/hamkorlar" || p.startsWith("/hamkorlar/")
    }

    fun isPartnerMediaOrApiPath(path: String?): Boolean {
        val p = path.orEmpty()
        return p == "/api" || p.startsWith("/api/") || p == "/media" || p.startsWith("/media/")
    }

    fun isTrustedBridgeOrigin(url: String?, configuredHost: String): Boolean {
        if (url.isNullOrBlank()) return false
        val uri = runCatching { URI(url) }.getOrNull() ?: return false
        if (!uri.scheme.equals("https", ignoreCase = true)) return false
        return isPartnerHost(uri.host, configuredHost)
    }

    fun classifyNavigation(url: String?, configuredHost: String): NavigationAction {
        if (url.isNullOrBlank()) return NavigationAction.BLOCK
        val trimmed = url.trim()
        val uri = runCatching { URI(trimmed) }.getOrNull() ?: return NavigationAction.BLOCK
        val scheme = uri.scheme?.lowercase(Locale.US).orEmpty()

        if (scheme in EXTERNAL_SCHEMES) {
            return NavigationAction.OPEN_EXTERNAL
        }

        if (scheme == "https") {
            if (isPartnerHost(uri.host, configuredHost)) {
                val path = uri.rawPath.orEmpty()
                return if (isPartnerPanelPath(path) || isPartnerMediaOrApiPath(path)) {
                    NavigationAction.LOAD_IN_APP
                } else {
                    NavigationAction.OPEN_EXTERNAL
                }
            }
            return NavigationAction.OPEN_EXTERNAL
        }

        return NavigationAction.BLOCK
    }

    fun resolveInitialUrl(
        intentUrl: String?,
        defaultPartnerUrl: String,
        configuredHost: String,
    ): String {
        val candidate = intentUrl?.trim().orEmpty()
        if (candidate.isEmpty()) return defaultPartnerUrl
        val uri = runCatching { URI(candidate) }.getOrNull() ?: return defaultPartnerUrl
        if (!uri.scheme.equals("https", ignoreCase = true)) return defaultPartnerUrl
        if (!isPartnerHost(uri.host, configuredHost)) return defaultPartnerUrl
        if (!isPartnerPanelPath(uri.rawPath)) return defaultPartnerUrl

        val defaultUri = runCatching { URI(defaultPartnerUrl) }.getOrNull()
        val targetHost = defaultUri?.host?.takeIf { it.isNotBlank() } ?: uri.host
        val query = uri.rawQuery?.let { "?$it" }.orEmpty()
        val fragment = uri.rawFragment?.let { "#$it" }.orEmpty()
        return "https://$targetHost${uri.rawPath}$query$fragment"
    }

    fun buildUserAgent(defaultUserAgent: String, versionName: String): String {
        val cleaned = defaultUserAgent
            .replace(Regex(";\\s*wv(?=\\))", RegexOption.IGNORE_CASE), "")
            .replace(Regex("\\s{2,}"), " ")
            .trim()
        val token = "SihhatHamkorAPK/${versionName.trim().ifEmpty { "1.0.0" }}"
        return if (cleaned.contains("SihhatHamkorAPK/")) cleaned else "$cleaned $token".trim()
    }

    fun sanitizeFileName(rawName: String?, mimeType: String? = null): String {
        val base = rawName
            .orEmpty()
            .substringAfterLast('/')
            .substringAfterLast('\\')
            .replace(Regex("[\\u0000-\\u001F<>:\"|?*]"), "_")
            .replace(Regex("\\.{2,}"), "_")
            .trim()
            .trim('.', '_', ' ')
            .take(120)

        val safeBase = if (base.isEmpty()) "sihhat-hamkor-fayl" else base
        if (safeBase.contains('.') && safeBase.substringAfterLast('.').length in 1..6) {
            return safeBase
        }
        val inferredExt = extensionForMime(mimeType)
        return if (inferredExt != null) "$safeBase.$inferredExt" else safeBase
    }

    fun extensionForMime(mimeType: String?): String? {
        val clean = mimeType?.substringBefore(';')?.trim()?.lowercase(Locale.US).orEmpty()
        return when (clean) {
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" -> "xlsx"
            "application/vnd.ms-excel" -> "xls"
            "text/csv", "application/csv" -> "csv"
            "application/pdf" -> "pdf"
            "image/jpeg" -> "jpg"
            "image/png" -> "png"
            "image/webp" -> "webp"
            "image/gif" -> "gif"
            "video/mp4" -> "mp4"
            "text/plain" -> "txt"
            "application/zip" -> "zip"
            else -> null
        }
    }

    fun normalizeAcceptTypes(acceptTypes: Array<String>?): List<String> {
        if (acceptTypes.isNullOrEmpty()) return emptyList()
        val out = LinkedHashSet<String>()
        for (rawEntry in acceptTypes) {
            for (token in rawEntry.split(',')) {
                val item = token.trim().lowercase(Locale.US)
                if (item.isEmpty()) continue
                if (item.contains('/')) {
                    out.add(item)
                } else {
                    val ext = item.removePrefix(".")
                    MIME_EXTENSION_MAP[ext]?.let { out.add(it) }
                }
            }
        }
        return out.toList()
    }
}
