/**
 * Expo config plugin — iOS Birthday Widget extension.
 *
 * What this plugin does during `expo prebuild` / EAS build:
 *   1. Adds the App Group entitlement to the main app target so it can write
 *      to shared UserDefaults (read by the widget extension).
 *   2. Creates the Swift source files for the widget extension under
 *      ios/<projectName>BirthdayWidget/.
 *   3. Adds a new widget extension target to the Xcode project.
 *
 * Usage — add to app.json plugins array:
 *   ["./plugins/withBirthdayWidget"]
 *
 * After prebuild, open the generated ios/ workspace in Xcode to verify the
 * target "BirthdayReminderWidget" appears and builds correctly.
 */

const {
  withEntitlementsPlist,
  withXcodeProject,
  IOSConfig,
} = require('@expo/config-plugins');
const path = require('path');
const fs = require('fs');

const APP_GROUP = 'group.app.rork.birthday-reminder-countdown';
const EXTENSION_NAME = 'BirthdayReminderWidget';
const BUNDLE_ID_SUFFIX = '.widget';

// ---------------------------------------------------------------------------
// Swift source templates
// ---------------------------------------------------------------------------

function bundleSwiftContent(mainBundleId) {
  return `import WidgetKit
import SwiftUI

@main
struct BirthdayReminderWidgetBundle: WidgetBundle {
  var body: some Widget {
    BirthdayReminderWidget()
  }
}
`;
}

function widgetSwiftContent(appGroup) {
  return `import WidgetKit
import SwiftUI

// Matches WidgetBirthday interface in utils/widget-data.ts
struct WidgetBirthday: Codable, Identifiable {
  var id: String { name + "\\(daysUntil)" }
  let name: String
  let daysUntil: Int
  let relationship: String
  let turningAge: Int?
}

struct BirthdayEntry: TimelineEntry {
  let date: Date
  let birthdays: [WidgetBirthday]
}

struct BirthdayTimelineProvider: TimelineProvider {
  func placeholder(in context: Context) -> BirthdayEntry {
    BirthdayEntry(date: .now, birthdays: [
      WidgetBirthday(name: "Alex", daysUntil: 3, relationship: "Friend", turningAge: 25)
    ])
  }

  func getSnapshot(in context: Context, completion: @escaping (BirthdayEntry) -> Void) {
    completion(loadEntry())
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<BirthdayEntry>) -> Void) {
    let entry = loadEntry()
    // Refresh every 30 minutes
    let next = Calendar.current.date(byAdding: .minute, value: 30, to: .now) ?? .now
    completion(Timeline(entries: [entry], policy: .after(next)))
  }

  private func loadEntry() -> BirthdayEntry {
    let defaults = UserDefaults(suiteName: "${appGroup}")
    let json = defaults?.string(forKey: "widgetBirthdays") ?? "[]"
    let data = json.data(using: .utf8) ?? Data()
    let birthdays = (try? JSONDecoder().decode([WidgetBirthday].self, from: data)) ?? []
    return BirthdayEntry(date: .now, birthdays: birthdays)
  }
}

struct BirthdayReminderWidget: Widget {
  let kind: String = "BirthdayReminderWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: BirthdayTimelineProvider()) { entry in
      BirthdayWidgetView(entry: entry)
    }
    .configurationDisplayName("Next Birthday")
    .description("See who has a birthday coming up.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}
`;
}

function widgetViewSwiftContent() {
  return `import SwiftUI
import WidgetKit

private let purple = Color(red: 0.54, green: 0.17, blue: 0.89)

struct BirthdayWidgetView: View {
  var entry: BirthdayEntry
  @Environment(\\.widgetFamily) var family

  var body: some View {
    if entry.birthdays.isEmpty {
      emptyView
    } else {
      filledView
    }
  }

  private var emptyView: some View {
    VStack(spacing: 6) {
      Text("🎂").font(.title)
      Text("No upcoming\\nbirthdays")
        .font(.caption)
        .multilineTextAlignment(.center)
        .foregroundColor(.secondary)
    }
    .padding()
    .containerBackground(.white, for: .widget)
  }

  private var filledView: some View {
    VStack(alignment: .leading, spacing: 0) {
      // Header
      HStack(spacing: 4) {
        Text("🎂").font(.system(size: 14))
        Text("Upcoming")
          .font(.system(size: 11, weight: .bold))
          .foregroundColor(purple)
        Spacer()
      }
      .padding(.bottom, 8)

      ForEach(Array(entry.birthdays.prefix(family == .systemSmall ? 1 : 2))) { b in
        birthdayRow(b)
      }
      Spacer(minLength: 0)
    }
    .padding(14)
    .containerBackground(.white, for: .widget)
  }

  @ViewBuilder
  private func birthdayRow(_ b: WidgetBirthday) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      HStack {
        Text(b.name)
          .font(.system(size: 14, weight: .bold))
          .lineLimit(1)
        Spacer()
        Text(daysLabel(b.daysUntil))
          .font(.system(size: 12, weight: .semibold))
          .foregroundColor(purple)
      }
      HStack {
        Text(b.relationship)
          .font(.system(size: 11))
          .foregroundColor(.secondary)
        if let age = b.turningAge {
          Text("· Turning \\(age)")
            .font(.system(size: 11))
            .foregroundColor(.secondary)
        }
      }
    }
    .padding(8)
    .background(Color(red: 0.95, green: 0.94, blue: 1.0))
    .cornerRadius(10)
    .padding(.bottom, 6)
  }

  private func daysLabel(_ days: Int) -> String {
    if days == 0 { return "Today! 🎂" }
    if days == 1 { return "Tomorrow" }
    return "\\(days) days"
  }
}
`;
}

