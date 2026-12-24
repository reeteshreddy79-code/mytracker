import Cocoa
import WebKit

final class GoalTrackApp: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler, WKUIDelegate {
    private var window: NSWindow!
    private var webView: WKWebView!
    private let appSupport = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("GoalTrack", isDirectory: true)
    private var dataURL: URL { appSupport.appendingPathComponent("goals.json") }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "goalStore")
        config.websiteDataStore = .default()
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1180, height: 790),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "GoalTrack"
        window.minSize = NSSize(width: 760, height: 570)
        window.contentView = webView
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        guard let html = Bundle.main.url(forResource: "GoalTrack", withExtension: "html") else {
            let alert = NSAlert()
            alert.messageText = "GoalTrack is missing its interface."
            alert.informativeText = "Rebuild GoalTrack using the included installer."
            alert.runModal()
            NSApp.terminate(nil)
            return
        }
        webView.loadFileURL(html, allowingReadAccessTo: html.deletingLastPathComponent())
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    private func jsString(_ value: String) -> String {
        guard let data = try? JSONEncoder().encode(value),
              let output = String(data: data, encoding: .utf8) else { return "\"\"" }
        return output.replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    }

    private func dispatch(_ code: String) { webView.evaluateJavaScript(code, completionHandler: nil) }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        do {
            if FileManager.default.fileExists(atPath: dataURL.path) {
                let contents = try String(contentsOf: dataURL, encoding: .utf8)
                guard !contents.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                    dispatch("window.nativeLoadFailed(" + jsString("The saved data file is empty. Restore a backup to continue.") + ")")
                    return
                }
                dispatch("window.nativeLoad(" + jsString(contents) + ")")
            } else {
                dispatch("window.nativeLoad(null)")
            }
        } catch {
            dispatch("window.nativeLoadFailed(" + jsString("Unable to read data: " + error.localizedDescription) + ")")
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url, url.isFileURL,
           let resource = Bundle.main.url(forResource: "GoalTrack", withExtension: "html"),
           url.standardizedFileURL == resource.standardizedFileURL {
            decisionHandler(.allow)
        } else { decisionHandler(.cancel) }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "goalStore", message.frameInfo.isMainFrame,
              let body = message.body as? [String: Any],
              let action = body["action"] as? String,
              let raw = body["data"] as? String else { return }
        let byteLimit = (action == "export" ? 100 : 20) * 1024 * 1024
        guard let data = raw.data(using: .utf8), data.count <= byteLimit else {
            if action == "export" {
                dispatch("notify(" + jsString("Export is too large.") + ", true)")
            } else {
                dispatch("window.nativeSaved(false, " + jsString("Data is too large to save.") + ")")
            }
            return
        }
        if action == "save" {
            do {
                // Preserve a readable, valid JSON file; writes are atomic.
                guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                      json["version"] as? Int == 1 else {
                    dispatch("window.nativeSaved(false, " + jsString("Invalid tracker data.") + ")")
                    return
                }
                try FileManager.default.createDirectory(at: appSupport, withIntermediateDirectories: true,
                                                        attributes: [.posixPermissions: 0o700])
                try data.write(to: dataURL, options: .atomic)
                try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: dataURL.path)
                dispatch("window.nativeSaved(true, '')")
            } catch {
                dispatch("window.nativeSaved(false, " + jsString("Could not save: " + error.localizedDescription) + ")")
            }
        } else if action == "export" {
            let panel = NSSavePanel()
            let isCSV = body["format"] as? String == "csv"
            let kind = body["kind"] as? String ?? "backup"
            let fileType = isCSV ? "csv" : "json"
            let fileLabel = isCSV ? (kind == "daily" ? "daily-summary" : "all-goal-records") : "backup"
            panel.title = isCSV ? "Download GoalTrack data" : "Export GoalTrack backup"
            let formatter = DateFormatter()
            formatter.locale = Locale(identifier: "en_US_POSIX")
            formatter.dateFormat = "yyyy-MM-dd"
            panel.nameFieldStringValue = "GoalTrack-" + fileLabel + "-" + formatter.string(from: Date()) + "." + fileType
            panel.allowedFileTypes = [fileType]
            panel.canCreateDirectories = true
            panel.beginSheetModal(for: window) { response in
                guard response == .OK, let url = panel.url else { return }
                do {
                    try data.write(to: url, options: .atomic)
                    self.dispatch("notify('Download saved.')")
                } catch {
                    self.dispatch("notify(" + self.jsString("Export failed: " + error.localizedDescription) + ", true)")
                }
            }
        }
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.title = "Restore GoalTrack backup"
        panel.allowsMultipleSelection = false
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        panel.allowedFileTypes = ["json"]
        panel.beginSheetModal(for: window) { response in
            completionHandler(response == .OK ? panel.urls : nil)
        }
    }
}

let app = NSApplication.shared
let delegate = GoalTrackApp()
app.delegate = delegate
app.setActivationPolicy(.regular)
let mainMenu = NSMenu()
let applicationItem = NSMenuItem()
mainMenu.addItem(applicationItem)
let applicationMenu = NSMenu()
applicationMenu.addItem(withTitle: "About GoalTrack", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
applicationMenu.addItem(.separator())
applicationMenu.addItem(withTitle: "Hide GoalTrack", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
applicationMenu.addItem(withTitle: "Quit GoalTrack", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
applicationItem.submenu = applicationMenu
let editItem = NSMenuItem()
editItem.title = "Edit"
mainMenu.addItem(editItem)
let editMenu = NSMenu(title: "Edit")
editMenu.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
editMenu.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
editMenu.addItem(.separator())
editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
editItem.submenu = editMenu
app.mainMenu = mainMenu
app.run()
