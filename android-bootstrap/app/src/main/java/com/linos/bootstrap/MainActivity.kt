package com.linos.bootstrap

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

/**
 * LinOS Mobile 초보자용 초기 설치 준비 앱 (Android APK)
 * F-Droid Termux / Termux:X11 / Firefox 설치 안내 및
 * proot-distro 한 줄 설치 명령 자동 복사 기능을 제공합니다.
 */
class MainActivity : Activity() {

    private var selectedDistro: String = "ubuntu"
    private lateinit var commandPreview: TextView
    private lateinit var repoInput: EditText

    private fun dp(value: Int): Int =
        TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics
        ).toInt()

    private fun buildInstallCommand(): String {
        val rawRepo = repoInput.text?.toString()?.trim().orEmpty()
        val url = if (rawRepo.isNotEmpty() && rawRepo.contains("/")) {
            "https://raw.githubusercontent.com/$rawRepo/main/public/install.sh"
        } else {
            "https://raw.githubusercontent.com/khk229241-art/android-rinux/main/public/install.sh"
        }
        return "curl -fsSL $url | LINOS_DISTRO=$selectedDistro bash"
    }

    private fun updatePreview() {
        commandPreview.text = buildInstallCommand()
    }

    private fun roundedBg(colorHex: String, radiusDp: Int = 14, strokeHex: String? = null): GradientDrawable =
        GradientDrawable().apply {
            setColor(Color.parseColor(colorHex))
            cornerRadius = dp(radiusDp).toFloat()
            if (strokeHex != null) {
                setStroke(dp(1), Color.parseColor(strokeHex))
            }
        }

    private fun makeStepCard(step: String, title: String, desc: String): LinearLayout =
        LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg("#FFFFFF", 16, "#E2E8F0")
            setPadding(dp(16), dp(14), dp(16), dp(14))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(12) }

            addView(TextView(this@MainActivity).apply {
                text = step
                setTextColor(Color.parseColor("#2563EB"))
                textSize = 11f
                setTypeface(typeface, Typeface.BOLD)
            })
            addView(TextView(this@MainActivity).apply {
                text = title
                setTextColor(Color.parseColor("#0F172A"))
                textSize = 15f
                setTypeface(typeface, Typeface.BOLD)
                setPadding(0, dp(2), 0, dp(4))
            })
            addView(TextView(this@MainActivity).apply {
                text = desc
                setTextColor(Color.parseColor("#475569"))
                textSize = 12.5f
                setLineSpacing(dp(2).toFloat(), 1f)
            })
        }

    private fun makeButton(label: String, bgHex: String, textHex: String, onClick: () -> Unit): Button =
        Button(this).apply {
            text = label
            isAllCaps = false
            setTextColor(Color.parseColor(textHex))
            textSize = 13f
            setTypeface(typeface, Typeface.BOLD)
            background = roundedBg(bgHex, 12)
            minHeight = dp(44)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(10) }
            setOnClickListener { onClick() }
        }

    private fun openUrl(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: Exception) {
            Toast.makeText(this, "브라우저를 열 수 없습니다: $url", Toast.LENGTH_SHORT).show()
        }
    }

    private fun openAppOrStore(pkgName: String, fallbackUrl: String) {
        val launch = packageManager.getLaunchIntentForPackage(pkgName)
        if (launch != null) {
            startActivity(launch)
        } else {
            Toast.makeText(this, "아직 설치되지 않아 다운로드 페이지로 이동합니다.", Toast.LENGTH_SHORT).show()
            openUrl(fallbackUrl)
        }
    }

    private fun copyCommand() {
        val cmd = buildInstallCommand()
        val cb = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cb.setPrimaryClip(ClipData.newPlainText("LinOS Termux Install", cmd))
        Toast.makeText(this, "복사 완료! Termux 화면을 길게 눌러 붙여넣으세요.", Toast.LENGTH_LONG).show()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#F6F7F9"))
            setPadding(dp(16), dp(24), dp(16), dp(32))
        }

        // Header
        root.addView(TextView(this).apply {
            text = "LinOS Mobile 설치 준비앱"
            setTextColor(Color.parseColor("#0F172A"))
            textSize = 22f
            setTypeface(typeface, Typeface.BOLD)
        })
        root.addView(TextView(this).apply {
            text = "완전 초보도 아래 1 → 4번 버튼만 순서대로 누르면 휴대폰에 리눅스를 설치할 수 있습니다."
            setTextColor(Color.parseColor("#475569"))
            textSize = 13f
            setPadding(0, dp(4), 0, dp(16))
        })

        // Step 1: Termux
        root.addView(makeStepCard(
            "1단계 · 필수 앱 설치",
            "Termux 공식 앱 받기 (F-Droid)",
            "주의: Google Play 스토어판 Termux는 오래되어 오류가 납니다. 반드시 아래 버튼으로 F-Droid 버전을 받아 설치하세요."
        ).apply {
            addView(makeButton("F-Droid에서 Termux 다운로드 열기", "#2563EB", "#FFFFFF") {
                openUrl("https://f-droid.org/packages/com.termux/")
            })
        })

        // Step 2: Termux:X11 & Firefox
        root.addView(makeStepCard(
            "2단계 · 화면 앱 & 브라우저",
            "Termux:X11 화면 앱 + Firefox 설치",
            "리눅스의 예쁜 바탕화면(아이폰 스타일 독 포함)을 휴대폰 화면에 띄워주는 앱과 기본 브라우저입니다."
        ).apply {
            addView(makeButton("Termux:X11 최신 APK 페이지 열기", "#0F172A", "#FFFFFF") {
                openUrl("https://github.com/termux/termux-x11/releases/latest")
            })
            addView(makeButton("Firefox Android APK 받기", "#EA580C", "#FFFFFF") {
                openUrl("https://download.mozilla.org/?product=fenix-latest&os=android&lang=ko")
            })
        })

        // Step 3: proot-distro 1-line link generator
        val step3 = makeStepCard(
            "3단계 · proot-distro 한 줄 명령 복사",
            "GitHub 저장소 주소 입력 후 복사",
            "본인의 GitHub 저장소(예: myid/linos-mobile)를 적고 배포판을 고르면 Termux에 붙여넣을 링크 명령이 만들어집니다."
        )
        repoInput = EditText(this).apply {
            setText("khk229241-art/android-rinux")
            hint = "아이디/저장소명 (예: khk229241-art/android-rinux)"
            setTextColor(Color.parseColor("#0F172A"))
            setHintTextColor(Color.parseColor("#94A3B8"))
            textSize = 13f
            background = roundedBg("#F8FAFC", 10, "#CBD5E1")
            setPadding(dp(12), dp(10), dp(12), dp(10))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(10) }
        }
        step3.addView(repoInput)

        val distroRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(8) }
        }
        val distros = listOf("ubuntu" to "Ubuntu", "debian" to "Debian", "arch" to "Arch", "alpine" to "Alpine")
        distros.forEach { (id, label) ->
            distroRow.addView(Button(this).apply {
                text = label
                isAllCaps = false
                textSize = 11.5f
                setTextColor(Color.parseColor("#0F172A"))
                background = roundedBg("#E2E8F0", 8)
                layoutParams = LinearLayout.LayoutParams(0, dp(36), 1f).apply {
                    marginEnd = dp(4)
                }
                setOnClickListener {
                    selectedDistro = id
                    updatePreview()
                }
            })
        }
        step3.addView(distroRow)

        commandPreview = TextView(this).apply {
            typeface = Typeface.MONOSPACE
            textSize = 11f
            setTextColor(Color.parseColor("#34D399"))
            background = roundedBg("#09090B", 10)
            setPadding(dp(12), dp(10), dp(12), dp(10))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(8) }
        }
        step3.addView(commandPreview)
        updatePreview()

        step3.addView(makeButton("설치 명령 복사하기", "#059669", "#FFFFFF") {
            updatePreview()
            copyCommand()
        })
        root.addView(step3)

        // Step 4: Launch Termux
        root.addView(makeStepCard(
            "4단계 · Termux 열고 붙여넣기",
            "붙여넣고 엔터만 치면 설치 끝!",
            "Termux 화면을 손가락으로 꾹 눌러 [Paste]를 선택하고 엔터(↵)를 누르세요. 중간에 [Y/n]이 뜨면 그냥 엔터 치면 됩니다. 끝나면 start-linos 를 입력하세요."
        ).apply {
            addView(makeButton("Termux 앱 바로 열기", "#1E293B", "#FFFFFF") {
                openAppOrStore("com.termux", "https://f-droid.org/packages/com.termux/")
            })
        })

        // Scroll container
        setContentView(ScrollView(this).apply {
            addView(root)
        })
    }
}