function infoPlistContent(extensionName, mainBundleId) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>$(DEVELOPMENT_LANGUAGE)</string>
  <key>CFBundleDisplayName</key>
  <string>${extensionName}</string>
  <key>CFBundleExecutable</key>
  <string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>$(PRODUCT_NAME)</string>
  <key>CFBundlePackageType</key>
  <string>XPC!</string>
  <key>CFBundleShortVersionString</key>
  <string>$(MARKETING_VERSION)</string>
  <key>CFBundleVersion</key>
  <string>$(CURRENT_PROJECT_VERSION)</string>
  <key>NSExtension</key>
  <dict>
    <key>NSExtensionPointIdentifier</key>
    <string>com.apple.widgetkit-extension</string>
  </dict>
</dict>
</plist>
`;
}

// ---------------------------------------------------------------------------
// Plugin steps
// ---------------------------------------------------------------------------

/** Step 1 — add App Group entitlement to the main app target */
const withAppGroupEntitlement = config => {
  return withEntitlementsPlist(config, mod => {
    const groups = mod.modResults['com.apple.security.application-groups'] ?? [];
    if (!groups.includes(APP_GROUP)) {
      mod.modResults['com.apple.security.application-groups'] = [...groups, APP_GROUP];
    }
    return mod;
  });
};

/** Step 2 — write Swift source files for the widget extension */
const withWidgetSourceFiles = config => {
  return withXcodeProject(config, async mod => {
    const projectRoot = mod.modRequest.projectRoot;
    const iosRoot = path.join(projectRoot, 'ios');
    const extDir = path.join(iosRoot, EXTENSION_NAME);

    // Create extension directory
    fs.mkdirSync(extDir, { recursive: true });

    const mainBundleId = mod.ios?.bundleIdentifier ?? 'app.rork.birthday-reminder-countdown';

    // Write Swift source files
    fs.writeFileSync(
      path.join(extDir, `${EXTENSION_NAME}Bundle.swift`),
      bundleSwiftContent(mainBundleId)
    );
    fs.writeFileSync(
      path.join(extDir, `${EXTENSION_NAME}.swift`),
      widgetSwiftContent(APP_GROUP)
    );
    fs.writeFileSync(
      path.join(extDir, `${EXTENSION_NAME}View.swift`),
      widgetViewSwiftContent()
    );
    fs.writeFileSync(
      path.join(extDir, 'Info.plist'),
      infoPlistContent(EXTENSION_NAME, mainBundleId)
    );

    // ---------------------------------------------------------------------------
    // Add the extension target to the Xcode project
    // ---------------------------------------------------------------------------
    const xcodeProject = mod.modResults;
    const targetName = EXTENSION_NAME;

    // Only add the target once
    const existingTargets = xcodeProject.pbxNativeTargetSection();
    const alreadyAdded = Object.values(existingTargets).some(
      t => t && typeof t === 'object' && t.name === targetName
    );

    if (!alreadyAdded) {
      // Add widget extension target using expo config-plugins helper
      IOSConfig.XcodeUtils.addBuildPhaseToTarget;

      const targetUUID = xcodeProject.generateUuid();
      const productFileUUID = xcodeProject.generateUuid();
      const productName = targetName;

      // Add file reference for the extension product
      xcodeProject.addProductFile(
        `${productName}.appex`,
        { group: 'Products', target: targetName }
      );

      // Add Swift source files to the project
      const sourceFiles = [
        `${EXTENSION_NAME}Bundle.swift`,
        `${EXTENSION_NAME}.swift`,
        `${EXTENSION_NAME}View.swift`,
      ];

      const groupKey = xcodeProject.pbxCreateGroup(targetName, `"${EXTENSION_NAME}"`);

      sourceFiles.forEach(f => {
        xcodeProject.addSourceFile(
          path.join(EXTENSION_NAME, f),
          { target: targetName },
          groupKey
        );
      });

      xcodeProject.addResourceFile(
        path.join(EXTENSION_NAME, 'Info.plist'),
        { target: targetName },
        groupKey
      );
    }

    return mod;
  });
};

/** Compose both steps into a single plugin */
const withBirthdayWidget = config => {
  config = withAppGroupEntitlement(config);
  config = withWidgetSourceFiles(config);
  return config;
};

module.exports = withBirthdayWidget;
