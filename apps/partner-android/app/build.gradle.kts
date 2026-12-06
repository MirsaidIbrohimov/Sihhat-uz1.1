import java.io.File
import java.net.URI
import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val partnerUrlRaw = (project.findProperty("partnerUrl") as? String)
    ?.trim()
    ?.takeIf { it.isNotEmpty() }
    ?: "https://www.sihhat.uz/hamkorlar"

val partnerUri = runCatching { URI(partnerUrlRaw) }.getOrNull()
    ?: error("partnerUrl noto'g'ri formatda: $partnerUrlRaw")

val partnerVersionName = (project.findProperty("partnerVersionName") as? String)
    ?.trim()
    ?.takeIf { it.isNotEmpty() }
    ?: "1.0.0"

val partnerVersionCode = (project.findProperty("partnerVersionCode") as? String)
    ?.trim()
    ?.toIntOrNull()
    ?: 14

fun findKeyPropertiesFile(): File? {
    val candidates = listOf(
        rootProject.file("key.properties"),
        rootProject.file("../mobile/android/key.properties"),
        rootProject.file("../../.local/android-signing/key.properties"),
    )
    return candidates.firstOrNull { it.isFile }
}

val releasePropertiesFile = findKeyPropertiesFile()
val releaseProperties = Properties().apply {
    if (releasePropertiesFile != null) {
        releasePropertiesFile.inputStream().use { load(it) }
    }
}

fun resolveStoreFile(): File? {
    val raw = releaseProperties.getProperty("storeFile")?.trim().orEmpty()
    if (raw.isEmpty() || releasePropertiesFile == null) return null
    val f = File(raw)
    return if (f.isAbsolute) f else File(releasePropertiesFile.parentFile, raw)
}

val resolvedStoreFile = resolveStoreFile()
val hasReleaseSigning = listOf("storeFile", "storePassword", "keyAlias", "keyPassword")
    .all { !releaseProperties.getProperty(it).isNullOrBlank() } && (resolvedStoreFile?.isFile == true)

val validateReleaseConfiguration = tasks.register("validateReleaseConfiguration") {
    doLast {
        check(hasReleaseSigning) {
            "Release imzolash sozlanmagan. npm run mobile:signing:init buyrug'ini bajaring yoki key.properties ni sozlang."
        }
        check(
            partnerUri.scheme == "https" &&
                !partnerUri.host.isNullOrBlank() &&
                partnerUri.rawUserInfo == null &&
                partnerUri.rawQuery == null &&
                partnerUri.rawFragment == null,
        ) {
            "Release partnerUrl oddiy HTTPS manzil bo'lishi kerak (masalan https://www.sihhat.uz/hamkorlar)."
        }
    }
}

tasks.configureEach {
    if (name == "preReleaseBuild") dependsOn(validateReleaseConfiguration)
}

android {
    namespace = "uz.sihhat.partner"
    compileSdk = 36

    defaultConfig {
        applicationId = "uz.sihhat.partner"
        minSdk = 24
        targetSdk = 36
        versionCode = partnerVersionCode
        versionName = partnerVersionName

        buildConfigField("String", "PARTNER_URL", "\"${partnerUrlRaw.replace("\"", "\\\"")}\"")
        buildConfigField("String", "PARTNER_HOST", "\"${(partnerUri.host ?: "www.sihhat.uz").lowercase()}\"")
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                keyAlias = releaseProperties.getProperty("keyAlias")
                keyPassword = releaseProperties.getProperty("keyPassword")
                storeFile = resolvedStoreFile
                storePassword = releaseProperties.getProperty("storePassword")
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
                enableV4Signing = true
            }
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            signingConfig = signingConfigs.findByName("release")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
