package uz.sihhat.partner

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.Dialog
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Message
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.SslErrorHandler
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors

class PartnerWebActivity : Activity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var splashOverlay: LinearLayout
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorMessageView: TextView

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    private var previewDialog: Dialog? = null
    private var printWebView: WebView? = null
    private var backInvokedCallback: OnBackInvokedCallback? = null

    private val downloadExecutor = Executors.newSingleThreadExecutor()
    private var lastBackPressedAt: Long = 0L
    private var initialPageLoaded: Boolean = false
    private var currentThemeIsDark: Boolean = true
    private var showingError: Boolean = false
    private var lastFailedUrl: String? = null

    companion object {
        private const val REQUEST_FILE_CHOOSER = 2041
        private const val MAX_BASE64_DOWNLOAD_BYTES = 35L * 1024L * 1024L
        private const val JS_BRIDGE_NAME = "SihhatPartnerBridge"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        setTheme(R.style.PartnerAppTheme)
        super.onCreate(savedInstanceState)

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        buildContentViews()
        applyThemeToSystemBars(isDark = true)
        configureWebView()
        registerBackNavigation()
        registerConnectivityObserver()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
            if (!webView.url.isNullOrBlank()) {
                initialPageLoaded = true
                splashOverlay.visibility = View.GONE
            } else {
                loadInitialPartnerPage(intent)
            }
        } else {
            loadInitialPartnerPage(intent)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val deepLink = intent.dataString
        if (!deepLink.isNullOrBlank()) {
            val resolved = PartnerUrlPolicy.resolveInitialUrl(
                intentUrl = deepLink,
                defaultPartnerUrl = BuildConfig.PARTNER_URL,
                configuredHost = BuildConfig.PARTNER_HOST,
            )
            hideErrorOverlay()
            webView.loadUrl(resolved)
        }
    }

    private fun loadInitialPartnerPage(sourceIntent: Intent?) {
        val targetUrl = PartnerUrlPolicy.resolveInitialUrl(
            intentUrl = sourceIntent?.dataString,
            defaultPartnerUrl = BuildConfig.PARTNER_URL,
            configuredHost = BuildConfig.PARTNER_HOST,
        )
        hideErrorOverlay()
        webView.loadUrl(targetUrl)
    }

    private fun dp(value: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics,
        ).toInt()
    }

    private fun buildContentViews() {
        rootContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
            setBackgroundColor(getColor(R.color.partner_dark_bg))
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            rootContainer.setOnApplyWindowInsetsListener { view, insets ->
                val barsAndIme = insets.getInsets(
                    WindowInsets.Type.systemBars() or WindowInsets.Type.ime(),
                )
                view.setPadding(
                    barsAndIme.left,
                    barsAndIme.top,
                    barsAndIme.right,
                    barsAndIme.bottom,
                )
                insets
            }
        } else {
            rootContainer.fitsSystemWindows = true
        }

        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
            )
            setBackgroundColor(getColor(R.color.partner_dark_bg))
            overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            isVerticalScrollBarEnabled = true
            isHorizontalScrollBarEnabled = false
        }
        rootContainer.addView(webView)

        progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                dp(3),
                Gravity.TOP,
            )
            max = 100
            progress = 0
            progressDrawable = getDrawable(R.drawable.progress_aurora)
            visibility = View.GONE
        }
        rootContainer.addView(progressBar)

        splashOverlay = buildSplashOverlay()
        rootContainer.addView(splashOverlay)

        errorOverlay = buildErrorOverlay()
        rootContainer.addView(errorOverlay)

        setContentView(rootContainer)
    }

    private fun buildSplashOverlay(): LinearLayout {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(32), dp(32), dp(32), dp(32))
            setBackgroundColor(getColor(R.color.partner_dark_bg))
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
            )
        }

        val logo = ImageView(this).apply {
            setImageResource(R.drawable.sihhat_logo)
            scaleType = ImageView.ScaleType.FIT_CENTER
            layoutParams = LinearLayout.LayoutParams(dp(92), dp(92)).apply {
                bottomMargin = dp(20)
            }
        }

        val title = TextView(this).apply {
            text = getString(R.string.app_name)
            setTextColor(getColor(R.color.partner_text_primary))
            textSize = 22f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            gravity = Gravity.CENTER
        }

        val subtitle = TextView(this).apply {
            text = getString(R.string.loading_subtitle)
            setTextColor(getColor(R.color.partner_text_muted))
            textSize = 14f
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(8)
                bottomMargin = dp(24)
            }
        }

        val spinner = ProgressBar(this).apply {
            isIndeterminate = true
            layoutParams = LinearLayout.LayoutParams(dp(30), dp(30))
        }

        layout.addView(logo)
        layout.addView(title)
        layout.addView(subtitle)
        layout.addView(spinner)
        return layout
    }

    private fun buildErrorOverlay(): LinearLayout {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(28), dp(28), dp(28), dp(28))
            setBackgroundColor(getColor(R.color.partner_dark_bg))
            visibility = View.GONE
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
            )
        }

        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(24), dp(28), dp(24), dp(24))
            background = GradientDrawable().apply {
                setColor(getColor(R.color.partner_dark_surface))
                cornerRadius = dp(20).toFloat()
                setStroke(dp(1), Color.parseColor("#2A3B66"))
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            )
        }

        val logo = ImageView(this).apply {
            setImageResource(R.drawable.sihhat_logo)
            scaleType = ImageView.ScaleType.FIT_CENTER
            layoutParams = LinearLayout.LayoutParams(dp(64), dp(64)).apply {
                bottomMargin = dp(16)
            }
        }

        val title = TextView(this).apply {
            text = getString(R.string.offline_title)
            setTextColor(getColor(R.color.partner_text_primary))
            textSize = 19f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            gravity = Gravity.CENTER
        }

        errorMessageView = TextView(this).apply {
            text = getString(R.string.offline_message)
            setTextColor(getColor(R.color.partner_text_muted))
            textSize = 14f
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(10)
                bottomMargin = dp(22)
            }
        }

        val retryButton = Button(this).apply {
            text = getString(R.string.retry_action)
            isAllCaps = false
            setTextColor(Color.WHITE)
            textSize = 15f
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
            background = GradientDrawable(
                GradientDrawable.Orientation.LEFT_RIGHT,
                intArrayOf(
                    getColor(R.color.partner_accent_indigo),
                    getColor(R.color.partner_accent_sky),
                ),
            ).apply {
                cornerRadius = dp(12).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(48),
            )
            setOnClickListener { retryCurrentOrHome() }
        }

        val homeButton = Button(this).apply {
            text = getString(R.string.home_action)
            isAllCaps = false
            setTextColor(getColor(R.color.partner_text_primary))
            textSize = 14f
            background = GradientDrawable().apply {
                setColor(Color.TRANSPARENT)
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#334155"))
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(44),
            ).apply {
                topMargin = dp(10)
            }
            setOnClickListener {
                hideErrorOverlay()
                webView.loadUrl(BuildConfig.PARTNER_URL)
            }
        }

        card.addView(logo)
        card.addView(title)
        card.addView(errorMessageView)
        card.addView(retryButton)
        card.addView(homeButton)
        layout.addView(card)
        return layout
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            mediaPlaybackRequiresUserGesture = false
            javaScriptCanOpenWindowsAutomatically = true
            setSupportMultipleWindows(true)
            loadWithOverviewMode = true
            useWideViewPort = true
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            userAgentString = PartnerUrlPolicy.buildUserAgent(
                defaultUserAgent = userAgentString,
                versionName = BuildConfig.VERSION_NAME,
            )
        }

        webView.addJavascriptInterface(PartnerJsBridge(), JS_BRIDGE_NAME)
        webView.webViewClient = PartnerWebViewClient()
        webView.webChromeClient = PartnerWebChromeClient()

        webView.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            handleWebDownload(url, userAgent, contentDisposition, mimeType)
        }
    }

    private fun dismissSplashOverlay() {
        if (initialPageLoaded) return
        initialPageLoaded = true
        splashOverlay.animate()
            .alpha(0f)
            .setDuration(180L)
            .withEndAction {
                splashOverlay.visibility = View.GONE
                splashOverlay.alpha = 1f
            }
            .start()
    }

    private fun showErrorOverlay(message: String, failedUrl: String?) {
        showingError = true
        lastFailedUrl = failedUrl
        dismissSplashOverlay()
        progressBar.visibility = View.GONE
        errorMessageView.text = message
        errorOverlay.visibility = View.VISIBLE
    }

    private fun hideErrorOverlay() {
        showingError = false
        errorOverlay.visibility = View.GONE
    }

    private fun retryCurrentOrHome() {
        hideErrorOverlay()
        val target = lastFailedUrl?.takeIf {
            PartnerUrlPolicy.classifyNavigation(it, BuildConfig.PARTNER_HOST) == NavigationAction.LOAD_IN_APP
        } ?: BuildConfig.PARTNER_URL
        lastFailedUrl = null
        webView.loadUrl(target)
    }

    private fun applyThemeToSystemBars(isDark: Boolean) {
        currentThemeIsDark = isDark
        val bgColor = getColor(if (isDark) R.color.partner_dark_bg else R.color.partner_light_bg)
        rootContainer.setBackgroundColor(bgColor)
        webView.setBackgroundColor(bgColor)

        @Suppress("DEPRECATION")
        run {
            window.statusBarColor = bgColor
            window.navigationBarColor = bgColor
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val controller = window.insetsController
            if (controller != null) {
                val flags = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                    WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                controller.setSystemBarsAppearance(if (isDark) 0 else flags, flags)
            }
        } else {
            @Suppress("DEPRECATION")
            var flags = window.decorView.systemUiVisibility
            @Suppress("DEPRECATION")
            val lightFlags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                } else {
                    0
                }
            flags = if (isDark) flags and lightFlags.inv() else flags or lightFlags
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = flags
        }
    }

    private fun injectNativeBridgeScript() {
        val script = """
            (function() {
              if (window.__sihhatPartnerBridgeReady) {
                try {
                  if (window.$JS_BRIDGE_NAME && window.$JS_BRIDGE_NAME.onThemeChanged) {
                    window.$JS_BRIDGE_NAME.onThemeChanged(document.documentElement.dataset.theme || 'dark');
                  }
                } catch (e) {}
                return;
              }
              window.__sihhatPartnerBridgeReady = true;

              function notifyTheme() {
                try {
                  var theme = (document.documentElement && document.documentElement.dataset && document.documentElement.dataset.theme) || 'dark';
                  if (window.$JS_BRIDGE_NAME && window.$JS_BRIDGE_NAME.onThemeChanged) {
                    window.$JS_BRIDGE_NAME.onThemeChanged(theme);
                  }
                } catch (e) {}
              }
              notifyTheme();
              try {
                new MutationObserver(notifyTheme).observe(document.documentElement, {
                  attributes: true,
                  attributeFilter: ['data-theme']
                });
              } catch (e) {}

              window.print = function() {
                try {
                  if (window.$JS_BRIDGE_NAME && window.$JS_BRIDGE_NAME.printPage) {
                    window.$JS_BRIDGE_NAME.printPage(document.title || 'Sihhat Hamkor');
                  }
                } catch (e) {}
              };

              var origOpen = window.open;
              window.open = function(url, target, features) {
                var cleanUrl = (url == null ? '' : String(url)).trim();
                if (cleanUrl === '' || cleanUrl === 'about:blank') {
                  var htmlBuffer = '';
                  var flushed = false;
                  function flushPrint() {
                    if (flushed) return;
                    flushed = true;
                    var titleMatch = /<title>([^<]+)<\/title>/i.exec(htmlBuffer);
                    var docTitle = (titleMatch && titleMatch[1]) ? titleMatch[1] : 'E-mehmon anketasi';
                    try {
                      if (window.$JS_BRIDGE_NAME && window.$JS_BRIDGE_NAME.printHtml) {
                        window.$JS_BRIDGE_NAME.printHtml(htmlBuffer, docTitle);
                      }
                    } catch (e) {}
                  }
                  return {
                    document: {
                      open: function() {},
                      write: function(chunk) { htmlBuffer += String(chunk || ''); },
                      writeln: function(chunk) { htmlBuffer += String(chunk || '') + '\n'; },
                      close: function() { flushPrint(); }
                    },
                    print: function() { flushPrint(); },
                    focus: function() {},
                    close: function() {}
                  };
                }
                if (cleanUrl.indexOf('data:image/') === 0) {
                  try {
                    if (window.$JS_BRIDGE_NAME && window.$JS_BRIDGE_NAME.openMediaPreview) {
                      window.$JS_BRIDGE_NAME.openMediaPreview(cleanUrl);
                      return null;
                    }
                  } catch (e) {}
                }
                return origOpen ? origOpen.call(window, url, target, features) : null;
              };

              function transferSpecialDownload(href, fileName) {
                if (!href || !window.$JS_BRIDGE_NAME || !window.$JS_BRIDGE_NAME.saveBase64Download) return false;
                if (href.indexOf('data:') === 0) {
                  window.$JS_BRIDGE_NAME.saveBase64Download(href, fileName || '', '');
                  return true;
                }
                if (href.indexOf('blob:') === 0) {
                  fetch(href)
                    .then(function(r) { return r.blob(); })
                    .then(function(blob) {
                      var reader = new FileReader();
                      reader.onloadend = function() {
                        if (typeof reader.result === 'string') {
                          window.$JS_BRIDGE_NAME.saveBase64Download(reader.result, fileName || '', blob.type || '');
                        }
                      };
                      reader.readAsDataURL(blob);
                    })
                    .catch(function() {});
                  return true;
                }
                return false;
              }

              var origAnchorClick = HTMLAnchorElement.prototype.click;
              HTMLAnchorElement.prototype.click = function() {
                try {
                  var href = this.getAttribute('href') || this.href || '';
                  if (href.indexOf('blob:') === 0 || href.indexOf('data:') === 0) {
                    if (transferSpecialDownload(href, this.getAttribute('download') || '')) {
                      return;
                    }
                  }
                } catch (e) {}
                return origAnchorClick.apply(this, arguments);
              };

              document.addEventListener('click', function(ev) {
                try {
                  var el = ev.target;
                  while (el && el.tagName !== 'A') el = el.parentElement;
                  if (!el) return;
                  var href = el.getAttribute('href') || el.href || '';
                  if (href.indexOf('blob:') === 0 || href.indexOf('data:') === 0) {
                    if (transferSpecialDownload(href, el.getAttribute('download') || '')) {
                      ev.preventDefault();
                    }
                  }
                } catch (e) {}
              }, true);
            })();
        """.trimIndent()
        webView.evaluateJavascript(script, null)
    }

    private fun openExternalUri(rawUrl: String) {
        val uri = runCatching { Uri.parse(rawUrl) }.getOrNull() ?: return
        val intent = when (uri.scheme?.lowercase()) {
            "tel" -> Intent(Intent.ACTION_DIAL, uri)
            "mailto", "sms" -> Intent(Intent.ACTION_SENDTO, uri)
            else -> Intent(Intent.ACTION_VIEW, uri).apply {
                addCategory(Intent.CATEGORY_BROWSABLE)
            }
        }
        runCatching { startActivity(intent) }
    }

    private fun handleWebDownload(
        url: String,
        userAgent: String?,
        contentDisposition: String?,
        mimeType: String?,
    ) {
        if (url.startsWith("data:")) {
            val fileName = PartnerUrlPolicy.sanitizeFileName(
                URLUtil.guessFileName(url, contentDisposition, mimeType),
                mimeType,
            )
            saveBase64Payload(url, fileName, mimeType.orEmpty())
            return
        }
        if (!url.startsWith("https://")) {
            return
        }

        val guessed = URLUtil.guessFileName(url, contentDisposition, mimeType)
        val fileName = PartnerUrlPolicy.sanitizeFileName(guessed, mimeType)
        runCatching {
            val request = DownloadManager.Request(Uri.parse(url)).apply {
                if (!mimeType.isNullOrBlank()) setMimeType(mimeType)
                val cookies = CookieManager.getInstance().getCookie(url)
                if (!cookies.isNullOrBlank()) addRequestHeader("Cookie", cookies)
                if (!userAgent.isNullOrBlank()) addRequestHeader("User-Agent", userAgent)
                setTitle(fileName)
                setDescription(getString(R.string.app_name))
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
            }
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(request)
            Toast.makeText(this, getString(R.string.download_started, fileName), Toast.LENGTH_SHORT).show()
        }.onFailure {
            Toast.makeText(this, getString(R.string.download_failed), Toast.LENGTH_LONG).show()
        }
    }

    private fun saveBase64Payload(dataUrl: String, suggestedName: String, fallbackMime: String) {
        downloadExecutor.execute {
            val result = runCatching {
                val comma = dataUrl.indexOf(',')
                if (comma <= 0) error("Invalid data URL")
                val header = dataUrl.substring(0, comma)
                val body = dataUrl.substring(comma + 1)
                val headerMime = header.removePrefix("data:").substringBefore(';').trim()
                val mime = headerMime.ifEmpty { fallbackMime.ifEmpty { "application/octet-stream" } }
                val estimatedBytes = (body.length.toLong() * 3L) / 4L
                if (estimatedBytes > MAX_BASE64_DOWNLOAD_BYTES) {
                    error("File exceeds limit")
                }
                val bytes = Base64.decode(body, Base64.DEFAULT)
                if (bytes.size.toLong() > MAX_BASE64_DOWNLOAD_BYTES) {
                    error("File exceeds limit")
                }
                val fileName = PartnerUrlPolicy.sanitizeFileName(suggestedName, mime)

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                        put(MediaStore.Downloads.MIME_TYPE, mime)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val resolver = contentResolver
                    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        ?: error("MediaStore insert failed")
                    resolver.openOutputStream(uri)?.use { out ->
                        out.write(bytes)
                    } ?: error("Output stream unavailable")
                    values.clear()
                    values.put(MediaStore.Downloads.IS_PENDING, 0)
                    resolver.update(uri, values, null, null)
                } else {
                    val dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: filesDir
                    if (!dir.exists()) dir.mkdirs()
                    val outFile = File(dir, fileName)
                    FileOutputStream(outFile).use { it.write(bytes) }
                }
                fileName
            }

            runOnUiThread {
                result.onSuccess { savedName ->
                    Toast.makeText(
                        this,
                        getString(R.string.download_saved, savedName),
                        Toast.LENGTH_LONG,
                    ).show()
                }.onFailure {
                    Toast.makeText(
                        this,
                        getString(R.string.download_failed),
                        Toast.LENGTH_LONG,
                    ).show()
                }
            }
        }
    }

    private fun startNativePrint(targetWebView: WebView, rawTitle: String?) {
        val jobName = rawTitle?.trim()?.takeIf { it.isNotEmpty() } ?: getString(R.string.app_name)
        val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
        val adapter = targetWebView.createPrintDocumentAdapter(jobName)
        printManager.print(jobName, adapter, PrintAttributes.Builder().build())
    }

    private fun printHtmlDocument(html: String, rawTitle: String?) {
        val jobName = rawTitle?.trim()?.takeIf { it.isNotEmpty() } ?: "E-mehmon anketasi"
        printWebView?.destroy()
        val offscreen = WebView(this).apply {
            settings.javaScriptEnabled = false
            settings.allowFileAccess = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView, url: String?) {
                    startNativePrint(view, jobName)
                }
            }
        }
        printWebView = offscreen
        offscreen.loadDataWithBaseURL(
            BuildConfig.PARTNER_URL,
            html,
            "text/html",
            "UTF-8",
            null,
        )
    }

    private fun showInAppMediaPreview(mediaUrl: String) {
        previewDialog?.dismiss()
        val dialog = Dialog(this, android.R.style.Theme_Black_NoTitleBar_Fullscreen)
        val container = FrameLayout(this).apply {
            setBackgroundColor(getColor(R.color.partner_dark_bg))
        }
        val childWeb = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
            )
            setBackgroundColor(getColor(R.color.partner_dark_bg))
            settings.javaScriptEnabled = false
            settings.allowFileAccess = false
            settings.builtInZoomControls = true
            settings.displayZoomControls = false
            settings.loadWithOverviewMode = true
            settings.useWideViewPort = true
            webViewClient = WebViewClient()
        }
        val closeButton = Button(this).apply {
            text = getString(R.string.close_preview)
            isAllCaps = false
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#CC141D38"))
                cornerRadius = dp(20).toFloat()
                setStroke(dp(1), Color.parseColor("#475569"))
            }
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                dp(40),
                Gravity.TOP or Gravity.END,
            ).apply {
                topMargin = dp(40)
                rightMargin = dp(16)
            }
            setOnClickListener { dialog.dismiss() }
        }
        container.addView(childWeb)
        container.addView(closeButton)
        dialog.setContentView(container)
        dialog.setOnDismissListener {
            childWeb.destroy()
            if (previewDialog === dialog) previewDialog = null
        }
        previewDialog = dialog
        dialog.show()
        childWeb.loadUrl(mediaUrl)
    }

    private fun registerBackNavigation() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val cb = OnBackInvokedCallback { handleBackNavigation() }
            backInvokedCallback = cb
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                cb,
            )
        }
    }

    @Deprecated("Handled alongside Android 13+ OnBackInvokedCallback")
    override fun onBackPressed() {
        handleBackNavigation()
    }

    private fun handleBackNavigation() {
        val activeDialog = previewDialog
        if (activeDialog != null && activeDialog.isShowing) {
            activeDialog.dismiss()
            return
        }
        if (showingError) {
            finish()
            return
        }
        if (webView.canGoBack()) {
            webView.goBack()
            return
        }
        val now = System.currentTimeMillis()
        if (now - lastBackPressedAt < 2000L) {
            finish()
        } else {
            lastBackPressedAt = now
            Toast.makeText(this, getString(R.string.press_back_again), Toast.LENGTH_SHORT).show()
        }
    }

    private fun registerConnectivityObserver() {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return
        val listener = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                runOnUiThread {
                    if (showingError) {
                        retryCurrentOrHome()
                    }
                }
            }
        }
        networkCallback = listener
        runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                cm.registerDefaultNetworkCallback(listener)
            } else {
                val request = NetworkRequest.Builder()
                    .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    .build()
                cm.registerNetworkCallback(request, listener)
            }
        }
    }

    private fun isTrustedOriginActive(): Boolean {
        return PartnerUrlPolicy.isTrustedBridgeOrigin(webView.url, BuildConfig.PARTNER_HOST)
    }

    private inner class PartnerJsBridge {
        @JavascriptInterface
        fun onThemeChanged(theme: String?) {
            runOnUiThread {
                if (!isTrustedOriginActive()) return@runOnUiThread
                val isDark = !theme.equals("light", ignoreCase = true)
                if (isDark != currentThemeIsDark) {
                    applyThemeToSystemBars(isDark)
                }
            }
        }

        @JavascriptInterface
        fun printPage(title: String?) {
            runOnUiThread {
                if (!isTrustedOriginActive()) return@runOnUiThread
                startNativePrint(webView, title)
            }
        }

        @JavascriptInterface
        fun printHtml(html: String?, title: String?) {
            val content = html?.takeIf { it.isNotBlank() } ?: return
            runOnUiThread {
                if (!isTrustedOriginActive()) return@runOnUiThread
                printHtmlDocument(content, title)
            }
        }

        @JavascriptInterface
        fun openMediaPreview(url: String?) {
            val target = url?.trim().orEmpty()
            if (target.isEmpty()) return
            runOnUiThread {
                if (!isTrustedOriginActive()) return@runOnUiThread
                if (target.startsWith("data:image/") || PartnerUrlPolicy.isTrustedBridgeOrigin(target, BuildConfig.PARTNER_HOST)) {
                    showInAppMediaPreview(target)
                }
            }
        }

        @JavascriptInterface
        fun saveBase64Download(dataUrl: String?, suggestedName: String?, mimeType: String?) {
            val payload = dataUrl?.takeIf { it.startsWith("data:") } ?: return
            runOnUiThread {
                if (!isTrustedOriginActive()) return@runOnUiThread
                saveBase64Payload(
                    dataUrl = payload,
                    suggestedName = suggestedName.orEmpty(),
                    fallbackMime = mimeType.orEmpty(),
                )
            }
        }
    }

    private inner class PartnerWebViewClient : WebViewClient() {
        override fun shouldOverrideUrlLoading(
            view: WebView,
            request: WebResourceRequest,
        ): Boolean {
            val targetUrl = request.url?.toString().orEmpty()
            return when (PartnerUrlPolicy.classifyNavigation(targetUrl, BuildConfig.PARTNER_HOST)) {
                NavigationAction.LOAD_IN_APP -> false
                NavigationAction.OPEN_EXTERNAL -> {
                    openExternalUri(targetUrl)
                    true
                }
                NavigationAction.BLOCK -> true
            }
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
            super.onPageStarted(view, url, favicon)
            if (PartnerUrlPolicy.classifyNavigation(url, BuildConfig.PARTNER_HOST) == NavigationAction.LOAD_IN_APP) {
                hideErrorOverlay()
                progressBar.visibility = View.VISIBLE
                progressBar.progress = 15
            }
        }

        override fun onPageFinished(view: WebView, url: String?) {
            super.onPageFinished(view, url)
            CookieManager.getInstance().flush()
            progressBar.visibility = View.GONE
            dismissSplashOverlay()
            if (PartnerUrlPolicy.isTrustedBridgeOrigin(url, BuildConfig.PARTNER_HOST)) {
                injectNativeBridgeScript()
            }
        }

        override fun onReceivedError(
            view: WebView,
            request: WebResourceRequest,
            error: WebResourceError,
        ) {
            super.onReceivedError(view, request, error)
            if (!request.isForMainFrame) return
            if (error.errorCode == ERROR_UNSUPPORTED_SCHEME) return
            showErrorOverlay(
                message = getString(R.string.offline_message),
                failedUrl = request.url?.toString(),
            )
        }

        override fun onReceivedSslError(
            view: WebView,
            handler: SslErrorHandler,
            error: SslError,
        ) {
            handler.cancel()
            showErrorOverlay(
                message = getString(R.string.ssl_error_message),
                failedUrl = error.url,
            )
        }
    }

    private inner class PartnerWebChromeClient : WebChromeClient() {
        override fun onProgressChanged(view: WebView, newProgress: Int) {
            super.onProgressChanged(view, newProgress)
            if (newProgress >= 100) {
                progressBar.visibility = View.GONE
                dismissSplashOverlay()
            } else {
                progressBar.visibility = View.VISIBLE
                progressBar.progress = newProgress
                if (newProgress >= 85) {
                    dismissSplashOverlay()
                }
            }
        }

        override fun onShowFileChooser(
            webView: WebView,
            callback: ValueCallback<Array<Uri>>,
            fileChooserParams: FileChooserParams,
        ): Boolean {
            filePathCallback?.onReceiveValue(null)
            filePathCallback = callback

            val mimeTypes = PartnerUrlPolicy.normalizeAcceptTypes(fileChooserParams.acceptTypes)
            val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                if (mimeTypes.size == 1) {
                    type = mimeTypes[0]
                } else {
                    type = "*/*"
                    if (mimeTypes.isNotEmpty()) {
                        putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes.toTypedArray())
                    }
                }
                if (fileChooserParams.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                }
            }

            return runCatching {
                @Suppress("DEPRECATION")
                startActivityForResult(
                    Intent.createChooser(intent, getString(R.string.app_name)),
                    REQUEST_FILE_CHOOSER,
                )
                true
            }.getOrElse {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = null
                false
            }
        }

        override fun onCreateWindow(
            view: WebView,
            isDialog: Boolean,
            isUserGesture: Boolean,
            resultMsg: Message?,
        ): Boolean {
            val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
            var handled = false
            val tempWebView = WebView(this@PartnerWebActivity).apply {
                settings.javaScriptEnabled = false
                settings.allowFileAccess = false
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        child: WebView,
                        request: WebResourceRequest,
                    ): Boolean {
                        if (!handled) {
                            handled = true
                            handlePopupUrl(request.url?.toString().orEmpty())
                            child.destroy()
                        }
                        return true
                    }

                    override fun onPageStarted(
                        child: WebView,
                        url: String?,
                        favicon: android.graphics.Bitmap?,
                    ) {
                        if (!handled && !url.isNullOrBlank() && url != "about:blank") {
                            handled = true
                            handlePopupUrl(url)
                            child.stopLoading()
                            child.destroy()
                        }
                    }
                }
            }
            transport.webView = tempWebView
            resultMsg.sendToTarget()
            return true
        }

        private fun handlePopupUrl(url: String) {
            if (url.startsWith("data:image/")) {
                showInAppMediaPreview(url)
                return
            }
            when (PartnerUrlPolicy.classifyNavigation(url, BuildConfig.PARTNER_HOST)) {
                NavigationAction.LOAD_IN_APP -> {
                    if (PartnerUrlPolicy.isPartnerMediaOrApiPath(runCatching { Uri.parse(url).path }.getOrNull())) {
                        showInAppMediaPreview(url)
                    } else {
                        webView.loadUrl(url)
                    }
                }
                NavigationAction.OPEN_EXTERNAL -> openExternalUri(url)
                NavigationAction.BLOCK -> Unit
            }
        }

        override fun onJsAlert(
            view: WebView,
            url: String?,
            message: String?,
            result: JsResult,
        ): Boolean {
            AlertDialog.Builder(this@PartnerWebActivity)
                .setTitle(getString(R.string.app_name))
                .setMessage(message.orEmpty())
                .setPositiveButton(R.string.dialog_ok) { _, _ -> result.confirm() }
                .setOnCancelListener { result.cancel() }
                .show()
            return true
        }

        override fun onJsConfirm(
            view: WebView,
            url: String?,
            message: String?,
            result: JsResult,
        ): Boolean {
            AlertDialog.Builder(this@PartnerWebActivity)
                .setTitle(getString(R.string.app_name))
                .setMessage(message.orEmpty())
                .setPositiveButton(R.string.dialog_confirm) { _, _ -> result.confirm() }
                .setNegativeButton(R.string.dialog_cancel) { _, _ -> result.cancel() }
                .setOnCancelListener { result.cancel() }
                .show()
            return true
        }

        override fun onJsPrompt(
            view: WebView,
            url: String?,
            message: String?,
            defaultValue: String?,
            result: JsPromptResult,
        ): Boolean {
            val input = EditText(this@PartnerWebActivity).apply {
                setText(defaultValue.orEmpty())
            }
            AlertDialog.Builder(this@PartnerWebActivity)
                .setTitle(getString(R.string.app_name))
                .setMessage(message.orEmpty())
                .setView(input)
                .setPositiveButton(R.string.dialog_confirm) { _, _ ->
                    result.confirm(input.text?.toString().orEmpty())
                }
                .setNegativeButton(R.string.dialog_cancel) { _, _ -> result.cancel() }
                .setOnCancelListener { result.cancel() }
                .show()
            return true
        }
    }

    @Deprecated("Standard WebView file chooser callback")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQUEST_FILE_CHOOSER) {
            val callback = filePathCallback
            filePathCallback = null
            if (callback == null) return

            if (resultCode != RESULT_OK || data == null) {
                callback.onReceiveValue(null)
                return
            }

            val uris = ArrayList<Uri>()
            val clipData = data.clipData
            if (clipData != null && clipData.itemCount > 0) {
                for (i in 0 until clipData.itemCount) {
                    clipData.getItemAt(i)?.uri?.let { uris.add(it) }
                }
            } else {
                data.data?.let { uris.add(it) }
            }
            callback.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onPause() {
        CookieManager.getInstance().flush()
        webView.onPause()
        super.onPause()
    }

    override fun onStop() {
        CookieManager.getInstance().flush()
        super.onStop()
    }

    override fun onDestroy() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            backInvokedCallback?.let { onBackInvokedDispatcher.unregisterOnBackInvokedCallback(it) }
            backInvokedCallback = null
        }
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        networkCallback?.let { runCatching { cm?.unregisterNetworkCallback(it) } }
        networkCallback = null
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        previewDialog?.dismiss()
        previewDialog = null
        printWebView?.destroy()
        printWebView = null
        downloadExecutor.shutdown()
        webView.removeJavascriptInterface(JS_BRIDGE_NAME)
        webView.destroy()
        super.onDestroy()
    }
}
