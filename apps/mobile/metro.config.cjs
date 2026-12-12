const { getDefaultConfig } = require("expo/metro-config");
const fs = require("node:fs");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
config.watchFolders = [
  path.resolve(__dirname, "../../packages"),
  path.resolve(__dirname, "../../node_modules"),
  fs.realpathSync(path.resolve(__dirname, "node_modules/expo-router")),
  fs.realpathSync(
    path.resolve(__dirname, "node_modules/@expo/metro-runtime"),
  ),
  fs.realpathSync(path.resolve(__dirname, "node_modules/react")),
  fs.realpathSync(path.resolve(__dirname, "node_modules/react-native-web")),
  fs.realpathSync(path.resolve(__dirname, "node_modules/expo-status-bar")),
  fs.realpathSync(path.resolve(__dirname, "node_modules/zustand")),
  fs.realpathSync(path.resolve(__dirname, "../../node_modules/styleq")),
  path.resolve(__dirname, "../../node_modules/styleq"),
  path.resolve(__dirname, "../../node_modules/styleq/dist"),
  fs.realpathSync(
    path.resolve(__dirname, "node_modules/@tanstack/react-query"),
  ),
  fs.realpathSync(
    path.resolve(__dirname, "../../node_modules/@tanstack/query-core"),
  ),
  fs.realpathSync(path.resolve(__dirname, "../../node_modules/@babel/runtime")),
];
config.resolver.unstable_enableSymlinks = false;
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, "node_modules"),
  path.resolve(__dirname, "../../node_modules"),
];
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === "styleq" ||
    moduleName === "styleq/transform-localize-style"
  ) {
    const entryName =
      moduleName === "styleq"
        ? "dist/styleq.js"
        : "dist/transform-localize-style.js";
    return {
      filePath: path.resolve(
        fs.realpathSync(path.resolve(__dirname, "node_modules/styleq")),
        entryName,
      ),
      type: "sourceFile",
    };
  }
  if (moduleName === "@tanstack/react-query") {
    return {
      filePath: path.resolve(
        __dirname,
        "node_modules/@tanstack/react-query/build/modern/index.js",
      ),
      type: "sourceFile",
    };
  }
  if (moduleName === "@tanstack/query-core") {
    return {
      filePath: path.resolve(
        __dirname,
        "../../node_modules/@tanstack/query-core/build/modern/index.js",
      ),
      type: "sourceFile",
    };
  }
  if (moduleName === "zustand") {
    return {
      filePath: path.resolve(__dirname, "node_modules/zustand/index.js"),
      type: "sourceFile",
    };
  }
  if (moduleName === "expo-status-bar") {
    return {
      filePath: path.resolve(
        __dirname,
        "node_modules/expo-status-bar/src/StatusBar.ts",
      ),
      type: "sourceFile",
    };
  }
  if (moduleName.startsWith("@babel/runtime/")) {
    const candidate = path.resolve(
      __dirname,
      "../../node_modules/@babel/runtime",
      moduleName.slice("@babel/runtime/".length),
    );
    return {
      filePath: fs.existsSync(candidate) ? candidate : `${candidate}.js`,
      type: "sourceFile",
    };
  }
  if (moduleName === "react-native-web/dist/index") {
    return {
      filePath: path.resolve(
        __dirname,
        "node_modules/react-native-web/dist/index.js",
      ),
      type: "sourceFile",
    };
  }
  if (
    moduleName === "react" ||
    moduleName === "react/jsx-runtime" ||
    moduleName === "react/jsx-dev-runtime"
  ) {
    const entryName =
      moduleName === "react"
        ? "index.js"
        : moduleName === "react/jsx-runtime"
          ? "jsx-runtime.js"
          : "jsx-dev-runtime.js";
    return {
      filePath: path.resolve(__dirname, "node_modules/react", entryName),
      type: "sourceFile",
    };
  }
  if (moduleName === "@expo/metro-runtime") {
    return {
      filePath: path.resolve(
        __dirname,
        "node_modules/@expo/metro-runtime/src/index.ts",
      ),
      type: "sourceFile",
    };
  }
  if (
    moduleName.includes("/expo-router/") &&
    (moduleName.endsWith("/entry.js") ||
      moduleName.endsWith("/entry-classic.js"))
  ) {
    const entryName = moduleName.endsWith("/entry.js")
      ? "entry.js"
      : "entry-classic.js";
    return {
      filePath: path.resolve(__dirname, "node_modules/expo-router", entryName),
      type: "sourceFile",
    };
  }
  if (
    moduleName === "expo-router/entry" ||
    moduleName === "expo-router/entry-classic"
  ) {
    const entryName =
      moduleName === "expo-router/entry" ? "entry.js" : "entry-classic.js";
    return {
      filePath: path.resolve(__dirname, "node_modules/expo-router", entryName),
      type: "sourceFile",
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
