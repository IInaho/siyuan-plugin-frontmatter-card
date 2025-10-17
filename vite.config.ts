/* eslint-disable node/prefer-global/process */
import { resolve } from "node:path"
import fg from "fast-glob"
import minimist from "minimist"
import livereload from "rollup-plugin-livereload"
import {
  defineConfig,
  loadEnv,
} from "vite"
import { viteStaticCopy } from "vite-plugin-static-copy"
import zipPack from "vite-plugin-zip-pack"

// 加载插件信息
const pluginInfo = require("./plugin.json")

/**
 * Vite配置函数
 * @param {import('vite').ConfigEnv} param0 配置环境变量
 * @returns {import('vite').UserConfig} Vite用户配置
 */
export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd())
  const { VITE_SIYUAN_WORKSPACE_PATH } = env
  
  // 设置思源工作区路径
  const siyuanWorkspacePath = VITE_SIYUAN_WORKSPACE_PATH
  const devDistDir = siyuanWorkspacePath 
    ? `${siyuanWorkspacePath}/data/plugins/${pluginInfo.name}`
    : "./dev"
  
  // 解析命令行参数
  const args = minimist(process.argv.slice(2))
  const isWatch = args.watch || args.w || false
  const distDir = isWatch ? devDistDir : "./dist"

  return {
    // 路径别名配置
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },

    // 插件配置
    plugins: [
      // 静态文件复制插件
      viteStaticCopy({
        targets: [
          { src: "./README*.md", dest: "./" },
          { src: "./icon.png", dest: "./" },
          { src: "./preview.png", dest: "./" },
          { src: "./plugin.json", dest: "./" },
          { src: "./i18n/**", dest: "./i18n/" },
        ],
      }),
    ],

    // 全局常量定义
    define: {
      "process.env.DEV_MODE": `"${isWatch}"`,
      "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || "production"),
    },

    // 构建配置
    build: {
      // 输出目录
      outDir: distDir,
      // 是否清空输出目录
      emptyOutDir: !isWatch,
      // 是否生成源码映射
      sourcemap: false,
      // 是否压缩代码
      minify: !isWatch,
      // 库模式配置
      lib: {
        entry: resolve(__dirname, "src/index.ts"),
        fileName: "index",
        formats: ["cjs"],
      },
      // Rollup配置
      rollupOptions: {
        plugins: [
          // 根据是否监听模式添加不同插件
          ...(isWatch
            ? [
                // 开发模式添加热重载插件
                livereload(devDistDir),
                {
                  name: "watch-external",
                  async buildStart() {
                    // 监听外部文件变化
                    const files = await fg([
                      "i18n/*.json",
                      "./README*.md",
                      "./plugin.json",
                      "./icon.png",
                    ])
                    files.forEach(file => this.addWatchFile(file))
                  },
                },
              ]
            : [
                // 生产模式添加zip打包插件
                zipPack({
                  inDir: "./dist",
                  outDir: "./",
                  outFileName: "package.zip",
                }),
              ]),
        ],
        // 外部依赖
        external: ["siyuan", "process"],
        // 输出配置
        output: {
          entryFileNames: "[name].js",
        },
      },
    },
  }
})