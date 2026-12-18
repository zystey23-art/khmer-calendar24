#!/bin/bash
# Khmer Calendar installer for Mac
cd "$(dirname "$0")" || exit 1
APP="Khmer Calendar.app"
NEED="__ARCH__"
HAVE="$(uname -m)"
say_kh() { osascript -e "display dialog \"$1\" buttons {\"OK\"} default button 1 with title \"Khmer Calendar\"" >/dev/null 2>&1; }

if [ ! -d "$APP" ]; then
  say_kh "រកមិនឃើញកម្មវិធី។ សូមពន្លាឯកសារ zip ម្ដងទៀត រួចចុចឯកសារនេះពីក្នុងថតដដែល។"; exit 1
fi
if [ "$NEED" = "arm64" ] && [ "$HAVE" != "arm64" ]; then
  say_kh "Mac នេះជាឈីប Intel។ សូមទាញយកឯកសារ Khmer-Calendar-Mac-Intel.zip វិញ។"; exit 1
fi
if [ "$NEED" = "x86_64" ] && [ "$HAVE" = "arm64" ]; then
  say_kh "Mac នេះជាឈីប Apple (M1–M4)។ សូមទាញយកឯកសារ Khmer-Calendar-Mac-AppleChip.zip វិញ។"; exit 1
fi

echo "កំពុងដំឡើង Khmer Calendar..."
osascript -e 'quit app "Khmer Calendar"' >/dev/null 2>&1
sleep 1
for old in /Applications/Khmer\ Calendar*.app; do [ -d "$old" ] && rm -rf "$old"; done
ditto "$APP" "/Applications/$APP" || { say_kh "ចម្លងចូល Applications មិនបាន។"; exit 1; }
xattr -cr "/Applications/$APP"
codesign --force --deep -s - "/Applications/$APP" >/dev/null 2>&1
open "/Applications/$APP"
echo "ដំឡើងរួចរាល់! អាចបិទផ្ទាំងនេះបាន។"
say_kh "ដំឡើងរួចរាល់! ប្រតិទិនខ្មែរនឹងដាក់ជា wallpaper ក្នុងពេលបន្តិចទៀត។"
