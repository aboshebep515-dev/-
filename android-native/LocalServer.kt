package com.fawzan.heritage

import android.content.res.AssetManager
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.GZIPInputStream

/** Answers https://localhost inside the WebView, so the APK needs no external server. */
object LocalServer {
    private val allowedHosts = listOf("archive.org", "alfawzan.live", "ajurry.com", "waqfeya.net", "shamela.ws")
    private val proxyPaths = setOf("/api/archive-proxy", "/api/audio-stream", "/api/pdf-proxy")
    private val mimeTypes = mapOf(
        "html" to "text/html", "js" to "text/javascript", "mjs" to "text/javascript",
        "css" to "text/css", "json" to "application/json", "webmanifest" to "application/manifest+json",
        "png" to "image/png", "jpg" to "image/jpeg", "svg" to "image/svg+xml",
        "ico" to "image/x-icon", "woff2" to "font/woff2"
    )

    fun handle(assets: AssetManager, request: WebResourceRequest): WebResourceResponse? {
        val url = request.url
        if (url.host != "localhost") return null
        val path = url.path ?: "/"
        return try {
            when {
                path in proxyPaths -> proxy(url.getQueryParameter("url"), request.requestHeaders["Range"])
                path.startsWith("/api/books-corpus/") -> corpus(assets, path.substringAfterLast('/'))
                path.startsWith("/api/") -> error(404)
                else -> asset(assets, path.trimStart('/').ifEmpty { "index.html" })
            }
        } catch (_: Throwable) {
            error(502)
        }
    }

    private fun asset(assets: AssetManager, name: String): WebResourceResponse {
        if (name.contains("..")) return error(404)
        val file = if (name.substringAfterLast('/').contains('.')) name else "index.html"
        val mime = mimeTypes[file.substringAfterLast('.')] ?: "application/octet-stream"
        return WebResourceResponse(mime, "utf-8", assets.open("web/$file"))
    }

    private fun corpus(assets: AssetManager, name: String): WebResourceResponse {
        val id = name.removeSuffix(".json")
        if (id == "manifest") {
            return WebResourceResponse("application/json", "utf-8", assets.open("corpus/manifest.json"))
        }
        if (!Regex("book-\\d{2}(-v\\d+)?").matches(id)) return error(404)
        return WebResourceResponse("application/json", "utf-8", GZIPInputStream(assets.open("corpus/$id.json.gzbin")))
    }

    private fun allowed(url: URL) =
        url.protocol == "https" &&
            (url.port == -1 || url.port == 443) &&
            url.userInfo == null &&
            allowedHosts.any { url.host == it || url.host.endsWith(".$it") }

    private fun proxy(target: String?, range: String?): WebResourceResponse {
        var current = try {
            URL(target ?: return error(400))
        } catch (_: Throwable) {
            return error(400)
        }
        if (!allowed(current)) return error(403)

        for (hop in 0..5) {
            if (!allowed(current)) return error(403)
            val connection = try {
                (current.openConnection() as HttpURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = 20000
                    readTimeout = 30000
                    setRequestProperty("User-Agent", "FawzanHeritageArchive/1.0")
                    setRequestProperty("Accept-Encoding", "identity")
                    if (range != null) setRequestProperty("Range", range)
                }
            } catch (_: Throwable) {
                return error(502)
            }

            val status = try {
                connection.responseCode
            } catch (_: Throwable) {
                connection.disconnect()
                return error(502)
            }

            if (status in 300..399) {
                val location = connection.getHeaderField("Location")
                connection.disconnect()
                if (location.isNullOrBlank() || hop == 5) return error(502)
                val next = try { URL(current, location) } catch (_: Throwable) { return error(400) }
                if (!allowed(next)) return error(403)
                current = next
                continue
            }

            if (status !in listOf(200, 206) || !allowed(connection.url)) {
                connection.disconnect()
                return error(if (status >= 400) status else 502)
            }

            val headers = mutableMapOf("Accept-Ranges" to "bytes", "Cache-Control" to "no-store")
            connection.getHeaderField("Content-Length")?.let { headers["Content-Length"] = it }
            connection.getHeaderField("Content-Range")?.let { headers["Content-Range"] = it }
            val mime = connection.contentType?.substringBefore(';') ?: "application/octet-stream"
            return WebResourceResponse(
                mime, null, status, if (status == 206) "Partial Content" else "OK", headers, connection.inputStream
            )
        }
        return error(502)
    }

    private fun error(status: Int) = WebResourceResponse(
        "text/plain", "utf-8", status, "Error", emptyMap(), ByteArrayInputStream(ByteArray(0))
    )
}
