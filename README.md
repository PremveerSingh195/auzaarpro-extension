# 🛠️ Auzaar Pro · All-in-One Developer Tools

[![Sponsor on GitHub](https://img.shields.io/badge/Sponsor-PremveerSingh195-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/PremveerSingh195)
[![100% Free](https://img.shields.io/badge/Price-100%25%20Free-22c55e?style=for-the-badge)](https://github.com/sponsors/PremveerSingh195)

> **100% Free Forever — All 47 Tools Unlocked.**  
> Inspired by the architecture of **SuperDev Pro**, **Auzaar Pro** is a completely free, privacy-first modular browser developer and productivity toolbar built with **React 19, TypeScript, and Vite**, encapsulated in an isolated **Shadow DOM** with zero paywalls, trials, or license keys.

---

## 🌟 Initial Release: Screenshot Studio Pro 

For this initial version, **Auzaar Pro** launches with a flagship, pixel-perfect **Screenshot Studio**, alongside an expandable multi-tool architecture designed to host 10+ developer tools in one single extension.

### 📸 Screenshot Studio Capabilities

1. **Four Precision Capture Modes:**
   - 🖥️ **Visible Viewport (`⌘1` / `Ctrl+1`):** Instant capture of what is currently visible on screen.
   - ✂️ **Select Region / Area (`⌘2` / `Ctrl+2`):** Fullscreen interactive overlay with crosshair cursor, real-time dimension badges (`W × H px`), and high-DPI cropping.
   - 📜 **Full-Page Scroll & Stitch (`⌘3` / `Ctrl+3`):** Automatic progressive page scrolling that captures each section and stitches it onto a high-DPI canvas. **Includes smart sticky/fixed element detection** to prevent header duplication!
   - 🎯 **DOM Element Capture (`⌘4` / `Ctrl+4`):** Interactive element picker that highlights components on hover and captures their exact bounding box.

2. **Format & Quality Controls:**
   - **PNG:** Lossless quality with full transparency support.
   - **JPG / JPEG:** High-compression export with interactive quality slider (30% – 100%).
   - **WebP:** Modern web format for lightweight sharing.
   - **Delay Timer:** 0s (Instant), 3s, or 5s countdown with visual on-screen timer.
   - **Zero Self-Capture:** Automatically hides the Auzaar Pro drawer and launcher pill during capture so they never appear in the final screenshot.

3. **🎨 Annotate & Beautify Studio ("Annotate & Beautify"):**
   - ➔ **Arrow:** Draw directional arrows to highlight bugs or features.
   - ⬜ **Box / Rectangle:** Highlight areas with customizable color and stroke width.
   - ✍️ **Text:** Place callout text notes anywhere on the screenshot.
   - ✏️ **Pen:** Freehand sketching.
   - 🔒 **Privacy Blur / Mosaic:** Pixelate sensitive data (passwords, tokens, emails, keys).
   - 🌈 **Social Beautify Frame:**
     - macOS window title bar with traffic light dots.
     - Gradient backdrops (Aurora, Cyber Neon, Sunset Gold, Emerald, Midnight).
     - Adjustable padding and soft realistic drop shadow for Twitter/LinkedIn sharing.

4. **1-Click Export:**
   - 💾 **Download:** Formatted filename `auzaar-[domain]-[timestamp].[ext]`.
   - 📋 **Copy to Clipboard:** Direct copy using the HTML5 Clipboard API (`image/png`).

---

## 🏗️ 47-in-1 Multi-Tool Architecture

**Auzaar Pro** packages 47 developer, design, SEO, scraping, and productivity tools into one unified extension:

- 🛠️ **Developer Tools (8):** `api-tester`, `code-injection`, `cookie-editor`, `css-inspector`, `layout-tools`, `export-element`, `json-formatter`, `encoder-decoder`
- 🎨 **Design & Visual Tools (13):** `responsive-viewer`, `color-picker`, `color-palette`, `list-fonts`, `font-changer`, `ruler-measure`, `page-outliner`, `pattern-background`, `dark-mode`, `image-replacer`, `move-element`, `delete-element`, `live-text-editor`
- 📸 **Content & Export (3):** `screenshot`, `save-pdf`, `webpage-markdown`
- 🔍 **SEO & Website Analysis (5):** `seo-meta`, `page-speed`, `speed-test`, `site-stack`, `broken-link-checker`
- 📊 **Web Scraping & Data Extraction (4):** `web-scrape`, `table-capture`, `extract-images`, `email-finder`
- ⚡ **Productivity & Organization (6):** `tab-manager`, `todo`, `sticky-notes`, `url-opener`, `world-clock`, `qr-code`
- 🔴 **Reddit & Social Media (3):** `subreddit-insights`, `reddit-user-analyzer`, `cross-post-finder`
- ♿ **Accessibility & Reading (2):** `accessibility` (WCAG 2.1/2.2 AA/AAA), `reader-mode`
- 🤖 **AI Tools (1):** `ai-assistant` (Multi-Provider BYOK AI with Gemini, Claude, OpenAI, Groq, DeepSeek, Mistral, OpenRouter, Ollama)
- 🖥️ **Browser Utilities (2):** `picture-in-picture`, `clear-browsing-data`

Browse and launch any tool instantly via the global **⌘K** command palette or the expandable floating dock. Pin your favorite tools for instant access!

> 📄 **Looking for the Chrome Web Store listing copy?** Check [CHROME_STORE_DESCRIPTION.md](CHROME_STORE_DESCRIPTION.md).

---

## 🤖 AI Assistant (Multi-Provider Support)

The **AI Assistant** provides on-page contextual assistance, DOM code inspection, CSS suggestions, and summaries directly in your browser sidebar.

### 🌐 Supported AI Providers & Models
1. **Google Gemini (Official / Native REST API):**
   - Direct integration via official Google Gemini REST API (`generativelanguage.googleapis.com/v1beta`).
   - Obtain API key from [Google AI Studio](https://aistudio.google.com/apikey).
   - Models: `gemini-2.0-flash` (recommended default), `gemini-2.0-flash-lite`, `gemini-1.5-flash`, `gemini-1.5-pro`.
2. **Anthropic Claude (Native Messages API):**
   - Direct integration via Anthropic Messages API (`api.anthropic.com/v1/messages`).
   - Obtain API key from [Anthropic Console](https://console.anthropic.com/settings/keys).
   - Models: `claude-3-5-sonnet-latest`, `claude-3-5-haiku-latest`, `claude-3-opus-latest`.
3. **OpenAI:**
   - Official Chat Completions API (`api.openai.com/v1`).
   - Obtain API key from [OpenAI Platform](https://platform.openai.com/api-keys).
   - Models: `gpt-4o-mini`, `gpt-4o`, `o3-mini`, `gpt-4-turbo`.
4. **Groq (Ultra-Fast LPUs):**
   - High-throughput completions via Groq Cloud (`api.groq.com/openai/v1`).
   - Obtain API key from [Groq Console](https://console.groq.com/keys).
   - Models: `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `deepseek-r1-distill-llama-70b`.
5. **DeepSeek:**
   - DeepSeek native cloud endpoints (`api.deepseek.com`).
   - Obtain API key from [DeepSeek Platform](https://platform.deepseek.com/api_keys).
   - Models: `deepseek-chat` (V3), `deepseek-reasoner` (R1).
6. **Mistral AI:**
   - Official Mistral API (`api.mistral.ai/v1`).
   - Obtain API key from [Mistral Console](https://console.mistral.ai/api-keys/).
   - Models: `mistral-small-latest`, `mistral-large-latest`, `codestral-latest`.
7. **OpenRouter:**
   - Unified gateway to 200+ models with one key (`openrouter.ai/api/v1`).
   - Obtain API key from [OpenRouter](https://openrouter.ai/keys).
   - Models: `anthropic/claude-3.5-sonnet`, `google/gemini-2.0-flash-001`, `deepseek/deepseek-chat`.
8. **Custom / Local (Ollama & OpenAI-Compatible):**
   - Connect to local Ollama (`http://localhost:11434/v1`), LM Studio, LocalAI, vLLM, or self-hosted proxy.
   - API key is optional for local servers.
   - Models: `llama3.2`, `deepseek-r1`, `qwen2.5-coder`, `mistral`.

### ⚡ Key Features
- **Live Connection Test:** Test endpoint, API key validity, and model availability with real-time latency feedback before starting chat.
- **Per-Provider Credential Persistence:** Keeps keys and settings saved per provider so switching providers never wipes your credentials.
- **Password Visibility Toggle:** Show or hide sensitive API keys.
- **Webpage Context Toggle:** Attach active webpage headings, title, and body excerpt to your prompts for contextual assistance.
- **CSP Bypass Architecture:** Streams completions through extension background service worker so page Content Security Policies never block connections to external APIs or localhost.
- **Client-Side Security:** Keys are stored locally in the browser's `chrome.storage.local` and transmitted directly to the respective AI provider. They are never sent to external tracking servers or logged.

---

## ♿ Accessibility Audit Tool (WCAG 2.1 & 2.2 AA / AAA)

A built-in developer-grade accessibility scanner that audits the current webpage DOM, calculates an accurate deterministic accessibility score, maps findings to official W3C WCAG criteria, and offers actionable before/after remediation guides.

### 🔍 Comprehensive Auditing Capabilities
1. **WCAG Standards:**
   - **WCAG 2.1 AA** (Default industry benchmark)
   - **WCAG 2.2 AA** (Latest W3C standard)
   - **WCAG 2.2 AAA** (Enhanced strict mode with 7:1 normal / 4.5:1 large contrast thresholds)
2. **Accurate Color Contrast Engine:**
   - Official WCAG relative luminance formula.
   - Deep ancestor chain traversal with multi-layer alpha compositing (`compositeColors`).
   - Normal text (4.5:1 / 7:1) and large text (3:1 / 4.5:1) detection.
   - Intelligent accessible color generator (`getRecommendedColor`) suggesting a compliant foreground hex with 1-click copy.
   - Marks gradient and background-image elements as unverified rather than reporting false positives.
3. **Semantic & Structural Checks:**
   - **Page Title & Language:** Missing or empty `<title>` (WCAG 2.4.2), missing or invalid BCP 47 `lang` attribute (WCAG 3.1.1).
   - **Heading Structure:** Missing `<h1>` check, skipped heading levels (e.g. `<h1>` to `<h3>`), empty headings (WCAG 1.3.1, 2.4.6).
   - **Landmarks:** Missing `<main>` landmark, multiple `<main>` landmarks, top-level banner headers (WCAG 1.3.1, 2.4.1).
   - **Images & SVGs:** Missing `alt` attribute, distinction between valid decorative `alt=""` and interactive images with empty alt, uninformative alt text (filenames or generic labels), inline SVGs without title or aria-label (WCAG 1.1.1).
   - **Buttons & Links:** AccName 1.2 resolution, empty buttons, empty links, ambiguous link text ("read more", "click here") (WCAG 4.1.2, 2.4.4).
   - **Form Controls:** Missing labels, placeholder-only warning (placeholders are not accessible labels) (WCAG 3.3.2).
   - **ARIA & IDs:** Dangling `aria-labelledby` / `aria-describedby` references, duplicate IDs, positive `tabindex` disruption (WCAG 1.3.1, 4.1.1, 2.4.3).
   - **Iframes & Tables:** Missing iframe `title` attributes, data tables missing `<th>` header cells (WCAG 4.1.2, 1.3.1).
4. **Deterministic Scoring Model:**
   - 0 to 100 score with diminishing returns for repeated violations of the same rule (avoids unfairly tanking the score when one component repeats).
   - 100% testable and predictable: clean pages score 100, fixing an issue immediately raises the score upon rescanning.
5. **Interactive Element Highlighting:**
   - Targets the exact element on the page, smoothly scrolls it into view, and renders a pulsing outline with a floating banner in the Shadow DOM overlay.
   - 5-second auto-dismiss with hover pause; detects if an element has been detached from the DOM.
6. **Multi-Format Export & Sharing:**
   - 📋 **Copy Markdown:** Formatted report with summary tables, rule breakdowns, and fix blocks.
   - 💾 **Export JSON:** Full structured payload with metadata, metrics, and selectors.
   - 🌐 **Export HTML:** Standalone, beautifully styled self-contained HTML report with score badge and code comparisons.

---

## 🚀 How to Install in Google Chrome

1. **Build the extension** (already built in `./dist`):
   ```bash
   npm run build
   ```
2. Open Google Chrome and navigate to:
   ```text
   chrome://extensions/
   ```
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked** in the top left.
5. Select the project `dist` folder:
   ```text
   /Users/prem/Documents/coding/PersonalProjects/auzaar-pro/dist
   ```
6. **Auzaar Pro** is now installed! Pin it to your Chrome toolbar.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `⌘ + Shift + A` / `Ctrl + Shift + A` | Toggle Auzaar Pro Toolbar Drawer |
| `⌘ + 1` / `Ctrl + 1` | Capture Visible Viewport |
| `⌘ + 2` / `Ctrl + 2` | Capture Selected Region |
| `⌘ + 3` / `Ctrl + 3` | Capture Full Page (Scroll & Stitch) |
| `⌘ + 4` / `Ctrl + 4` | Capture Hovered DOM Element |
| `Esc` | Cancel Area Selection / Element Picker |

---

## 📦 Project Structure

```
auzaarpro-extension/
├── build.mjs                 # Multi-target Vite build bundler
├── package.json
├── tsconfig.json
├── public/
│   ├── manifest.json         # Chrome Manifest V3
│   └── icons/                # 16, 32, 48, 128px PNG icons
├── popup.html                # Extension action popup
├── src/
│   ├── background/           # Service Worker (captureVisibleTab, downloads, commands)
│   ├── content/              # Shadow DOM injector and root App
│   ├── popup/                # Popup toolbar action UI
│   ├── shell/                # Sidebar drawer, Floating launcher pill, Tools catalog
│   ├── tools/
│   │   ├── registry.ts       # Central multi-tool registry
│   │   ├── screenshot/       # Screenshot engine, overlays, studio modal
│   │   ├── ai-assistant/     # Multi-provider BYOK AI chat assistant
│   │   ├── accessibility/    # WCAG 2.1/2.2 audit engine & inspector
│   │   └── image-replacer/   # In-page image replacer with drag-and-drop & per-domain persistence
│   └── utils/
└── dist/                     # Ready-to-load Chrome Extension
```

---

## 💖 Sponsor Auzaar Pro

**Auzaar Pro** is 100% free for everyone — all 47 tools are unlocked with zero subscriptions, trials, or paywalls.  
If this extension helps you build faster, consider supporting ongoing development and maintenance:

👉 **[Sponsor on GitHub (@PremveerSingh195)](https://github.com/sponsors/PremveerSingh195)**

# auzaarpro-extension
