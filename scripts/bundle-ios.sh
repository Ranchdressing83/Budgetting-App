#!/bin/bash
set -eo pipefail

for file in .xcode.env .xcode.env.local; do
  if [[ -f "$PROJECT_DIR/$file" ]]; then source "$PROJECT_DIR/$file"; fi
done

export PROJECT_ROOT="$PROJECT_DIR/.."
cd "$PROJECT_ROOT"
: "${NODE_BINARY:=node}"
export NODE_BINARY
export ENTRY_FILE="${ENTRY_FILE:-$("$NODE_BINARY" -e "require('expo/scripts/resolveAppEntry')" "$PROJECT_ROOT" ios absolute)}"
export CLI_PATH="${CLI_PATH:-$("$NODE_BINARY" --print "require.resolve('@expo/cli', { paths: [require.resolve('expo/package.json')] })")}"
export BUNDLE_COMMAND="${BUNDLE_COMMAND:-export:embed}"
if [[ -f "$PROJECT_DIR/.xcode.env.updates" ]]; then source "$PROJECT_DIR/.xcode.env.updates"; fi

# Xcode copies these intermediate resources into the app before signing.
export CONFIGURATION_BUILD_DIR="$TARGET_TEMP_DIR/Metro"
export UNLOCALIZED_RESOURCES_FOLDER_PATH=resources
export FORCE_BUNDLING=1
mkdir -p "$CONFIGURATION_BUILD_DIR/resources/assets"

react_native_script=$("$NODE_BINARY" --print "require.resolve('react-native/scripts/react-native-xcode.sh')")
/bin/bash "$react_native_script"

if [[ "$CONFIGURATION" = *Debug* && "$PLATFORM_NAME" != *simulator && -z "$SKIP_BUNDLING_METRO_IP" ]]; then
  cp "$CONFIGURATION_BUILD_DIR/resources/ip.txt" "$TARGET_BUILD_DIR/$WRAPPER_NAME/ip.txt"
fi
