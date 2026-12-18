import { defineConfig, transformWithEsbuild } from "vite";
import laravel from "laravel-vite-plugin";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";

const constantsFile = fs.readFileSync(
    path.resolve(__dirname, "resources/js/utils/constant.js"),
    "utf-8"
);
const localUrlMatch = constantsFile.match(/local:\s*['"]http:\/\/([^:'"]+):(\d+)/);
const LAN_HOST = localUrlMatch ? localUrlMatch[1] : "localhost";

export default defineConfig({
    plugins: [
        {
            name: "treat-resource-js-as-jsx",
            enforce: "pre",
            async transform(code, id) {
                if (!/\/resources\/js\/.*\.[jt]sx?$/.test(id)) {
                    return null;
                }

                return transformWithEsbuild(code, id, {
                    loader: "jsx",
                    jsx: "automatic",
                });
            },
        },
        laravel({
            input: ["resources/js/app.js"],
            refresh: true,
        }),
        react({
            include: /\.(j|t)sx?$/,
        }),
    ],
    server: {
        host: '127.0.0.1',
        port: 5173,
        strictPort: true,
        cors: true,
        origin: `http://${LAN_HOST}:5173`,
        hmr: {
            host: LAN_HOST,
        },
    },
    resolve: {
        alias: {
            "~": path.resolve(__dirname, "resources/js"),
        },
        extensions: [".mjs", ".js", ".jsx", ".json"],
    },
    define: {
        "process.env": {
            SECURE_LOCAL_STORAGE_DISABLED_KEYS:
                "UserAgent|ScreenPrint|Plugins|Fonts|Canvas",
        },
    },
    optimizeDeps: {
        esbuildOptions: {
            loader: {
                ".js": "jsx",
            },
            define: {
                global: "globalThis",
            },
        },
    },
    build: {
        rollupOptions: {
            output: {
                assetFileNames: (assetInfo) => {
                    const name = assetInfo.name ?? "";

                    if (/\.(mp3|wav|m4a|ogg)$/i.test(name)) {
                        return "assets/audio/[name]-[hash][extname]";
                    }

                    return "assets/[name]-[hash][extname]";
                },
            },
        },
    },
});
